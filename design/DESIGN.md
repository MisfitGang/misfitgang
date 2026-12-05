# Misfit Gang — design plan

## Grounded in the subject

- **Subject:** *Misfit Gang*, Pairo's photographic archive. Eight colour portraits shot on a
  sunlit street in Portugal — a lace top against a black railing, a yellow ribbon in a park,
  a black hat behind a screen of leaves, a coffee cup under a neon *ESQUINA BARRAIÁN*. Framed
  by a dark, grainy cover: a face, a tower, a figure walking out of halftone dust.
- **Who uses it:** whoever the link reaches — friends of the photographer, a model checking
  her own frames, a stranger who liked one picture on a story. They open it on a phone, in a
  feed glance, one-handed.
- **Core action:** flip through the archive — open a frame full screen, move to the next one,
  and keep the ones worth keeping.
- **Moment of use:** in hand, in poor light, at arm's length. The photographs are the light
  source; everything around them goes matte black so the image carries the screen.

## Three directions

1. **Contact sheet** — a photographer's proof sheet: mono frame numbers, hairline rules, the
   archive as a grid of frames under a loupe. Matte black, no colour, type as annotation.
2. **Gallery wall** — white room, generous air, framed prints with wide mats, small cards
   beneath each. Editorial, quiet, museum-like.
3. **Night club flyer** — heavy condensed type, halftone dot screens, grain, high-contrast
   grit, the cover's poster energy pushed through every screen.

**Picked: 1, Contact sheet**, with 3's grain and the cover's halftone as its texture.
*Why the others lost:* the gallery wall fights the app — on a phone in the dark, white mats
would be the brightest thing on screen and the photographs would stop being the light; the
flyer puts type in front of the pictures, which is the opposite of an archive whose whole
claim is "just the photos". The contact sheet is the one direction that is *of* photography
rather than *about* looking at pictures: it makes the frame number, the sheet and the loupe
into navigation, and it is the only one that can go full-bleed black without feeling like a
default dark theme.

## Palette — five achromatic values, drawn from the darkroom

The source is genuinely colourless (every token is `oklch(… 0 0)`). That discipline is the
identity, so it is kept exactly: **no hue anywhere in the chrome.** The only colour on screen
is inside the photographs, and the cover — the app's one black-and-white image — is the one
place the app itself desaturates a photo.

| Name | Hex | Token | Use |
| --- | --- | --- | --- |
| ink | `#0A0908` | `--background` | the page, the viewer, the tab bar |
| paper | `#F6F6F5` | `--foreground` / `--accent` | type, the white pill, the selected tab |
| graphite | `#232326` | `--surface` / `--card` | the floating card, the info panel |
| ash | `#9A9A9E` | `--muted` | meta, frame numbers, unselected rail icons |
| hairline | `rgba(255,255,255,0.10)` | `--border` | rules, card edges, dividers |

Accent is **paper (white)**, exactly as the web's `--primary: oklch(97% 0 0)`. Every "do the
thing" control is the white pill; nothing else is allowed to be a loud surface. Selection
(the saved frames) is marked in paper too — a filled white frame number, never a colour.

Dark only. `app.json` stays `automatic` (it is a native input and must not be touched), so
both theme variants carry the *same* values and the shell is forced to the dark palette on
every device: the archive is a darkroom, not a light-mode app.

## Type voice

- **Display — Inter Tight**, 600, `tracking-tight`, as on the web (`48px / -1.2px`). The one
  place type is big: the masthead. It is a wide, tense grotesque, like a contact sheet's
  heading, not a friendly rounded face.
- **Body / UI — Plus Jakarta Sans**, 400/500, as on the web. Plain, slightly warm, legible at
  `text-sm` in the dark.
- **Annotation — SF Mono** (`ui-monospace`): frame numbers `01`, the counter `03 / 08`, the
  `\ ∵ /` mark, the share link. This is the contact-sheet voice — everything that is *about*
  a photograph rather than in it is monospaced and small.
- Sizes: masthead 44–48, screen titles 30, photo titles 17 display, meta 13 body, annotation
  11–12 mono. Dynamic Type respected by using `allowFontScaling` defaults (never fixed
  line-height on multi-line type).

## Imagery

**The archive's own nine photographs**, downloaded from the source and bundled under
`assets/archive/` — not generated, because a named person's portraits cannot be approximated
by a model. `cover.jpg` is the grainy black-and-white cover; `p01–p08` are the eight colour
frames.

