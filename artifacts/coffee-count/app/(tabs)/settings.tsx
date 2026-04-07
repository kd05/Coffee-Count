import React, { useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  TextInput,
  Alert,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { useApp } from "@/src/context/AppContext";
import { DrinkType } from "@/src/types";
import { DRINK_PRESETS } from "@/src/data/drinkPresets";
import { spacing, fontSize, shadow } from "@/src/theme/tokens";
import {
  requestNotificationPermission,
  scheduleReminderNotification,
  cancelAllNotifications,
} from "@/src/services/notificationService";
import { resetAllData } from "@/src/storage";
import { loadSeedData } from "@/src/utils/seedData";
import * as Haptics from "expo-haptics";

function SettingRow({
  label,
  children,
  last,
}: {
  label: string;
  children: React.ReactNode;
  last?: boolean;
}) {
  const colors = useColors();
  return (
    <View
      style={[
        styles.settingRow,
        {
          borderBottomColor: colors.border,
          borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth,
        },
      ]}
    >
      <Text style={[styles.settingLabel, { color: colors.foreground }]}>
        {label}
      </Text>
      {children}
    </View>
  );
}

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { settings, updateSettings, refreshData, isLoaded } = useApp();

  const [goalInput, setGoalInput] = useState(String(settings.dailyGoal));
  const [devTapCount, setDevTapCount] = useState(0);
  const devTapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 34 : insets.bottom;

  const drinkPresets = DRINK_PRESETS.filter((p) => p.id !== "custom");

  const handleGoalSave = async () => {
    const n = parseInt(goalInput, 10);
    if (!isNaN(n) && n >= 1 && n <= 20) {
      await updateSettings({ dailyGoal: n });
    }
  };

  const toggleDrink = async (id: DrinkType) => {
    const current = settings.favoriteDrinks;
    const updated = current.includes(id)
      ? current.filter((d) => d !== id)
      : [...current, id];
    if (updated.length === 0) return;
    await updateSettings({ favoriteDrinks: updated });
  };

  const handleNotificationToggle = async (val: boolean) => {
    if (val) {
      const granted = await requestNotificationPermission();
      if (!granted) {
        if (Platform.OS !== "web") {
          Alert.alert(
            "Permission needed",
            "Please enable notifications in your device settings to receive reminders."
          );
        }
        return;
      }
      await scheduleReminderNotification(
        settings.notificationHour,
        settings.notificationMinute
      );
    } else {
      await cancelAllNotifications();
    }
    await updateSettings({ notificationsEnabled: val });
  };

  const handleTimeChange = async (field: "hour" | "minute", val: string) => {
    const n = parseInt(val, 10);
    if (isNaN(n)) return;
    const update =
      field === "hour"
        ? { notificationHour: Math.min(23, Math.max(0, n)) }
        : { notificationMinute: Math.min(59, Math.max(0, n)) };
    await updateSettings(update);
    if (settings.notificationsEnabled) {
      const h = field === "hour" ? n : settings.notificationHour;
      const m = field === "minute" ? n : settings.notificationMinute;
      await scheduleReminderNotification(h, m);
    }
  };

  const handleCaffeineChange = async (id: DrinkType, val: string) => {
    const n = parseInt(val, 10);
    if (isNaN(n) || n < 0) return;
    const updated = { ...settings.customCaffeine, [id]: n };
    await updateSettings({ customCaffeine: updated });
  };

  const handleReset = () => {
    const confirm = () => {
      resetAllData().then(() => refreshData());
    };
    if (Platform.OS === "web") {
      if (window.confirm("Reset all data? This cannot be undone.")) confirm();
    } else {
      Alert.alert(
        "Reset all data",
        "This will permanently delete all your coffee logs and settings. This cannot be undone.",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Reset",
            style: "destructive",
            onPress: confirm,
          },
        ]
      );
    }
  };

  const handleDevTap = () => {
    if (Platform.OS !== "web") Haptics.selectionAsync();
    const newCount = devTapCount + 1;
    setDevTapCount(newCount);

    if (devTapTimer.current) clearTimeout(devTapTimer.current);
    devTapTimer.current = setTimeout(() => setDevTapCount(0), 3000);

    if (newCount >= 5) {
      setDevTapCount(0);
      loadSeedData().then(() => {
        refreshData();
        if (Platform.OS !== "web") {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          Alert.alert("Dev mode", "14 days of seed data loaded!");
        }
      });
    }
  };

  if (!isLoaded) return null;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          {
            paddingTop: topPadding + spacing.lg,
            paddingBottom: bottomPadding + 100,
          },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={[styles.title, { color: colors.foreground }]}>Settings</Text>

        <Animated.View entering={FadeInDown.duration(300).delay(50)}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
            GOAL
          </Text>
          <View
            style={[styles.card, { backgroundColor: colors.card, ...shadow.sm }]}
          >
            <SettingRow label="Daily cup goal" last>
              <View style={styles.goalInputRow}>
                <TouchableOpacity
                  onPress={() => {
                    const n = Math.max(1, parseInt(goalInput, 10) - 1);
                    setGoalInput(String(n));
                    updateSettings({ dailyGoal: n });
                  }}
                  style={[styles.stepBtn, { backgroundColor: colors.muted }]}
                >
                  <Ionicons name="remove" size={18} color={colors.foreground} />
                </TouchableOpacity>
                <TextInput
                  style={[
                    styles.goalInput,
                    {
                      color: colors.foreground,
                      borderColor: colors.border,
                    },
                  ]}
                  value={goalInput}
                  onChangeText={setGoalInput}
                  onBlur={handleGoalSave}
                  keyboardType="number-pad"
                  maxLength={2}
                  returnKeyType="done"
                  onSubmitEditing={handleGoalSave}
                />
                <TouchableOpacity
                  onPress={() => {
                    const n = Math.min(20, parseInt(goalInput, 10) + 1);
                    setGoalInput(String(n));
                    updateSettings({ dailyGoal: n });
                  }}
                  style={[styles.stepBtn, { backgroundColor: colors.muted }]}
                >
                  <Ionicons name="add" size={18} color={colors.foreground} />
                </TouchableOpacity>
              </View>
            </SettingRow>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.duration(300).delay(100)}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
            FAVORITE DRINKS
          </Text>
          <View
            style={[styles.card, { backgroundColor: colors.card, ...shadow.sm }]}
          >
            {drinkPresets.map((preset, idx) => (
              <SettingRow
                key={preset.id}
                label={preset.label}
                last={idx === drinkPresets.length - 1}
              >
                <Switch
                  value={settings.favoriteDrinks.includes(preset.id)}
                  onValueChange={() => toggleDrink(preset.id)}
                  trackColor={{
                    false: colors.muted,
                    true: colors.primary,
                  }}
                  thumbColor="#fff"
                />
              </SettingRow>
            ))}
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.duration(300).delay(150)}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
            CAFFEINE VALUES (mg)
          </Text>
          <View
            style={[styles.card, { backgroundColor: colors.card, ...shadow.sm }]}
          >
            {drinkPresets.map((preset, idx) => (
              <SettingRow
                key={preset.id}
                label={preset.label}
                last={idx === drinkPresets.length - 1}
              >
                <TextInput
                  style={[
                    styles.caffeineInput,
                    {
                      color: colors.foreground,
                      borderColor: colors.border,
                      backgroundColor: colors.muted,
                    },
                  ]}
                  value={String(
                    settings.customCaffeine[preset.id] ?? preset.caffeinemg
                  )}
                  onChangeText={(v) => handleCaffeineChange(preset.id, v)}
                  keyboardType="number-pad"
                  maxLength={4}
                  returnKeyType="done"
                />
              </SettingRow>
            ))}
          </View>
        </Animated.View>

        {Platform.OS !== "web" && (
          <Animated.View entering={FadeInDown.duration(300).delay(200)}>
            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
              REMINDERS
            </Text>
            <View
              style={[styles.card, { backgroundColor: colors.card, ...shadow.sm }]}
            >
              <SettingRow
                label="Daily reminder"
                last={!settings.notificationsEnabled}
              >
                <Switch
                  value={settings.notificationsEnabled}
                  onValueChange={handleNotificationToggle}
                  trackColor={{
                    false: colors.muted,
                    true: colors.primary,
                  }}
                  thumbColor="#fff"
                />
              </SettingRow>
              {settings.notificationsEnabled && (
                <SettingRow label="Reminder time" last>
                  <View style={styles.timeRow}>
                    <TextInput
                      style={[
                        styles.timeInput,
                        {
                          color: colors.foreground,
                          borderColor: colors.border,
                          backgroundColor: colors.muted,
                        },
                      ]}
                      value={String(settings.notificationHour).padStart(2, "0")}
                      onChangeText={(v) => handleTimeChange("hour", v)}
                      keyboardType="number-pad"
                      maxLength={2}
                    />
                    <Text style={[styles.timeSep, { color: colors.foreground }]}>
                      :
                    </Text>
                    <TextInput
                      style={[
                        styles.timeInput,
                        {
                          color: colors.foreground,
                          borderColor: colors.border,
                          backgroundColor: colors.muted,
                        },
                      ]}
                      value={String(settings.notificationMinute).padStart(
                        2,
                        "0"
                      )}
                      onChangeText={(v) => handleTimeChange("minute", v)}
                      keyboardType="number-pad"
                      maxLength={2}
                    />
                  </View>
                </SettingRow>
              )}
            </View>
          </Animated.View>
        )}

        <Animated.View entering={FadeInDown.duration(300).delay(250)}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
            DATA
          </Text>
          <View
            style={[styles.card, { backgroundColor: colors.card, ...shadow.sm }]}
          >
            <TouchableOpacity
              style={[styles.dangerRow]}
              onPress={handleReset}
            >
              <Text style={[styles.dangerText, { color: colors.destructive }]}>
                Reset all data
              </Text>
              <Ionicons
                name="trash-outline"
                size={18}
                color={colors.destructive}
              />
            </TouchableOpacity>
          </View>
        </Animated.View>

        <TouchableOpacity
          style={styles.versionArea}
          onPress={handleDevTap}
          activeOpacity={0.6}
        >
          <Text style={[styles.versionText, { color: colors.mutedForeground }]}>
            Coffee Count v1.0
          </Text>
          {devTapCount > 0 && devTapCount < 5 && (
            <Text style={[styles.devHint, { color: colors.mutedForeground }]}>
              {5 - devTapCount} more tap{5 - devTapCount !== 1 ? "s" : ""} for dev mode
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: spacing.base,
    gap: spacing.sm,
  },
  title: {
    fontSize: fontSize["2xl"],
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.8,
    marginBottom: spacing.sm,
  },
  sectionLabel: {
    fontSize: fontSize.xs,
    fontFamily: "Inter_600SemiBold",
    textTransform: "uppercase",
    letterSpacing: 1.2,
    paddingHorizontal: spacing.xs,
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
  },
  card: {
    borderRadius: 16,
    overflow: "hidden",
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    gap: spacing.base,
  },
  settingLabel: {
    flex: 1,
    fontSize: fontSize.base,
    fontFamily: "Inter_400Regular",
  },
  goalInputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  goalInput: {
    width: 48,
    height: 36,
    borderWidth: 1,
    borderRadius: 8,
    textAlign: "center",
    fontSize: fontSize.md,
    fontFamily: "Inter_600SemiBold",
  },
  caffeineInput: {
    width: 64,
    height: 34,
    borderWidth: 1,
    borderRadius: 8,
    textAlign: "center",
    fontSize: fontSize.sm,
    fontFamily: "Inter_500Medium",
  },
  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  timeInput: {
    width: 48,
    height: 36,
    borderWidth: 1,
    borderRadius: 8,
    textAlign: "center",
    fontSize: fontSize.md,
    fontFamily: "Inter_600SemiBold",
  },
  timeSep: {
    fontSize: fontSize.lg,
    fontFamily: "Inter_600SemiBold",
  },
  dangerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
  },
  dangerText: {
    fontSize: fontSize.base,
    fontFamily: "Inter_500Medium",
  },
  versionArea: {
    alignItems: "center",
    paddingTop: spacing.xl,
    paddingBottom: spacing.base,
    gap: spacing.xs,
  },
  versionText: {
    fontSize: fontSize.sm,
    fontFamily: "Inter_400Regular",
  },
  devHint: {
    fontSize: fontSize.xs,
    fontFamily: "Inter_400Regular",
    opacity: 0.6,
  },
});
