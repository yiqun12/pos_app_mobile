import React from "react";
import { Platform, Text, TextProps } from "react-native";

type CenteredTextProps = TextProps & {
  className?: string;
};

/**
 * Full-width, horizontally centered text. On Android, bold headings inside
 * `items-center` containers can look left-aligned for longer Latin strings unless
 * textAlign is set explicitly (CJK strings often appear fine by coincidence).
 */
export function CenteredText({
  className = "",
  style,
  ...props
}: CenteredTextProps) {
  return (
    <Text
      className={`w-full text-center ${className}`}
      style={[
        Platform.OS === "android"
          ? { includeFontPadding: false, textAlign: "center" }
          : { textAlign: "center" },
        style,
      ]}
      {...props}
    />
  );
}
