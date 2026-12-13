---
name: info-portrait
description: "The Info tab opens with the Misfit Gang poster, then Pairo's portrait; the portrait carries his statement, so don't retype it."
metadata:
  node_type: memory
  type: project
  originSessionId: a56a42de-8c92-49c0-ab26-2bfe1797255c
  modified: 2026-12-13T01:19:48.136Z
---

Above it, Info opens with the productora's poster (`assets/archive/poster.jpg`, `archivePoster`),
the owner's `AVATAR_APP.jpg` kept verbatim at 1080×1080 and shown whole (`contentFit="contain"`
in a 1:1 card): the drawn mark over black with the productora line and the story of the 2026
hacking. Contacto under it reads `archive.contactNote` ("Para sesiones y colaboraciones") then
`archive.contactEmail`; the old "enlace directo a la galería" block is gone for good.

Below the poster comes Pairo's own photograph (`assets/archive/pairo.jpg`, exported as
`archivePortrait` / `archivePortraitAspect` from `src/features/archive/data/frames.ts`): his
declaration is set into the picture itself, ellipsis included. The tab therefore shows the
portrait instead of repeating `archive.statement` in type. The current picture (replaced
2026-12-12 from `InShot_20261212_164349180.jpg`) is him in a black cap with a cigarette in
front of a laptop showing the masked-face print; resized to 1440×1305, aspect `1440 / 1305`.

**Why:** he asked for the image in the Info area, and the picture is the statement.

**How to apply:** a statement change means a new image from the owner, not new text on the
screen; the Archivo screen still types `archive.statement` under the cover.