One photographic rule runs through every screen: **colour stops at the frame.** The cover is
rendered `grayscale` full-bleed behind the masthead (as the web does), the thumbnails sit in
their own rounded frames at full colour, and the viewer is edge-to-edge colour on pure ink.
A film-grain tile at ~4% overlays the cover and the viewer chrome so the app reads as printed
matter, not as a UI.

Frame titles are the archive's own, in Spanish: *Reja, Rampa, Jardín, Sombrero, Follaje,
Esquina, Columna, Asomada.*

## The shell

Three native tabs, iOS Liquid Glass, content scrolling beneath — the web's floating left rail
costs a thumb's reach on a phone, so it becomes the platform's own bar. **Compartir** is not a
tab: it is an action in the Info screen and a toolbar button on the archive, which is where a
share belongs on mobile.

```
┌───────────────────────────────┐
│                               │   ink, safe-area top
│      cover photo, grayscale   │   ← bleeds to both edges, scrolls under
│      full bleed, grain 4%     │
│                               │
│  \ ∵ /                        │   mono, ash
│  Misfit Gang                  │   Inter Tight 48, paper
│  Pairo · Archivo fotográfico  │   body 15, ash
│  (8)                          │
│  ┌──────────────┐ ┌────────┐  │
│  │ Ver galería →│ │  Info  │  │   white pill / hairline pill
│  └──────────────┘ └────────┘  │
│                               │
│  NUEVAS SUBIDAS               │   mono 11, ash, tracking wide
│  ┌──┐┌──┐┌──┐┌──┐ →           │   horizontal strip, 88pt frames
│  │01││02││03││04│             │   number under each, mono
│  └──┘└──┘└──┘└──┘             │
│                               │
│  ▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁      │   glass tab bar, scrolls under
└───────────────────────────────┘
   Archivo   Galería   Info
```

