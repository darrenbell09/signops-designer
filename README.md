# SignOps Designer

Open-source, Outlook-safe email signature designer and a clickable SignOps console prototype.

This repository holds the editor library and a static demo. It is not wired into the SignOps app yet.

## What you get

- A TypeScript signature document model with schema version 2, including row and column layouts
- A renderer that emits table-based HTML and a plain-text alternative
- An allowlist HTML sanitizer on the render path
- An embeddable designer: a large canvas with Fit / 100% / 125% / 150% zoom, a default 560px signature width, collapsible side panels, focus mode, freeform-feeling drag and drop that snaps into rows and columns, a gallery of distinct starter layouts with large thumbnails and Photo / Brand / Campaign / Industry / Compact filters, an inspector `+ Insert field` menu, brand kit styles, undo/redo, version history, reply versus new-message layouts, and client preview simulations including a remapped dark-mode preview

## Layout model

Email clients, especially Outlook desktop, do not support absolute positioning. The editor therefore feels freeform while the document stays a grid:

- A signature is a list of **rows**. Each row has one to four **columns**. Each column stacks leaf blocks.
- Drop a block on the **left or right** of another block to create a column beside it.
- Drop a block **above or below** a block to stack it in that column, or into the gap between rows to create a new row.
- Drop into the middle of a column to append or insert there.
- Snap guides label the intent: Place left, Place right, Place above, Place below, Drop into column, or New row.
- The renderer compiles that grid to nested presentation tables with explicit pixel widths. Sent HTML never uses flex, grid, or absolute coordinates.

Limits: blocks cannot overlap, float, or sit at arbitrary x/y pixels. Spacing is row gap, column width, padding, and spacer blocks. Four columns is the maximum in one row. See [`docs/design.md`](docs/design.md).
- A static admin console prototype with fake Bright Harbor Co data

## Run the prototype

```bash
npm install
npm run build
npm run demo
```

`npm run build` writes the hostable site to `dist/`. Serve that directory with any static file server. The entry file is `dist/index.html`.

`npm run demo` builds, then serves `dist/` at [http://127.0.0.1:4173](http://127.0.0.1:4173).

The prototype is a static site. You can also copy `dist/` to any host that serves files. No backend is required. Asset paths are relative, so the same `dist/` folder works at a domain root or in a subdirectory. Signature HTML points social icons at `./assets/social/` and contact glyphs at `./assets/contact/`. When a signature is sent, rewrite those paths to absolute https URLs on the host that serves the PNG files. Outlook desktop needs those hosted images.

Brand social icons (`assets/social/brand/*.png`) are @2x tiles (~26px rendered): white fill, light edge, glyph centered. They stay readable when a client paints a dark message pane and strips CSS. Rebuild them with `python3 scripts/raster-brand-tiles.py` (Pillow) after editing `assets/social/glyphs/brand/`. Mono and badge sets are unchanged and still swap or recolor for dark preview.

On a phone-width screen the console stacks the signature cards, and the designer switches between Blocks, Canvas, and Style.

## Embed the designer

After `npm run build`, a host page can load `dist/designer.js` and call `mountDesigner`. Give the mount node a definite height so the floating zoom control stays on screen.

```js
const designer = SignOpsDesigner.mountDesigner(document.getElementById("editor"), {
  document: savedJson,
  onSave(json) { /* persist json */ },
  published: false,
  onClose() { /* leave the designer */ },
});
```

Library helpers:

- `SignOpsDesigner.loadDocument(json)`
- `SignOpsDesigner.saveDocument(doc)`
- `SignOpsDesigner.renderSignature({ document, person, brand, variant })`
- `SignOpsDesigner.fieldCatalog()`

The ESM build is `dist/signops-designer.mjs`.

## Content security policy

Ship the files from your own origin. Use `script-src 'self'` and `font-src 'self'`. Do not load scripts or fonts from a CDN. Signature HTML uses inline styles, so `style-src` must allow those styles when you preview rendered signatures. Allow `img-src 'self' https:` if signatures load the sample logo or remote HTTPS images.

## Tests

```bash
npm test
npm run typecheck
```

## License

Apache License 2.0. See [LICENSE](LICENSE). Inter and JetBrains Mono fonts are under the SIL Open Font License 1.1. Social marks are rasterized from Simple Icons 13.21.0, which is CC0. The globe mark is original. Sample photography is from Pexels. Template logos are original SVGs. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and [CREDITS.md](CREDITS.md).

Design tokens for the console and designer live in [`tokens/signops.tokens.css`](tokens/signops.tokens.css) and [`tokens/signops.tokens.json`](tokens/signops.tokens.json). See [`docs/tokens.md`](docs/tokens.md). Designer shell notes: [`docs/designer-shell.md`](docs/designer-shell.md). Blocks / toolbar / undo: [`docs/designer-blocks.md`](docs/designer-blocks.md). Deliverability + dark-logo badge: [`docs/designer-deliverability.md`](docs/designer-deliverability.md). Gallery + version history: [`docs/designer-gallery-history.md`](docs/designer-gallery-history.md).

Copy rule: say **licensed users**, never **seats**.
