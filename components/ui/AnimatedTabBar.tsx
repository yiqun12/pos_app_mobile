import type { BottomTabBarButtonProps } from "@react-navigation/bottom-tabs";
import { PlatformPressable } from "@react-navigation/elements";
import React, { useEffect } from "react";
import { Platform } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

const TAB_SPRING = { damping: 20, stiffness: 380, mass: 0.55 };

export function AnimatedTabBarButton(props: BottomTabBarButtonProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const animateTo = (value: number) => {
    scale.value = withSpring(value, TAB_SPRING);
  };

  return (
    <Animated.View style={[{ flex: 1 }, animatedStyle]}>
      <PlatformPressable
        {...props}
        style={[props.style, { flex: 1 }]}
        onPressIn={(event) => {
          animateTo(0.93);
          props.onPressIn?.(event);
        }}
        onPressOut={(event) => {
          animateTo(1);
          props.onPressOut?.(event);
        }}
        onHoverIn={(event) => {
          if (Platform.OS === "web") {
            animateTo(1.05);
          }
          props.onHoverIn?.(event);
        }}
        onHoverOut={(event) => {
          if (Platform.OS === "web") {
            animateTo(1);
          }
          props.onHoverOut?.(event);
        }}
      />
    </Animated.View>
  );
}

type AnimatedTabIconProps = {
  focused: boolean;
  children: React.ReactNode;
};

export function AnimatedTabIcon({ focused, children }: AnimatedTabIconProps) {
  const scale = useSharedValue(focused ? 1.08 : 1);

  useEffect(() => {
    scale.value = withSpring(focused ? 1.08 : 1, TAB_SPRING);
  }, [focused, scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={animatedStyle} className="items-center justify-center">
      {children}
    </Animated.View>
  );
}
