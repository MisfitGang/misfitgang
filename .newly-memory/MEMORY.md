# Memory index

- [Misfit Gang project](misfit-gang-project.md): what the app is, its source site, and the read-only constraint.
- [Uniwind font hyphen trap](uniwind-font-hyphen-trap.md): hyphenated font family names crash the app; use hyphen-free names.
- [Viewer gestures](viewer-gestures.md): one pan reads both axes; no screen-wide tap gesture in the viewer.
- [Shared archive](shared-archive.md): photos live in a password-gated backend archive read by app and website.
- [Boot splash](boot-splash.md): the launch screen is the icon artwork on #040404; where the art lives and the SplashScreen import trap.
- [Info portrait](info-portrait.md): Info opens with the poster, then Pairo's portrait, which already carries his statement.
- [Frame files & thumbs](frame-file-thumbs.md): sharing takes the full photo via prepareFrameFile; shared photos show from local 480px thumbs.
- [Saving to Fotos](media-library-save-api.md): saveToLibraryAsync throws on this version; use Asset.create, write-only photo permission.
- [Gallery shelves](gallery-shelves.md): shelves store, moving photos, preset detail, the modal text-field crash, and the chip ink trap.
- [Own Cloudflare backend](own-cloudflare-backend.md): the owner's Cloudflare + Neon deploy configs, runbook, photo re-upload, and the tracing trap.
