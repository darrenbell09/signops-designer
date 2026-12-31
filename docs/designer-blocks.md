# Designer blocks, toolbar, and undo (UI v6 D3)

Builds on the shell:

- Blocks / Fields palette with drag-drop onto the canvas
- Mid-drag: thin accent insertion line at the nearest gap (no dashed drop boxes); side rails only on hover
- Floating toolbar on the selected block (move, column left/right, duplicate, delete)
- Canvas shows signature content only — no field-chip list inside blocks; Insert field lives in the inspector (Employee / Social / Brand kit, friendly labels, collapsible)
- Row margin labels appear on hover only
- `user-select: none` on chrome; selection clears after a drag
- Floating corner zoom (from shell); Draft or Published pill; Send test disabled with tooltip; Preview as picker with chevron
- Inspector text colour: brand kit swatches plus a validated `#RRGGBB` field
- Canvas rows honour `row.background`; selected blocks stay transparent on a filled row
- Tight row spacing so a full signature fits at 125% within 1080px

Deliverability badge and gallery/history wiring stay in later PRs.
