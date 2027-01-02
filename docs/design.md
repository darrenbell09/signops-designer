# Design

SignOps Designer is an embeddable signature editor and a static admin-console prototype. It replaces the previous visual builder with an original document model, renderer, and sanitizer. Nothing in this repository is wired into the SignOps app yet.

## Goals

- Give IT teams a clear console for signatures, campaigns, disclaimers, apply checks, and meeting themes.
- Keep SignOps visual design: Logo A green accent, Inter + JetBrains Mono, soft radii and pills allowed.
- Ship a framework-light editor that a host page can mount from self-hosted files.
- Treat every HTML string as untrusted. Render Outlook-safe tables from the JSON model, then sanitize.
- Keep the prototype clickable on a phone-sized static host.

## Non-goals

- No SignOps server, directory sync, or mail send.
- No competitor assets, names, or template artwork.
- No React runtime. The editor is TypeScript compiled to one script.

## Template inspiration

Starter layouts were designed after a pattern sweep of public signature galleries and editors. The sweep looked at layout, type, colour, banners, icons, and editor chrome. No competitor design, logo, or asset was copied.

Sources:

- [Exclaimer templates](https://www.exclaimer.com/email-signature-templates/) and [drag-and-drop designer](https://exclaimer.com/product/drag-and-drop-designer/)
- [CodeTwo template library](https://www.codetwo.com/userguide/email-signatures-for-office-365/templates.htm) and [library notes](https://www.codetwo.com/blog/template-library-revamped/)
- [WiseStamp templates](https://www.wisestamp.com/email-signature-templates/) and [template browser](https://www.wisestamp.com/templates/)
- [Newoldstamp templates](https://newoldstamp.com/email-signature-templates/) and [generator](https://newoldstamp.com/email-signature-generator/)
- [Letsignit professional signatures](https://letsignit.com/blog/professional-email-signature) and [banner library](https://letsignit.com/campagnes-signatures-mail/repertoire-bannieres)
- [Rocketseed gallery](https://www.rocketseed.com/signature-gallery/)
- [Terminus / Sigstr examples](https://terminus.com/best-email-signatures/)
- [MySignature templates](https://mysignature.io/email-signature-templates)
- [Signature Hound](https://signaturehound.com/) and [professional generator](https://signaturehound.com/professional-signature-generator/)
- [HubSpot signature generator](https://www.hubspot.com/email-signature-generator)
- [Dribbble search: email signature](https://dribbble.com/search/email-signature)
- [Behance search: email signature](https://www.behance.net/search/projects?search=email%20signature)

What the stronger examples share: a two-column identity split with a thin rule; a bold name and a quieter title; one accent colour; circular or softly cropped photos; one icon family; a campaign strip of about 60–100px with a single action; and a gallery that filters by feature or industry. Editors that feel current keep a live preview beside a block or step panel, and they show templates as full signatures rather than tiny diagrams.

SignOps uses those patterns in original form: fictional companies and original marks, a 560px email window, hairline accent columns, circular headshots, contact glyphs without repeated letter labels, industry layouts for legal, clinic, realty, and field teams, gallery filters for Photo, Brand, Campaign, Industry, and Compact, Fit zoom, and collapsible block and style panels.

## Document model

Schema version `2`. A signature document holds:

- `id`, `name`, `brandKitId`
- `newMessage` and `reply` as rows of one to four columns
- `updatedAt`

Each row stores column widths, gap, vertical alignment, padding, background, border, and visibility. Each column stores its blocks, width, padding, background, border, and vertical alignment. Nesting stops at one level: a column holds leaf blocks only.

Blocks are a discriminated union: `logo`, `photo`, `text`, `contact`, `social`, `banner`, `legal`, `divider`, `spacer`. Unknown types fail parse. Schema version `1` documents still load. A legacy `columns` block becomes a 40/60 row, and nested legacy columns flatten into that row.

Every block carries style, padding, margin, and visibility. Text style includes font, size, weight, color, line height, letter spacing, alignment, and an optional link. Image blocks can take a brand-kit source, a person photo, or a custom upload. Contact, social, banner, divider, and spacer blocks expose their own fields.

Field tokens use `{{display_name}}` form. The catalog is exported for hosts. Unknown tokens stay visible in the editor and render empty after merge, with a warning.

Parse is the only entry for external JSON. Internal operations assume a valid document.

## Render path

1. Parse JSON.
2. Resolve tokens against a person and brand kit.
3. Emit nested presentation tables with fixed pixel widths, `valign`, and inline styles.
4. Sanitize with an allowlist of tags, attributes, and URL schemes.
5. Emit a plain-text alternative from the same resolved tree.

The outer signature table defaults to 560px wide and can be set from 320 to 640. Column widths are converted to pixels after row gap is subtracted. Outlook desktop receives tables only: no flex or grid in the sent HTML.

Images must be `https:`, a same-origin relative path such as `./assets/logo.svg`, a short `data:image` upload, or empty. `javascript:`, parent paths, and event attributes never survive sanitize.

Hide-on-reply is applied when the reply variant is rendered. Hide-on-mobile is applied in the mobile preview. Sent Outlook HTML stays on the desktop render path.

## Editor

`mountDesigner(root, options)` returns `{ load, save, renderHtml, destroy }`.

- The canvas is a row and column grid that feels freeform. Palette tiles and existing blocks can be dropped anywhere on a block: the left or right edge creates a column, the top or bottom stacks, and the gap between rows inserts a new row. Snap guides show that intent while dragging.
- Side panels collapse so the canvas can use the laptop width. Zoom offers Fit, 100%, 125%, and 150%. Fit scales the signature to fill the available canvas. Signature width is configurable at 500, 560, or 600px. Focus mode hides the side panels and preview toolbar. Mail chrome stays tucked away until requested.
- Shift-click or Ctrl/⌘-click multi-selects blocks. Delete, Backspace, and Ctrl/⌘D apply to the selection.
- Column dividers resize by drag or arrow keys. Width presets are `1`, `1:1`, `1:2`, `2:1`, `1:1:1`, and `1:1:1:1`.
- Rows can be reordered by drag, duplicated, and deleted. Alt+arrow keys move a selected block or row. Column left and right buttons are the keyboard stand-in for a beside drop.
- Drop zones and insertion lines appear while a drag is in progress.
- Layout presets include photo left, logo top, two-column contact, banner bottom, and logo rail.
- Click a text or legal block to edit it on the canvas. Token chips insert `{{field}}` values.
- The inspector shows controls for the selected block, column, or row, including padding, margin, and visibility.
- Dark-mode preview remaps the signature table, text, and logo plate. Sent HTML stays on the light render path.
- Undo/redo is a snapshot stack for the session.
- Version history stores named snapshots in memory for the prototype. Hosts persist JSON.
- Preview modes: Outlook desktop, Outlook web, Gmail, mobile, dark mode. Each is labelled as a simulation.
- Phone layout uses Blocks, Canvas, and Style panes.
- Reply versus new message switches the active tree.
- Deliverability checks run on the rendered HTML and logo pixels when available.

## Sanitizer and CSP

The demo and library ship as static files. Pages use `script-src 'self'` and `font-src 'self'`. No inline scripts, no CDNs. Inter and JetBrains Mono files are self-hosted under the SIL Open Font License.

## Prototype

`demo/` is a static SignOps console with fake Bright Harbor Co data. Hash routes cover Home, Signatures, the designer, Rules, Disclaimers, Campaigns, Apply Tester, Analytics, and Meeting Themes. The console uses the v6 Logo A green token set, hairline borders, soft radii and pills, empty and error states, and a skeleton loading shell. A command menu opens with ⌘K or Ctrl+K and can jump to a signature even while the designer is already open. Arrow keys move the active command, Escape restores focus to the control that opened the menu, and inspector sliders keep keyboard focus while the value steps. The designer canvas sits in an email window. Inspector sliders show tabular values. Motion respects `prefers-reduced-motion`.

`npm run build` writes the hostable site to `dist/`. Open `dist/index.html` through any static server.

## Security notes

- User HTML, image URLs, and imported JSON are untrusted.
- The sanitizer is on the render path, not only in the editor.
- The prototype keeps demo edits in memory for the session.
- Test-send is a local preview. It does not send mail.
