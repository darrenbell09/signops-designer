# SignOps Designer

Open-source, Outlook-safe email signature designer and a clickable SignOps console prototype.

This repository holds the editor library and a static demo. It is not wired into the SignOps app yet.

## What you get

- A TypeScript signature document model with schema version 1
- A renderer that emits table-based HTML and a plain-text alternative
- An allowlist HTML sanitizer on the render path
- An embeddable designer: template gallery with live previews, a visual block palette, drag-and-drop with drop indicators, field tokens, brand kit styles, undo/redo, version history, reply versus new-message layouts, and client preview simulations including a remapped dark-mode preview
- A static admin console prototype with fake Northline Instruments data

## Run the prototype

```bash
npm install
npm run build
npm run demo
```

`npm run build` writes the hostable site to `dist/`. Serve that directory with any static file server. The entry file is `dist/index.html`.

`npm run demo` builds, then serves `dist/` at [http://127.0.0.1:4173](http://127.0.0.1:4173).

The prototype is a static site. You can also copy `dist/` to any host that serves files. No backend is required. Asset paths are relative, so the same `dist/` folder works at a domain root or in a subdirectory.

On a phone-width screen the console stacks the signature cards, and the designer switches between Blocks, Canvas, and Style.

## Embed the designer

After `npm run build`, a host page can load `dist/designer.js` and call:

```js
const designer = SignOpsDesigner.mountDesigner(document.getElementById("editor"), {
  document: savedJson,
  onSave(json) { /* persist json */ },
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

Apache License 2.0. See [LICENSE](LICENSE). IBM Plex fonts are under the SIL Open Font License 1.1. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Copy rule: say **licensed users**, never **seats**.
