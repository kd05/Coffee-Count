import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useColors } from "@/hooks/useColors";
import { spacing, fontSize, shadow } from "@/src/theme/tokens";

interface StatCardProps {
  label: string;
  value: string | number;
  subtitle?: string;
  accent?: boolean;
}

export function StatCard({ label, value, subtitle, accent }: StatCardProps) {
  const colors = useColors();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: accent ? colors.primary : colors.card,
          ...shadow.sm,
        },
      ]}
    >
      <Text
        style={[
          styles.label,
          {
            color: accent ? colors.primaryForeground : colors.mutedForeground,
          },
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
      <Text
        style={[
          styles.value,
          {
            color: accent ? colors.primaryForeground : colors.foreground,
          },
        ]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </Text>
      {subtitle && (
        <Text
          style={[
            styles.subtitle,
            {
              color: accent
                ? colors.primaryForeground
                : colors.mutedForeground,
              opacity: 0.7,
            },
          ]}
          numberOfLines={1}
        >
          {subtitle}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    padding: spacing.base,
    borderRadius: 16,
    gap: spacing.xs,
    minHeight: 80,
  },
  label: {
    fontSize: fontSize.xs,
    fontFamily: "Inter_500Medium",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  value: {
    fontSize: fontSize["2xl"],
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: fontSize.xs,
    fontFamily: "Inter_400Regular",
  },
});
