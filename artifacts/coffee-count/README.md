# Coffee Count

A premium offline mobile habit tracker for logging daily coffee intake. Built with Expo SDK 54, React Native, and TypeScript.

## Running the App

```bash
# From the workspace root
pnpm --filter @workspace/coffee-count run dev

# Or scan the QR code from the Replit URL bar menu to test on your physical device via Expo Go
```

## Where to Change Things

### Theme Colors
Edit `constants/colors.ts`. The palette uses warm espresso and caramel tones:
- `espresso` — deep dark brown `#3C1A08` (used on splash, onboarding backgrounds)
- `caramel` — golden accent `#C8860A` (used on today's bar, goal indicators)
- `primary` — medium brown `#8B4513` (used on buttons, progress ring, active states)
- `cream` / `foam` — off-white background tones

### Drink Presets & Caffeine Values
Edit `src/data/drinkPresets.ts` to add, remove, or rename drinks, or change default caffeine values.

Users can also override caffeine per drink in the **Settings** screen.

### Calculation Logic
- `src/utils/statsUtils.ts` — streak calculation, all-time stats, progress percentage
- `src/utils/dateUtils.ts` — date formatting helpers
- `src/utils/seedData.ts` — dev seed data generator

### Daily Goal
Default is 3 cups. Users set this in onboarding and can edit it in **Settings**.

### Notifications
Configured in `src/services/notificationService.ts`. Uses `expo-notifications`. Toggled in **Settings** (iOS/Android only; notifications don't work on web).

## How to Load Seed Data (Dev Mode)

1. Go to the **Settings** tab
2. Scroll to the bottom and tap the "Coffee Count v1.0" version text **5 times rapidly**
3. A confirmation will appear and 14 days of realistic randomized data will be loaded
4. Pull to refresh or navigate away and back to see the data in Progress and History

## App Structure

```
src/
  types/          TypeScript interfaces (CoffeeEntry, DailyLog, UserSettings, etc.)
  theme/          Spacing, font size, shadow tokens
  data/           Drink presets and caffeine defaults
  storage/        AsyncStorage encapsulation (all persistence logic here)
  utils/          Pure utility functions (stats, dates, seed data)
  services/       Notification service
  context/        AppContext — shared state, logging actions
  components/     Shared UI components

app/
  _layout.tsx     Root layout, font loading, AppProvider, navigation guard
  onboarding.tsx  3-step onboarding (welcome, goal, drinks)
  (tabs)/
    _layout.tsx   Tab bar configuration
    index.tsx     Home — big button, progress ring, drink chips, undo
    progress.tsx  Weekly bar chart + streak + all-time stats
    history.tsx   Date-grouped entries list with delete
    settings.tsx  Goal, drinks, caffeine values, notifications, data reset
```

## Architecture Notes

- **Fully offline** — no backend, no auth, no external API calls
- **AsyncStorage** — all data persisted locally on device
- **AppContext** — single context for app state, logs, and settings
- **Reanimated v3** — progress ring animation, button bounce, chip scale
- **expo-haptics** — satisfaction feedback on every log action
