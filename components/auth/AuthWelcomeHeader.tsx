import { CenteredText } from "@/components/ui/CenteredText";
import React from "react";
import { Image, StyleSheet, View } from "react-native";

type AuthWelcomeHeaderProps = {
  title: string;
  subtitle: string;
};

// Keep slot height at the original logo size so title/form below stay put.
const LOGO_SLOT_HEIGHT = 96;
const LOGO_SIZE = 112;
const LOGO_RADIUS = 26;

export function AuthWelcomeHeader({ title, subtitle }: AuthWelcomeHeaderProps) {
  return (
    <View className="mb-8 w-full items-center">
      <View style={styles.logoSlot}>
        <Image
          source={require("@/assets/images/app-icon.png")}
          style={styles.logo}
          resizeMode="cover"
          accessibilityLabel="7Dollar POS"
        />
      </View>

      <CenteredText className="mt-5 text-2xl font-bold text-slate-900 dark:text-white">
        {title}
      </CenteredText>
      <CenteredText className="mt-2 text-slate-500 dark:text-slate-400">
        {subtitle}
      </CenteredText>
    </View>
  );
}

const styles = StyleSheet.create({
  logoSlot: {
    height: LOGO_SLOT_HEIGHT,
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    overflow: "visible",
  },
  logo: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
    borderRadius: LOGO_RADIUS,
  },
});
