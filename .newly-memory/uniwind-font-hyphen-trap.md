---
name: uniwind-font-hyphen-trap
description: Font family names with hyphens crash Uniwind at runtime; register hyphen-free names
metadata:
  node_type: memory
  type: feedback
  originSessionId: a56a42de-8c92-49c0-ab26-2bfe1797255c
  modified: 2026-12-04T13:10:25.045Z
---

Font families registered with hyphens (e.g. `'InterTight-600'`, `'ui-monospace'`) crash the
app at startup with `ReferenceError: Property 'InterTight' doesn't exist`. Uniwind's style
compiler reads the hyphen inside a font token as a minus sign and evaluates it as an expression.

**Why:** This cost several build-and-check cycles on the Misfit Gang app; the error surfaces as
a red Render Error overlay or a blank white screen, not as a stylesheet error.

**How to apply:** In `useFonts`, register hyphen-free family names (`InterTight`,
`PlusJakartaMedium`, `JetBrainsMono`) and point the `--font-*` tokens in `src/global.css` at
those names. Never use bracket classes such as `font-[InterTight-600]`; use the theme
utilities (`font-display`, `font-ui`, `font-mono`). Do not name a token `--font-medium` —
that collides with Tailwind's weight utility.
