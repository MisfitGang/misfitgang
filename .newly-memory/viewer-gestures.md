---
name: viewer-gestures
description: "How the frame viewer's gestures are wired, and the two traps that broke them"
metadata:
  node_type: memory
  type: project
  originSessionId: a56a42de-8c92-49c0-ab26-2bfe1797255c
  modified: 2026-12-04T14:01:11.895Z
---

The frame viewer (`src/features/archive/components/frame-viewer.tsx`) uses ONE `Gesture.Pan`
for everything, deciding direction on release from which translation axis is larger.

Two traps, both found by check-app on the simulator:

1. **`Gesture.Race(panA, panB)` for horizontal vs vertical kills the vertical one.** The
   first pan to activate swallows the touch, so a slow downward drag never reached the
   pull-down pan at all. One pan that reads both axes on release is what works.
2. **A `Gesture.Tap` wrapped around the whole viewer fires when a button inside it is
   tapped.** That made "Guardar en selección" both save the frame and dismiss the viewer.
   There is deliberately no tap-to-close gesture; the X and a downward pull are the only
   ways out.

**Why:** these both look correct in code review and only show up on a device.

**How to apply:** in this viewer, never add a pan per direction or a screen-wide tap
gesture. Vertical pull follows the finger through a `drag` shared value offsetting the
photo's `top`, and closes past 80pt (or a >700 velocity throw past 24pt).
