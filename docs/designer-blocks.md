# Designer blocks, toolbar, and undo (UI v6 D3)

Builds on the shell:

- Blocks / Fields palette with drag-drop onto the canvas
- Mid-drag: thin accent insertion line at the nearest gap (no dashed drop boxes); side rails only on hover
- Floating toolbar on the selected block (move, column left/right, duplicate, delete)
- Canvas shows signature content only — no field-chip list inside blocks; Name & title / Legal use a `+ Insert field` button/menu in the inspector (Employee / Social / Brand kit, friendly labels)
- Row labels are small horizontal chips (like the block-name chip) on the right of the row and appear on hover only; they hide while a block in that row is selected so they do not cover the block toolbar
- `user-select: none` on chrome; selection clears after a drag
- Floating corner zoom (from shell); Draft or Published pill; Send test disabled with tooltip; Preview as picker with chevron
- Inspector text colour: brand kit swatches plus a validated `#RRGGBB` field
- Canvas rows honour `row.background`; selected blocks stay transparent on a filled row
- Tight proto row spacing: 2px insert gaps, no extra row or block chrome padding, with top padding above the first row so selected chips and the floating toolbar clear the message header; a full signature still fits at 125% within 1080px

Deliverability badge and gallery/history wiring stay in later PRs.
