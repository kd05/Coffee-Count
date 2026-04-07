# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Artifacts

### Coffee Count (`artifacts/coffee-count`)
- **Type**: Expo mobile app (React Native + TypeScript)
- **Preview path**: `/`
- **Description**: Premium offline mobile habit tracker for daily coffee intake
- **Tech**: Expo SDK 54, React Navigation (via expo-router), AsyncStorage, expo-haptics, expo-linear-gradient, react-native-reanimated v3, react-native-svg, expo-notifications
- **Architecture**: Fully offline, no backend, no auth. AsyncStorage-only persistence.

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Coffee Count Structure

```
artifacts/coffee-count/
  src/
    types/           TypeScript interfaces
    theme/           Spacing, fontSize, shadow tokens
    data/            Drink presets (caffeine values, labels)
    storage/         AsyncStorage encapsulation
    utils/           Date helpers, stats calculations, seed data
    services/        Notification service
    context/         AppContext — shared state provider
    components/      Shared components (ProgressRing, DrinkChip, CoffeeButton, etc.)
  app/
    _layout.tsx      Root layout + AppProvider + navigation guard
    onboarding.tsx   3-step onboarding
    (tabs)/
      _layout.tsx    4-tab bar
      index.tsx      Home
      progress.tsx   Progress & stats
      history.tsx    Entry history
      settings.tsx   Settings
  constants/colors.ts  Color palette (espresso/caramel theme)
```

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
