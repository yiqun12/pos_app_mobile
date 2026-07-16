import { CenteredText } from "@/components/ui/CenteredText";
import React, { ReactNode } from "react";
import { View } from "react-native";

type HeroSectionHeaderProps = {
  icon: ReactNode;
  title: string;
  subtitle?: string;
  titleClassName?: string;
  subtitleClassName?: string;
  containerClassName?: string;
};

export function HeroSectionHeader({
  icon,
  title,
  subtitle,
  titleClassName = "text-2xl font-bold text-slate-900 dark:text-white",
  subtitleClassName = "mt-2 text-sm text-slate-500 dark:text-slate-400",
  containerClassName = "mb-6 items-center",
}: HeroSectionHeaderProps) {
  return (
    <View className={`w-full ${containerClassName}`}>
      {icon}
      <CenteredText className={titleClassName}>{title}</CenteredText>
      {subtitle ? (
        <CenteredText className={subtitleClassName}>{subtitle}</CenteredText>
      ) : null}
    </View>
  );
}
