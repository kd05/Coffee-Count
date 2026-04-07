import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { CoffeeEntry } from "@/src/types";
import { getDrinkLabel } from "@/src/data/drinkPresets";
import { formatTime } from "@/src/utils/dateUtils";
import { useColors } from "@/hooks/useColors";
import { spacing, fontSize } from "@/src/theme/tokens";

interface EntryRowProps {
  entry: CoffeeEntry;
  onDelete: () => void;
}

export function EntryRow({ entry, onDelete }: EntryRowProps) {
  const colors = useColors();
  const label = entry.customLabel ?? getDrinkLabel(entry.drinkType);
  const time = formatTime(entry.timestamp);

  return (
    <View
      style={[
        styles.row,
        {
          backgroundColor: colors.card,
          borderBottomColor: colors.border,
        },
      ]}
    >
      <View
        style={[styles.dot, { backgroundColor: colors.caramel }]}
      />
      <View style={styles.info}>
        <Text style={[styles.name, { color: colors.foreground }]}>{label}</Text>
        <Text style={[styles.meta, { color: colors.mutedForeground }]}>
          {time} · {entry.caffeinemg}mg caffeine
        </Text>
      </View>
      <TouchableOpacity
        onPress={onDelete}
        style={styles.deleteBtn}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Ionicons name="trash-outline" size={18} color={colors.mutedForeground} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.base,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: spacing.md,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  info: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: fontSize.base,
    fontFamily: "Inter_500Medium",
  },
  meta: {
    fontSize: fontSize.sm,
    fontFamily: "Inter_400Regular",
  },
  deleteBtn: {
    padding: spacing.xs,
  },
});
