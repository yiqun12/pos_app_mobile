import { Tabs } from "expo-router";
import React from "react";
import { View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { DemoModeBanner } from "@/components/license";
import { TabNotificationIcon } from "@/components/notifications";
import {
  AnimatedTabBarButton,
  AnimatedTabIcon,
} from "@/components/ui/AnimatedTabBar";
import { BottomTabTokens, Colors } from "@/constants/theme";
import { MenuProvider } from "@/context/menu";
import { useNotifications } from "@/context/notifications";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useResponsiveLayout } from "@/hooks/use-responsive-layout";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const responsive = useResponsiveLayout();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { unreadCount } = useNotifications();
  const tabSizeKey = responsive.isTablet ? "tablet" : "phone";
  const tabTokens = BottomTabTokens[tabSizeKey];
  const tabBarBottomInset = Math.max(insets.bottom, tabSizeKey === "phone" ? 8 : 0);

  const renderTabIcon =
    (name: React.ComponentProps<typeof Ionicons>["name"]) =>
    ({ color, focused }: { color: string; focused: boolean }) =>
      (
        <AnimatedTabIcon focused={focused}>
          <Ionicons name={name} size={tabTokens.iconSize} color={color} />
        </AnimatedTabIcon>
      );

  return (
    <MenuProvider>
      <View style={{ flex: 1 }} className="bg-white dark:bg-slate-950">
      <SafeAreaView edges={["top"]} className="bg-white dark:bg-slate-950">
        {/* Demo Mode Banner */}
        <DemoModeBanner />
      </SafeAreaView>
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: Colors[colorScheme].tint,
          headerShown: false,
          sceneStyle: { backgroundColor: "transparent" },
          tabBarButton: (props) => <AnimatedTabBarButton {...props} />,
          tabBarStyle: {
            height: tabTokens.barHeight + tabBarBottomInset,
            paddingTop: tabTokens.paddingTop,
            paddingBottom: tabBarBottomInset + tabTokens.paddingBottom,
            paddingHorizontal: tabTokens.paddingHorizontal,
          },
          tabBarItemStyle: {
            paddingVertical: tabTokens.itemPaddingVertical,
            minHeight: tabTokens.itemMinHeight,
            justifyContent: "center",
            alignItems: "center",
          },
          tabBarShowLabel: true,
          tabBarLabelPosition: responsive.isTablet ? "beside-icon" : "below-icon",
          tabBarAllowFontScaling: false,
          tabBarLabelStyle: {
            fontSize: tabTokens.labelFontSize,
            lineHeight: tabTokens.labelLineHeight,
            fontWeight: "600",
            textAlign: responsive.isTablet ? "left" : "center",
          },
          tabBarIconStyle: {
            marginRight: tabTokens.iconMarginRight,
          },
        }}
      >
        <Tabs.Screen
          name="seats"
          options={{
            title: t("tabs.seats"),
            tabBarIcon: renderTabIcon("grid"),
          }}
        />
        <Tabs.Screen
          name="menu/index"
          options={{
            title: t("tabs.menu"),
            tabBarIcon: renderTabIcon("fast-food"),
          }}
        />
        <Tabs.Screen
          name="revenue/index"
          options={{
            title: t("tabs.revenue"),
            tabBarIcon: renderTabIcon("cash"),
          }}
        />
        <Tabs.Screen
          name="notifications/index"
          options={{
            title: t("tabs.alerts"),
            tabBarIcon: ({ color, focused }) => (
              <AnimatedTabIcon focused={focused}>
                <TabNotificationIcon
                  color={color}
                  size={tabTokens.iconSize}
                  unreadCount={unreadCount}
                />
              </AnimatedTabIcon>
            ),
          }}
        />
        <Tabs.Screen
          name="profile/index"
          options={{
            title: t("tabs.profile"),
            tabBarIcon: renderTabIcon("person"),
          }}
        />
      </Tabs>
    </View>
    </MenuProvider>
  );
}
