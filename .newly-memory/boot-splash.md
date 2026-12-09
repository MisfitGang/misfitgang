---
name: boot-splash
description: "The cold-start screen is the owner's icon artwork on #040404; where the art and the cover live."
metadata:
  node_type: memory
  type: project
  originSessionId: a56a42de-8c92-49c0-ab26-2bfe1797255c
  modified: 2026-12-09T10:08:49.564Z
---

The launch screen is the app's own icon design (white neon arch + script "MisfitGang" on
near-black #040404), from the owner's attached artwork
`.newly/attachments/MisfitGangApkIcon-1.jpg` (1920×1920).

- `assets/images/splash-icon.png` — 1024×1024 native splash art, referenced by the
  `expo-splash-screen` plugin in `app.json` with `backgroundColor: "#040404"`.
- `assets/boot/splash-art.jpg` — 512×512, shown by the in-app boot cover
  (`src/features/boot/components/boot-cover.tsx`), which holds 1.5 s opaque then fades
  480 ms into Archivo. It is mounted once in `src/app/_layout.tsx` and unmounted after.
- `_layout.tsx` calls `SplashScreen.preventAutoHideAsync()` at module scope and
  `hideAsync()` once fonts load. Import it as `import * as SplashScreen from
  'expo-splash-screen'` — a default import is `undefined` and crashes the app at launch.

**Why:** The dev preview runs on a shared pre-built shell, so the native splash in
`app.json` does not apply in preview: Android shows the shell's white launch window for a
frame before the boot cover mounts. The configured dark splash shows in real release
builds. Do not try to chase that white frame in preview; it is not the app's own window.

**How to apply:** Any change to the launch art means regenerating both files from the
attachment and a full native build. Keep the two colours equal (#040404) so the handover
is invisible.
