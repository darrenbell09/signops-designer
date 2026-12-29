# Design

SignOps Designer is an embeddable signature editor and a static admin-console prototype. It replaces the previous visual builder with an original document model, renderer, and sanitizer. Nothing in this repository is wired into the SignOps app yet.

## Goals

- Match the reference console's jobs and flows. Keep SignOps visual design.
- Ship a framework-light editor that a host page can mount from self-hosted files.
- Treat every HTML string as untrusted. Render Outlook-safe tables from the JSON model, then sanitize.
- Keep the prototype clickable on a phone-sized static host.

## Non-goals

- No SignOps server, directory sync, or mail send.
- No competitor assets, names, or template artwork.
- No React runtime. The editor is TypeScript compiled to one script.

## Document model

Schema version `1`. A signature document holds:

- `id`, `name`, `brandKitId`
- `newMessage` and `reply` block trees
- `updatedAt`

Blocks are a discriminated union: `logo`, `photo`, `text`, `contact`, `social`, `banner`, `legal`, `divider`, `spacer`, `columns`. Columns hold child blocks. Unknown types fail parse.

Field tokens use `{{display_name}}` form. The catalog is exported for hosts. Unknown tokens stay visible in the editor and render empty after merge, with a warning.

Parse is the only entry for external JSON. Internal operations assume a valid document.

## Render path

1. Parse JSON.
2. Resolve tokens against a person and brand kit.
3. Emit table-based HTML with inline styles and email-safe font stacks.
4. Sanitize with an allowlist of tags, attributes, and URL schemes.
5. Emit a plain-text alternative from the same resolved tree.

Images must be `https:`, a same-origin relative path such as `./assets/logo.svg`, or empty. `javascript:`, `data:`, parent paths, and event attributes never survive sanitize.

## Editor

`mountDesigner(root, options)` returns `{ load, save, renderHtml, destroy }`.

- Toolbox tiles show an original icon and label. Drag or click adds a block.
- Canvas rows show the rendered block, a reorder handle, and drop slots between blocks. Blocks nested in Columns are selectable on the canvas and in the layer list.
- Canvas selection drives the inspector. The selected block shows a compact icon toolbar for move, duplicate, and delete.
- Logo blocks render the brand kit image when a safe URL is set, with a width control. Divider blocks draw a visible rule.
- Dark-mode preview remaps the signature table, text, and logo plate. Sent HTML stays on the light render path.
- Inline edit on text and legal blocks. The inspector token chips insert `{{field}}` values.
- Undo/redo is a snapshot stack for the session.
- Version history stores named snapshots in memory for the prototype. Hosts persist JSON.
- Preview modes: Outlook desktop, Outlook web, Gmail, mobile, dark mode. Each is labelled as a simulation.
- Phone layout uses Blocks, Canvas, and Style panes.
- Reply versus new message switches the active tree.
- Deliverability checks run on the rendered HTML and logo pixels when available.

## Sanitizer and CSP

The demo and library ship as static files. Pages use `script-src 'self'` and `font-src 'self'`. No inline scripts, no CDNs. IBM Plex files are self-hosted under the SIL Open Font License.

## Prototype

`demo/` is a static SignOps console with fake Northline Instruments data. Hash routes cover Home, Signatures, the designer, Rules, Disclaimers, Campaigns, Tester, Analytics, and Meeting Branding. The console uses a restrained graphite surface with one deep-teal accent, elevation tokens, 1px inner highlights, squared badges, empty and error states, and a skeleton loading shell. A command menu opens with ⌘K or Ctrl+K and can jump to a signature even while the designer is already open. Arrow keys move the active command, Escape restores focus to the control that opened the menu, and inspector sliders keep keyboard focus while the value steps. The designer canvas sits in an email window on a dotted stage. Inspector sliders show tabular values. Motion respects `prefers-reduced-motion`.

`npm run build` writes the hostable site to `dist/`. Open `dist/index.html` through any static server.

## Security notes

- User HTML, image URLs, and imported JSON are untrusted.
- The sanitizer is on the render path, not only in the editor.
- The prototype keeps demo edits in memory for the session.
- Test-send is a local preview. It does not send mail.
