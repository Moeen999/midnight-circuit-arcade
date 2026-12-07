# Midnight Circuit Arcade — Brick Breaker

A complete, original brick-breaker built with **React Native + Expo (TypeScript)**, rendered with **@shopify/react-native-skia** at 60 FPS, driven by a **Reanimated UI-thread physics loop**. 100% local: no account, no backend, no tracking. Everything (progress, stars, skins, settings) is stored on-device with AsyncStorage.

## Quick start

```bash
# 1. Install dependencies
npm install

# 2. Regenerate the bundled sound + icon assets (only needed once; they are committed)
npm run assets

# 3. Run it
npm start            # Expo dev server — scan the QR with Expo Go (Android)
npm run android      # same, targeting Android
```

> Skia + Reanimated contain native code. **Expo Go works** on Android for this app
> (SDK 58 bundles these modules). For a production-grade experience use a
> development build: `npx expo run:android` or `eas build --profile development`.

## Build for Android with EAS

```bash
npm install -g eas-cli       # or: npx eas-cli
eas login
eas build:configure          # eas.json is already provided
eas build -p android --profile preview     # standalone APK
eas build -p android --profile production  # AAB for Play Store
eas submit -p android --profile production # draft upload to Play (internal track)
```

## Play Store extras

- Listing copy: `store/listing.txt`
- Privacy policy (host with GitHub Pages from `/docs`):  
  `https://Moeen999.github.io/midnight-circuit-arcade/privacy.html`
- In-app policy screen: Home → Privacy policy

## Gameplay

- **Rounds** — 25 handcrafted layouts (symmetries, fortresses, waves, vaults) with
  1–3 star score thresholds. Clear a round to unlock the next.
- **Endless mode** — deterministic, escalating waves; carry score and lives between
  waves and chase your best wave / high score.
- **Boosts** — Multi-ball (up to 4 balls), Wide Paddle, Power Strike (double damage),
  ×2 Score, Extra Life (cap 5). Boost timers show in the HUD.
- **Scoring** — brick hits chain a combo multiplier; breaking is worth more than
  chipping; clear rounds award a lives bonus; star thresholds reward aggressive play.

## Controls

Drag anywhere on the field to move/aim the paddle. While the ball is docked, the
aim guide sweeps with your position — release to launch. Angle of reflection
depends on where the ball lands on the paddle.

## Skins

8 original vector skins (Core Orb, Pulse Ring, Prism Shard, Solar Flare, Volt Bar,
Neon Glide, Aegis Plate, Carbon Rail) rendered live with Skia. Earn **Circuit
Points** from clears, high scores and waves to unlock them. Starters are free.

## Project structure

```
src/
  app/            Expo Router screens (home, levels, skins, game) + root layout
  components/     Shared UI kit, Skia icons, backdrop, modals
  game/
    engine.ts     Pure physics/scoring simulation ('worklet'-safe)
    render.ts     Skia scene recorder (bricks, balls, trails, particles, aim)
    GameSession.tsx  Frame loop on the UI thread + gesture + HUD bridge
    levels.ts     25 handcrafted rounds + deterministic endless generator
    skins.ts      Skin catalog          types.ts   Shared types
    theme.ts      Palette + tabular-nums helpers
  hooks/          useProgress — AsyncStorage persistence provider
  lib/            audio (expo-audio) + haptics (expo-haptics) managers
assets/
  sfx/            Generated 16-bit WAVs (scripts/generate-sfx.mjs)
scripts/          Asset generators (pure Node, zero dependencies)
tests/            Node test-runner suite for the engine (npm test)
```

## Scripts

| Command        | What it does                                  |
| -------------- | --------------------------------------------- |
| `npm start`    | Expo dev server (Expo Go / dev build)         |
| `npm run typecheck` | `tsc --noEmit` strict type check         |
| `npm test`     | Compiles + runs the engine test-suite         |
| `npm run assets` | Regenerates all SFX + icon PNGs             |

## Design notes

- Palette: bg `#070B14`, surfaces `#10172A` / border `#1E2A4A`, accent `#38BDF8`,
  amber `#F59E0B`; brick HP colors cyan → violet → coral → armored amber.
- All counters use `fontVariant: ['tabular-nums']` so HUD numbers never jitter.
- Physics runs entirely on the UI thread (`useFrameCallback` + worklets); React
  re-renders only the HUD ~10 Hz. The whole playfield is a single Skia `<Picture>`
  re-recorded per frame — cheap and tear-free.
- Anti-tunneling: substepped integration + minimum vertical velocity clamp +
  clean `useFrameCallback` teardown on pause/unmount.
