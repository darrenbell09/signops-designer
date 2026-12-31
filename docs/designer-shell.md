# Designer shell (UI v6 Screen 2)

Chrome for the embeddable signature designer. Matches the approved prototype shell (screen 01):

- Top bar: ← Templates, inline name, Draft pill, Visual/HTML (HTML disabled until wired), undo/redo, Version history, Send test (disabled with tooltip), Publish. No Layouts/Checks/Save/Close in the top bar.
- Preview bar: Preview as picker (chevron), New email/Reply; separate Outlook desktop/web/Mobile and Light/Dark; Show fields. No Gmail tab.
- Canvas zoom: floating corner control — **125% default**, plus 100%, 150%, Fit (CSS classes only; Fit may use transform for overflow).
- Selection outline hugs `.sod-block-body` (2px accent ring), with a small type tag
- Inspector logo/photo: width presets 48/72/120, shape Square/Rounded/Circle, styled Upload image button (native file input is visually hidden)

Deliverability panel polish, gallery starters, and version-history wiring continue in later PRs.

## CSP

Host pages must load `designer.css` (and fonts) from `self`. Designer chrome avoids injecting `<style>` and avoids style attributes for zoom and swatches. Signature HTML still uses inline styles for Outlook-safe email output inside sandboxed previews.