The first screen drawn two ways: **(a)** masthead over the full-bleed cover with the contact
strip below the fold; **(b)** a pure contact sheet, grid first, masthead as a small header.
**(a) kept** — the cover *is* the thesis (it is the strongest image in the set and the only
one that carries the gang's name), and opening on eight small rectangles would make a
portrait archive's first impression a grid of thumbnails. The strip sits below the fold so
the cover still gets the whole first screen.

Second screen — **Galería**, a scrolling column of frames, one per row at full width, mono
number and title beside each. Not a 2-up grid: these are portraits, and cropping them into
squares costs the composition that makes them worth looking at.

```
│  Galería                      │   Inter Tight 30
│  Pairo · 8 fotografías        │   body 14, ash
│  ┌───────────────────────────┐│
│  │                           ││   full-colour frame, aspect from the file
│  │         p01.jpg           ││   rounded-2xl
│  │                           ││
│  └───────────────────────────┘│
│  01 · Reja              ◎     │   mono number · title, bookmark glyph right
│  ┌───────────────────────────┐│
```

Third screen — **Info**, the darkroom card: the mark, Pairo's statement set large and
centred, the mark again as a closing rule, then two mono-labelled rows and the share pill.
It stays a card (as the web has it) because it is a statement, not a list of records.

**The viewer** — a full-screen route, not a tab. Ink, the photo edge-to-edge contain-fit, a
mono counter `03 / 08` at the top-left, the title and its save control at the bottom. Swipe
horizontally to move through the archive, swipe down (or tap the counter's close glyph) to
leave.

```
┌───────────────────────────────┐
│ ✕            03 / 08          │   mono, paper / ash
│                               │
│                               │
│          ┌─────────┐          │
│          │         │          │
│          │ p03.jpg │          │   1:1 contain, edge-to-edge ink
│          │         │          │
│          └─────────┘          │
│                               │
│  Jardín                       │   display 22
│  Pairo · Archivo fotográfico  │   mono 12, ash
│  ┌───────────────────────────┐│
│  │  ◎  Guardar en selección  ││   hairline pill, fills when saved
│  └───────────────────────────┘│
└───────────────────────────────┘
```

## The signature moment — "the frame lifts"

Tapping any frame (in the strip or the gallery) does not navigate to a new page: the chosen
photograph **lifts off the sheet**. The tapped image's on-screen rectangle is measured, the
viewer opens with the photo already at that rectangle, and it springs out to its final
position while the ink backdrop fades up behind it and the grain settles over the top — as if
a print were picked up off a table and held to the light. A light impact haptic fires on the
lift; the counter and title fade in a beat later so the photograph arrives alone.

Closing reverses it: the picture springs back down to the thumbnail it came from, and the
sheet is exactly where it was.

Built on `springs.settle` from `@/lib/motion` (motion dial set to `lively` for this app: the
archive is a physical object, and the lift and the swipe need weight), reduced-motion honoured
by dropping straight to a crossfade.

**The collect loop's moment:** *Guardar en selección*. The bookmark outline fills from the
bottom in a quick wipe, the label changes to `En la selección`, the counter chip in the
gallery ticks up with a `Presets.success` haptic, and the frame's number in the contact sheet
fills paper-white. It is the one thing in the app that changes state rather than position, so
it is the one thing that gets the haptic on success.

One celebration, fired once: when all eight frames have been saved, the selection chip in
Galería expands into a single line — `Selección completa · 8 de 8` — with a soft bloom in
paper and a success haptic. Never again after that.

## Structure check

- First screen opens on the plan's thesis (the cover, full bleed), not a greeting or a stat
  grid. ✔
- No small-grey-uppercase-labels-on-white-cards: there are no white cards anywhere, and the
  only uppercase label is the contact sheet's own field label in mono. ✔
- The accent is the plan's paper white, not the starter's magenta. ✔
- The add action is not a full-width accent pill under a list — the primary action is the
  white pill beside the masthead, in the thumb zone above the bar. ✔
- No "big number over a progress bar": the counter is mono annotation beside the picture it
  counts. ✔
- Tabs are the app's own three sections, each with its own SF Symbol. ✔
- No cream/terracotta. ✔
- Seed content is the archive's own eight titled frames, not habit names or deck names. ✔

## The boot screen — the supplied clip

Spec from `.newly/attachments/MGvertical.mp4` (4.96 s, 576×1024, 30 fps, cropped to the phone
in `info.txt`). The owner filmed this themselves and asked for it as the loading page, so it
**is** the design, not a reference to reinterpret.

1. **What it shows.** A black screen out of which the archive's mark ignites: the arched "M"
   monogram and the *Misfit Gang* script under it, both glowing white, breathing and
   sharpening, with a soft grey haze behind them that drifts and lifts; at the end the mark
   is fully lit and the haze spreads into a wide vignette.
2. **Elements, measured.**
   - Background: pure `#000000` at the edges (sampled 0,0,0), rising to a mid grey blur behind
     the mark (`#868686` at its brightest, f2/f4.9 at y≈700 of 1024).
   - The mark: white glowing stroke, about 1px→3px core with a wide bloom; occupies ~62% of
     the width, centred horizontally, its optical centre at ~52% of the height.
   - The script "Misfit Gang": white glowing script, ~55% of the width, sitting on the
     monogram's baseline at ~65% of the height.
   - No other UI, no text, no spinner.
3. **Motion.** t=0–0.6 s almost black with the faintest grey smear; the mark appears at
   ~0.8 s as a dim ghost, and from 1.0 s to 3.5 s it sharpens and brightens (the bloom grows,
   the stroke turns white) while the haze behind it swells; 3.5–5.0 s the mark holds, fully
   lit, and the haze pushes outward past the frame. The change is even and rhythmic across the
   whole screen, i.e. **timed, not touched**. Built as the real clip, looping is not wanted:
   it plays once, then hands over.
4. **Handover.** Inferred: the video never shows the app. The clip plays once on a black
   surface, then cross-fades into Archivo. A tap anywhere skips it. Nothing in it is a
   control; it is a loading page, so it also cannot be swiped away by accident.
5. **When it shows.** Only on a cold start (first mount of the app), not on every return from
   the background and not on a phone that is already running — a four-second gate every time
   the person glances back at the app would be the opposite of help. Inferred, and chosen so
   the archive is not slowed down on repeat visits.
6. **Native side.** The platform splash before JS loads uses the same mark on `#0A0908`
   (`expo-splash-screen` in `app.json`), so the hand-off from the OS splash to the clip is
   black-to-black instead of the old blue/white flash.

**Done means:** cold start shows black, the mark ignites exactly as the clip does, then
cross-fades to Archivo; a second open of the app goes straight to Archivo; nothing else on
any screen changed.

## What makes it unmistakable

Matte black with no hue, grain over the chrome, mono frame numbers annotating full-colour
portraits, and a photograph that lifts off the sheet into your hand.
