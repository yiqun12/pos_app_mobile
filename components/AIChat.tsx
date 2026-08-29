import { Ionicons } from '@expo/vector-icons';
import { getLocalAiPresetReply, getLocalAiReplyDelayMs } from '@/lib/ai/presetReplies';
import {
  AI_FAB_POSITION_STORAGE_KEY,
  AI_FAB_SIZE,
  clampFabPosition,
  getAiFabAnchorPosition,
  getFabDragBounds,
} from '@/lib/ui/floatingFabAnchor';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import {
    ActivityIndicator,
    Animated,
    FlatList,
    KeyboardAvoidingView,
    Modal,
    PanResponder,
    Platform,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    useWindowDimensions,
    View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';

// P1: Connect custom agent + knowledge base via backend_server.
const AI_ASSISTANT_ENABLED = false;

type ChatSender = 'ai' | 'user';
type ChatMessage = { id: string; text: string; sender: ChatSender };
type AutoNavMatch = { path: string; reason: string };
const FAB_SIZE = AI_FAB_SIZE;

// --- 替换从这里开始 ---

function isAllowedNavigatePath(rawPath: string) {
  // ⭐️ 核心修改 1：先把 ? 后面的参数砍掉，只拿纯路径去校验白名单
  const path = rawPath.split('?')[0];

  // 静态白名单
  const allowedStatic = new Set([
    '/menu',
    '/seats',
    '/revenue',
    '/notifications',
    '/profile',
    '/pickup/new',
    '/analytics',
    '/settings/store',
    '/settings/payment',
    '/settings/qr-management',
    '/settings/edit-profile',
    '/settings/change-password',
  ]);
  if (allowedStatic.has(path)) return true;

  // 动态白名单：订单详情、桌台详情
  if (/^\/orders\/[a-z0-9_-]{3,}$/i.test(path)) return true;
  if (/^\/seats\/[a-z0-9_-]{1,12}$/i.test(path)) return true;

  return false;
}

const PICKUP_MODALS = new Set(['menu', 'adjustment', 'payment']);
const SEAT_MODALS = new Set(['menu', 'adjustment', 'payment', 'serviceFee', 'printOrder', 'printReceipt']);

function isAllowedOpenModal(rawPath: string, modal: string): boolean {
  if (!rawPath || !modal) return false;
  
  // ⭐️ 核心修改 2：同样要砍掉 ? 参数再判断路径
  const path = rawPath.split('?')[0]; 

  if (path === '/pickup/new') return PICKUP_MODALS.has(modal);
  if (/^\/seats\/[a-z0-9_-]{1,12}$/i.test(path)) return SEAT_MODALS.has(modal);
  
  // ⭐️ 核心修改 3：允许菜单页打开扫描仪，允许收入页打开订单详情
  if (path === '/menu' && modal === 'scanner') return true;
  if (path === '/revenue' && modal === 'orderDetail') return true;

  return false;
}

// --- 替换到这里结束 ---



function normalizeText(input: string) {
  return input.toLowerCase().replace(/\s+/g, '');
}

function matchAutoNavigation(rawText: string): AutoNavMatch | null {
  const text = normalizeText(rawText);
  // 注意：这里把“看/想看/看一下”也算作跳转意图
  const hasGoVerb = /(打开|进入|跳转|带我去|去|查看|看一下|想看|看|前往|到)/.test(rawText);

  // 订单详情（支持：订单123 / 订单#A1B2 / order 123）
  const orderMatch = rawText.match(
    /(订单|order)\s*(编号|id|#|号)?\s*[:：]?\s*([a-z0-9_-]{3,})/i
  );
  if (orderMatch?.[3] && hasGoVerb) {
    return { path: `/orders/${orderMatch[3]}`, reason: 'order_detail' };
  }

  // 桌台详情（支持：桌3 / 桌号 12 / seat 8）
  const seatMatch = rawText.match(
    /(桌|桌号|座位|桌台|seat)\s*#?\s*([a-z0-9_-]{1,12})/i
  );
  if (seatMatch?.[2] && hasGoVerb) {
    return { path: `/seats/${seatMatch[2]}`, reason: 'seat_detail' };
  }

  // 新建取餐
  if (
    (text.includes('pickup') || text.includes('取餐')) &&
    (text.includes('new') || text.includes('新建') || text.includes('创建') || text.includes('新增'))
  ) {
    return { path: '/pickup/new', reason: 'pickup_new' };
  }

  // 数据分析
  if (hasGoVerb && /(analytics|数据|报表|分析|统计)/i.test(rawText)) {
    return { path: '/analytics', reason: 'analytics' };
  }

  // 设置类
  if (hasGoVerb && /(设置|settings)/i.test(rawText)) {
    if (/(支付|payment)/i.test(rawText)) return { path: '/settings/payment', reason: 'settings_payment' };
    if (/(二维码|qr)/i.test(rawText)) return { path: '/settings/qr-management', reason: 'settings_qr' };
    if (/(改密码|修改密码|change-?password)/i.test(rawText))
      return { path: '/settings/change-password', reason: 'settings_change_password' };
    if (/(编辑资料|个人资料|edit-?profile)/i.test(rawText))
      return { path: '/settings/edit-profile', reason: 'settings_edit_profile' };
    if (/(门店|店铺|store)/i.test(rawText)) return { path: '/settings/store', reason: 'settings_store' };
    // 兜底：项目里没有 settings/index，就默认去门店设置
    return { path: '/settings/store', reason: 'settings_default' };
  }

  // Tab 页（更自然的说法，比如“打开菜单/去座位/看营收”等）
  if (hasGoVerb) {
    if (/(菜单|menu|点餐|商品)/i.test(rawText)) return { path: '/menu', reason: 'tab_menu' };
    if (/(座位|桌台|桌位|seat|table)/i.test(rawText)) return { path: '/seats', reason: 'tab_seats' };
    if (/(营收|收入|revenue|营业额|销售额)/i.test(rawText)) return { path: '/revenue', reason: 'tab_revenue' };
    if (/(通知|消息|alert|提醒|notifications)/i.test(rawText))
      return { path: '/notifications', reason: 'tab_notifications' };
    if (/(我的|个人|profile|账户|账号)/i.test(rawText)) return { path: '/profile', reason: 'tab_profile' };
  }

  return null;
}

export default function AIChat() {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const responsive = useResponsiveLayout();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();

  const fabAnchor = getAiFabAnchorPosition({
    screenWidth,
    screenHeight,
    insetsBottom: insets.bottom,
    insetsTop: insets.top,
    isTablet: responsive.isTablet,
  });
  const fabBounds = getFabDragBounds({
    screenWidth,
    screenHeight,
    insetsBottom: insets.bottom,
    insetsTop: insets.top,
    isTablet: responsive.isTablet,
  });
  const fabBoundsRef = useRef(fabBounds);
  fabBoundsRef.current = fabBounds;

  const [modalVisible, setModalVisible] = useState(false);
  const [fabReady, setFabReady] = useState(false);
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [lastAutoNavAt, setLastAutoNavAt] = useState<number>(0);
  const flatListRef = useRef<FlatList>(null);

  const fabPosition = useRef(
    new Animated.ValueXY({
      x: fabAnchor.x,
      y: fabAnchor.y,
    })
  ).current;
  const fabCurrent = useRef({
    x: fabAnchor.x,
    y: fabAnchor.y,
  });
  const dragStart = useRef({ x: 0, y: 0 });
  const dragging = useRef(false);

  const replyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fabInitializedRef = useRef(false);

  useEffect(() => {
    setMessages([{ id: '1', text: t('aiChat.greeting'), sender: 'ai' }]);
  }, [i18n.language, t]);

  useEffect(() => {
    const id = fabPosition.addListener((value) => {
      fabCurrent.current = value;
    });
    return () => {
      fabPosition.removeListener(id);
      if (replyTimerRef.current) {
        clearTimeout(replyTimerRef.current);
      }
    };
  }, [fabPosition]);

  useEffect(() => {
    let cancelled = false;

    const initFabPosition = async () => {
      const bounds = fabBoundsRef.current;
      let nextPosition = clampFabPosition(fabAnchor.x, fabAnchor.y, bounds);

      try {
        const saved = await AsyncStorage.getItem(AI_FAB_POSITION_STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as { x?: number; y?: number };
          if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
            nextPosition = clampFabPosition(parsed.x, parsed.y, bounds);
          }
        }
      } catch (error) {
        console.warn('Failed to restore AI FAB position:', error);
      }

      if (cancelled) return;
      fabPosition.setValue(nextPosition);
      fabCurrent.current = nextPosition;
      fabInitializedRef.current = true;
      setFabReady(true);
    };

    void initFabPosition();

    return () => {
      cancelled = true;
    };
  }, [fabAnchor.x, fabAnchor.y, fabPosition]);

  useEffect(() => {
    if (!fabInitializedRef.current) return;
    const nextPosition = clampFabPosition(
      fabCurrent.current.x,
      fabCurrent.current.y,
      fabBounds
    );
    fabPosition.setValue(nextPosition);
    fabCurrent.current = nextPosition;
  }, [fabBounds.maxX, fabBounds.maxY, fabBounds.minX, fabBounds.minY, fabPosition]);

  const persistFabPosition = (x: number, y: number) => {
    void AsyncStorage.setItem(
      AI_FAB_POSITION_STORAGE_KEY,
      JSON.stringify({ x, y })
    ).catch((error) => {
      console.warn('Failed to save AI FAB position:', error);
    });
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gesture) =>
        Math.abs(gesture.dx) > 3 || Math.abs(gesture.dy) > 3,
      onPanResponderGrant: () => {
        dragging.current = false;
        dragStart.current = { ...fabCurrent.current };
      },
      onPanResponderMove: (_, gesture) => {
        const bounds = fabBoundsRef.current;
        const next = clampFabPosition(
          dragStart.current.x + gesture.dx,
          dragStart.current.y + gesture.dy,
          bounds
        );
        dragging.current = Math.abs(gesture.dx) > 2 || Math.abs(gesture.dy) > 2;
        fabPosition.setValue(next);
      },
      onPanResponderRelease: (_, gesture) => {
        const isTap = Math.abs(gesture.dx) < 3 && Math.abs(gesture.dy) < 3;
        if (isTap && !dragging.current) {
          setModalVisible(true);
          return;
        }
        const next = clampFabPosition(
          fabCurrent.current.x,
          fabCurrent.current.y,
          fabBoundsRef.current
        );
        fabPosition.setValue(next);
        fabCurrent.current = next;
        persistFabPosition(next.x, next.y);
      },
      onPanResponderTerminate: () => {
        const next = clampFabPosition(
          fabCurrent.current.x,
          fabCurrent.current.y,
          fabBoundsRef.current
        );
        fabPosition.setValue(next);
        fabCurrent.current = next;
        persistFabPosition(next.x, next.y);
      },
      onPanResponderTerminationRequest: () => false,
    })
  ).current;

  function appendNotImplementedReply() {
    queuePresetReply('');
  }

  function queuePresetReply(input: string) {
    const reply = getLocalAiPresetReply(input);
    const typingId = `typing-${Date.now()}`;
    if (replyTimerRef.current) {
      clearTimeout(replyTimerRef.current);
    }
    setLoading(true);
    setMessages((prev) => [
      ...prev,
      {
        id: typingId,
        text: t('aiChat.typing'),
        sender: 'ai',
      },
    ]);

    replyTimerRef.current = setTimeout(() => {
      setMessages((prev) =>
        prev.map((item) =>
          item.id === typingId ? { ...item, text: t(reply.textKey) } : item
        )
      );
      setLoading(false);
      replyTimerRef.current = null;
    }, getLocalAiReplyDelayMs(input));
  }

  const tryAutoNavigate = (text: string) => {
    const now = Date.now();
    if (now - lastAutoNavAt < 1500) return false; // 防抖：避免同一句触发两次

    const match = matchAutoNavigation(text);
    if (!match) return false;

    setLastAutoNavAt(now);
    setModalVisible(false);
    // 给 Modal 一个 tick 的时间关闭，避免偶发的导航时序问题
    setTimeout(() => {
      router.push(match.path as any);
    }, 0);
    return true;
  };

  const tryAutoNavigatePath = (path: string, openModal?: string | null) => {
    console.log(`🧭 [前端导航] 收到跳转请求！目标路径: "${path}", 携带参数: "${openModal}"`);
    const now = Date.now();
    if (now - lastAutoNavAt < 1500) return false;
    if (!isAllowedNavigatePath(path)) return false;
    if (openModal && !isAllowedOpenModal(path, openModal)) openModal = undefined;

    setLastAutoNavAt(now);
    setModalVisible(false);
    setTimeout(() => {
      const url = openModal ? `${path}${path.includes('?') ? '&' : '?'}openModal=${encodeURIComponent(openModal)}` : path;
      router.push(url as any);
    }, 0);
    return true;
  };

  const sendMessage = async () => {
    if (!message.trim()) return;

    const userMsg: ChatMessage = { id: Date.now().toString(), text: message, sender: 'user' };
    setMessages(prev => [...prev, userMsg]);
    setMessage('');

    if (!AI_ASSISTANT_ENABLED) {
      queuePresetReply(userMsg.text);
      tryAutoNavigate(userMsg.text);
      return;
    }

    setLoading(true);

    try {
      // P1: wire up backend_server + custom knowledge-base agent.
      appendNotImplementedReply();
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {fabReady ? (
        <Animated.View
          style={[
            styles.fab,
            {
              transform: fabPosition.getTranslateTransform(),
            },
          ]}
          {...panResponder.panHandlers}
        >
          <Ionicons name="chatbubble-ellipses-outline" size={28} color="white" />
        </Animated.View>
      ) : null}

      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        {/* ⭐️ 核心魔法：KeyboardAvoidingView 必须是 Modal 内部的第一个组件！包裹整个屏幕 */}
        <KeyboardAvoidingView
          behavior="padding"
          style={{ flex: 1 }}
        >
          {/* 半透明黑色遮罩层：它会自动被上面的 flex:1 撑满剩余空间 */}
          <View style={styles.modalOverlay}>
            
            {/* 白色的聊天主面板：注意这里不要用死板的 height: '70%'，用 flex: 0.85 让它灵活占据底部空间 */}
            <View style={[styles.chatContainer, { flex: 0.85, height: 'auto' }]}>
              
              {/* 1. 头部 */}
              <View style={styles.header}>
                <Text style={styles.headerTitle}>{t('aiChat.title')}</Text>
                <TouchableOpacity onPress={() => setModalVisible(false)}>
                  <Ionicons name="close" size={24} color="#666" />
                </TouchableOpacity>
              </View>

              {/* 2. 聊天列表 */}
              <FlatList
              // 1. 绑定刚刚创建的控制器
              ref={flatListRef} 
              
              style={{ flex: 1 }}
              data={messages}
              keyExtractor={item => item.id}
              contentContainerStyle={{ padding: 16, paddingBottom: 40}}
              
              // ⭐️ 2. 核心魔法：只要内容尺寸发生变化（增加新消息），就平滑滚动到底部！
              onContentSizeChange={() => {
                setTimeout(() => {
                  flatListRef.current?.scrollToEnd({ animated: true });
                }, 100);
              }}
              onLayout={() => {
                setTimeout(() => {
                  flatListRef.current?.scrollToEnd({ animated: true });
                }, 100);
              }}
              
              renderItem={({ item }) => (
                <View style={[
                  styles.bubble,
                  item.sender === 'user' ? styles.bubbleUser : styles.bubbleAI
                ]}>
                  <Text style={[
                    styles.text,
                    item.sender === 'user' ? styles.textUser : styles.textAI
                  ]}>{item.text}</Text>
                </View>
              )}
            />

              {/* 3. 输入框 */}
              <View style={styles.inputArea}>
                
                {/* 1. 唯一的左侧麦克风 */}
                <Pressable
                  onPress={() => {
                    if (!AI_ASSISTANT_ENABLED) {
                      appendNotImplementedReply();
                    }
                  }}
                  hitSlop={20}
                  style={{
                    width: 44,
                    height: 44,
                    backgroundColor: '#f0f0f0',
                    borderRadius: 22,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 10,
                  }}
                >
                  <View pointerEvents="none">
                    <Ionicons
                      name="mic-outline"
                      size={24}
                      color="#666"
                    />
                  </View>
                </Pressable>

                {/* 2. 中间文本输入框 */}
                <TextInput
                  style={styles.input}
                  value={message}
                  onChangeText={setMessage}
                  placeholder={t('aiChat.inputPlaceholder')}
                  returnKeyType="send"
                  onSubmitEditing={sendMessage}
                />

                {/* 3. 右侧发送按钮（这里绝对没有第二个麦克风） */}
                <TouchableOpacity 
                  style={styles.sendBtn} 
                  onPress={sendMessage}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator color="white" size="small" />
                  ) : (
                    <Ionicons name="send" size={20} color="white" />
                  )}
                </TouchableOpacity>

              </View>

            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal> 
    </>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    left: 0,
    top: 0,
    backgroundColor: '#FF6B00',
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: FAB_SIZE / 2,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    zIndex: 9999,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  chatContainer: {
    backgroundColor: 'white',
    // ❌ 把你原来的 height: '70%' 删掉，已经在上面的代码里用 flex: 0.85 替代了
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  bubble: {
    padding: 12,
    borderRadius: 16,
    marginBottom: 10,
    maxWidth: '80%',
  },
  bubbleUser: {
    backgroundColor: '#FF6B00',
    alignSelf: 'flex-end',
    borderBottomRightRadius: 4,
  },
  bubbleAI: {
    backgroundColor: '#f0f0f0',
    alignSelf: 'flex-start',
    borderBottomLeftRadius: 4,
  },
  text: { fontSize: 16 },
  textUser: { color: 'white' },
  textAI: { color: '#333' },
  // 修改后的代码
  inputArea: {
    flexDirection: 'row',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#eee',
    // 加上底部安全距离，防止 iPhone 底部的小黑条挡住输入框
    paddingBottom: 30, 
    backgroundColor: 'white',
    // 👇 新增：让左边麦克风、中间输入框、右边发送按钮，在垂直方向上居中对齐
    alignItems: 'center', 
  },
  input: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 12,
    borderRadius: 20,
    marginRight: 10,
    fontSize: 16,
    // 👇 新增：强制输入框高度和两边的按钮（44）一样高，这样整体视觉才会统一
    height: 44, 
  },
  sendBtn: {
    backgroundColor: '#FF6B00',
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
