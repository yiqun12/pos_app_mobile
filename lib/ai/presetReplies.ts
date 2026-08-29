export type LocalAiPresetReply = {
  textKey: string;
  route?: string;
};

type PresetRule = {
  patterns: RegExp[];
  reply: LocalAiPresetReply;
};

const RULES: PresetRule[] = [
  {
    patterns: [/改.*菜单|菜单.*改|edit.*menu|menu.*edit/i],
    reply: {
      textKey: "aiChat.preset.editMenu",
      route: "/(tabs)/menu",
    },
  },
  {
    patterns: [/收款|付款|支付|cash|card|payment|pay/i],
    reply: {
      textKey: "aiChat.preset.payment",
      route: "/(tabs)/seats",
    },
  },
  {
    patterns: [/菜单|菜品|商品|menu|item|food/i],
    reply: {
      textKey: "aiChat.preset.menu",
      route: "/(tabs)/menu",
    },
  },
  {
    patterns: [/桌台|桌位|座位|点菜|下单|seat|table|order/i],
    reply: {
      textKey: "aiChat.preset.seats",
      route: "/(tabs)/seats",
    },
  },
  {
    patterns: [/营收|收入|销售|订单记录|revenue|sales|cash drawer/i],
    reply: {
      textKey: "aiChat.preset.revenue",
      route: "/(tabs)/revenue",
    },
  },
  {
    patterns: [/通知|提醒|消息|alert|notification/i],
    reply: {
      textKey: "aiChat.preset.notifications",
      route: "/(tabs)/notifications",
    },
  },
  {
    patterns: [/我的|个人|账户|账号|profile|account/i],
    reply: {
      textKey: "aiChat.preset.profile",
      route: "/(tabs)/profile",
    },
  },
  {
    patterns: [/设置|门店设置|二维码|改密码|settings|store settings|qr/i],
    reply: {
      textKey: "aiChat.preset.settings",
      route: "/(tabs)/profile",
    },
  },
];

export function getLocalAiPresetReply(input: string): LocalAiPresetReply {
  const raw = input.trim();
  if (!raw) return fallbackReply();
  if (looksLikeUnsafePath(raw)) return fallbackReply();

  for (const rule of RULES) {
    if (rule.patterns.some((pattern) => pattern.test(raw))) {
      return rule.reply;
    }
  }

  return fallbackReply();
}

export function getLocalAiReplyDelayMs(input: string) {
  const length = input.trim().length;
  return Math.min(1400, 650 + length * 18);
}

function looksLikeUnsafePath(value: string) {
  return value.includes("../") || value.startsWith("/") || value.startsWith("\\");
}

function fallbackReply(): LocalAiPresetReply {
  return {
    textKey: "aiChat.preset.fallback",
  };
}
