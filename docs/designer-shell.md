# Designer shell (UI v6 Screen 2)

Chrome for the embeddable signature designer. Matches the approved prototype shell:

- Top bar: back to Templates, inline name, Draft pill, Visual/HTML (HTML disabled until wired), undo/redo, Version history, Browse layouts, Checks, Send test (honestly disabled), Publish
- Preview bar: Preview as, New email/Reply, Outlook desktop/web/Mobile, Light/Dark, Show fields
- Canvas zoom: **125% default**, plus 100%, 150%, Fit (Fit may use a transform for overflow; fixed zooms use CSS classes only)
- Selection outline hugs `.sod-block-body` (2px accent ring), with a small type tag
- Inspector: block title, brand-kit swatches (SVG fills, no `style` attributes), spacing Compact/Normal/Relaxed, alignment

Deliverability panel polish, gallery starters, and version-history wiring continue in later PRs.

## CSP

Host pages must load `designer.css` (and fonts) from `self`. Designer chrome avoids injecting `<style>` and avoids style attributes for zoom and swatches. Signature HTML still uses inline styles for Outlook-safe email output inside sandboxed previews.
