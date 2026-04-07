import React, { useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  SectionList,
  Platform,
  TouchableOpacity,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { useApp } from "@/src/context/AppContext";
import { EntryRow } from "@/src/components/EntryRow";
import { spacing, fontSize, shadow } from "@/src/theme/tokens";
import { formatDisplayDate } from "@/src/utils/dateUtils";
import { DailyLog, CoffeeEntry } from "@/src/types";

interface Section {
  date: string;
  title: string;
  data: CoffeeEntry[];
  total: number;
  caffeine: number;
}

export default function HistoryScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { allLogs, todayLog, deleteEntry, isLoaded } = useApp();

  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 34 : insets.bottom;

  const sections: Section[] = useMemo(() => {
    const allWithToday = [...allLogs];
    if (todayLog.entries.length > 0 && !allLogs.find((l) => l.date === todayLog.date)) {
      allWithToday.push(todayLog);
    }
    return allWithToday
      .filter((l) => l.entries.length > 0)
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((log) => ({
        date: log.date,
        title: formatDisplayDate(log.date),
        data: [...log.entries].sort((a, b) => b.timestamp - a.timestamp),
        total: log.entries.length,
        caffeine: log.entries.reduce((s, e) => s + e.caffeinemg, 0),
      }));
  }, [allLogs, todayLog]);

  const handleDelete = (date: string, entryId: string) => {
    if (Platform.OS === "web") {
      deleteEntry(date, entryId);
      return;
    }
    Alert.alert(
      "Delete entry",
      "Remove this coffee from your log?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => deleteEntry(date, entryId),
        },
      ]
    );
  };

  if (!isLoaded) return null;

  if (sections.length === 0) {
    return (
      <View
        style={[
          styles.emptyContainer,
          {
            backgroundColor: colors.background,
            paddingTop: topPadding,
          },
        ]}
      >
        <View style={styles.emptyContent}>
          <View style={[styles.emptyIcon, { backgroundColor: colors.muted }]}>
            <Ionicons name="cafe-outline" size={32} color={colors.mutedForeground} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
            No entries yet
          </Text>
          <Text style={[styles.emptyDesc, { color: colors.mutedForeground }]}>
            Your logged coffees will appear here.{"\n"}Tap the cup on Home to add your first.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.listContent,
          {
            paddingTop: topPadding + spacing.lg,
            paddingBottom: bottomPadding + 100,
          },
        ]}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
        renderSectionHeader={({ section }) => (
          <View style={styles.sectionHeader}>
            <Text
              style={[styles.sectionTitle, { color: colors.foreground }]}
            >
              {section.title}
            </Text>
            <View style={styles.sectionMeta}>
              <Text style={[styles.sectionCount, { color: colors.mutedForeground }]}>
                {section.total} cup{section.total !== 1 ? "s" : ""} · {section.caffeine}mg
              </Text>
            </View>
          </View>
        )}
        renderItem={({ item, section }) => (
          <View
            style={[
              styles.entryCard,
              { backgroundColor: colors.card, ...shadow.sm },
            ]}
          >
            <EntryRow
              entry={item}
              onDelete={() => handleDelete(section.date, item.id)}
            />
          </View>
        )}
        ListHeaderComponent={
          <Text style={[styles.title, { color: colors.foreground }]}>
            History
          </Text>
        }
        SectionSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        ItemSeparatorComponent={() => null}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: spacing.base,
    gap: 0,
  },
  title: {
    fontSize: fontSize["2xl"],
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.8,
    marginBottom: spacing.lg,
  },
  sectionHeader: {
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
    gap: spacing.xs,
  },
  sectionTitle: {
    fontSize: fontSize.md,
    fontFamily: "Inter_600SemiBold",
  },
  sectionMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  sectionCount: {
    fontSize: fontSize.sm,
    fontFamily: "Inter_400Regular",
  },
  entryCard: {
    borderRadius: 12,
    overflow: "hidden",
    marginBottom: spacing.xs,
  },
  emptyContainer: {
    flex: 1,
  },
  emptyContent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing["2xl"],
    gap: spacing.base,
  },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  emptyTitle: {
    fontSize: fontSize.xl,
    fontFamily: "Inter_600SemiBold",
  },
  emptyDesc: {
    fontSize: fontSize.base,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 24,
  },
});
