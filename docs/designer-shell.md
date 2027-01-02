# Designer shell (UI v6 Screen 2)

Chrome for the embeddable signature designer. Matches the approved prototype shell (screen 01):

- Top bar: ← Templates (`onClose`), click-to-edit name, Draft or Published pill, Visual/HTML (HTML disabled until wired), undo/redo, Version history, Send test (disabled with tooltip), Publish. First Publish asks for a name when the title is still a placeholder. Hosts may pass `published: true` and optional `onClassic`. **Back to Classic form** lives in the SignOps host More menu, not in this library. No Layouts/Checks/Save/Close in the top bar.
- Preview bar: Preview as picker (chevron), New email/Reply; separate Outlook desktop/web/Mobile and Light/Dark; Show fields. No Gmail tab.
- Canvas zoom: floating corner control — **Fit default** on first visit, plus 100%, 125%, and 150%. Fit scales the signature to fill the available canvas. Default signature width is 560px, with 500 and 600 also offered. Zoom is stored in `sessionStorage` (`sod-zoom`). Scaled overflow scrolls inside `.sod-canvas-scroll` so the zoom control stays fully visible in the canvas corner; side panes stay clickable and can collapse. Focus mode hides the side panels and preview bar. The demo designer route also hides the console sidebar. Hosts should give the mount node a definite height (the demo fills the viewport on the designer route) so `.sod-root { height: 100% }` can keep that corner on screen.
- Selection outline hugs `.sod-block-body` (2px accent ring), with a small type tag
- Inspector logo/photo: width presets 48/72/120, shape Square/Rounded/Circle, styled Upload image button (native file input is visually hidden)

Deliverability panel polish, gallery starters, and version-history wiring continue in later PRs.

## CSP

Host pages must load `designer.css` (and fonts) from `self`. Designer chrome avoids injecting `<style>` and avoids style attributes for zoom and swatches. Signature HTML still uses inline styles for Outlook-safe email output inside sandboxed previews.
