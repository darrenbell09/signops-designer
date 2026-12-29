export const DESIGNER_CSS = `
.sod-root{font-family:"IBM Plex Sans",system-ui,sans-serif;color:#11181C;background:#F4F6F6;border:1px solid #D5DFE0;border-radius:6px;overflow:hidden}
.sod-top,.sod-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:10px 14px;background:#fff;border-bottom:1px solid #D5DFE0}
.sod-top h2{margin:0;font-size:16px;font-weight:600;letter-spacing:-0.01em}
.sod-actions,.sod-tabs,.sod-mobile-tabs{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
@media (min-width:901px){
  .sod-bar{flex-wrap:nowrap}
  .sod-bar .sod-tabs{flex-wrap:nowrap;gap:4px}
  .sod-bar .sod-tab{padding:0 7px;font-size:11px;height:26px;white-space:nowrap}
}
.sod-btn,.sod-tab,.sod-token,.sod-tool,.sod-layer,.sod-handle,.sod-mini button{font-family:"IBM Plex Sans",system-ui,sans-serif}
.sod-btn{height:32px;padding:0 12px;border-radius:4px;border:1px solid #D5DFE0;background:#fff;color:#11181C;font-size:12px;font-weight:600;cursor:pointer}
.sod-btn:hover:not(:disabled){border-color:#0F766E;background:#F0FDFA}
.sod-btn.primary{background:#0F766E;border-color:#115E59;color:#fff}
.sod-btn.primary:hover:not(:disabled){background:#115E59}
.sod-btn:disabled{opacity:.45;cursor:not-allowed}
.sod-tab{height:28px;padding:0 10px;border:1px solid #D5DFE0;border-radius:4px;background:#fff;color:#11181C;font-size:12px;font-weight:600;cursor:pointer}
.sod-tab:hover{border-color:#0F766E}
.sod-tab[aria-pressed="true"]{background:#F0FDFA;border-color:#0F766E}
.sod-badge{display:inline-block;padding:2px 7px;border-radius:4px;border:1px solid #D5DFE0;background:#EAEFEF;color:#11181C;font:600 11px "IBM Plex Sans",system-ui,sans-serif}
.sod-badge.warn{background:#FEF3C7;border-color:#F59E0B}
.sod-mobile-tabs{display:none;padding:8px 12px;background:#fff;border-bottom:1px solid #D5DFE0}
.sod-grid{display:grid;grid-template-columns:196px minmax(0,1fr) 248px;min-height:520px}
.sod-pane{background:#fff;padding:12px;overflow:auto}
.sod-pane.left{border-right:1px solid #D5DFE0}
.sod-pane.right{border-left:1px solid #D5DFE0}
.sod-label{font-size:11px;font-weight:600;letter-spacing:.06em;color:#4B5B60;margin:0 0 8px}
.sod-palette{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:14px}
.sod-tool{display:flex;flex-direction:column;align-items:flex-start;gap:6px;width:100%;min-height:64px;padding:8px;border:1px solid #D5DFE0;border-radius:4px;background:#F4F6F6;color:#11181C;font-size:11px;font-weight:600;cursor:grab;text-align:left}
.sod-tool:hover,.sod-tool:focus-visible{border-color:#0F766E;background:#F0FDFA}
.sod-tool svg{color:#0F766E}
.sod-layer{display:flex;align-items:center;gap:8px;width:100%;margin:0 0 4px;padding:7px 8px;border:1px solid #D5DFE0;border-radius:4px;background:#fff;color:#11181C;font-size:12px;font-weight:500;cursor:pointer;text-align:left}
.sod-layer:hover{border-color:#0F766E}
.sod-layer[aria-selected="true"]{border-color:#0F766E;background:#F0FDFA}
.sod-layer.nested{margin-left:12px;width:calc(100% - 12px)}
.sod-canvas{padding:16px;background:#F4F6F6}
.sod-mail{max-width:600px;background:#fff;border:1px solid #D5DFE0;border-radius:4px;padding:12px;margin-bottom:10px}
.sod-mail.mobile{max-width:340px}
.sod-mail.dark{background:#1C2426;border-color:#314044;color:#F3F6F6}
.sod-mail.dark .sod-note{color:#C5D0D2}
.sod-drop{min-height:96px;border:1px solid #D5DFE0;border-radius:4px;padding:10px;background:#fff}
.sod-mail.dark .sod-drop{background:#1C2426;border-color:#314044}
.sod-drop.over{border-color:#0F766E}
.sod-slot{height:12px;margin:0;border-radius:4px;position:relative}
.sod-slot.active{height:12px;background:#0F766E}
.sod-block{position:relative;display:grid;grid-template-columns:22px minmax(0,1fr);gap:6px;align-items:start;margin:0;padding:6px;border:1px solid transparent;border-radius:4px;cursor:pointer}
.sod-block:hover{border-color:#D5DFE0;background:#F7FBFA}
.sod-mail.dark .sod-block:hover{background:#243033;border-color:#3C4C50}
.sod-block.selected{border-color:#0F766E;background:#F0FDFA}
.sod-mail.dark .sod-block.selected{background:#1A3330;border-color:#5EEAD4}
.sod-handle{display:flex;align-items:center;justify-content:center;width:22px;height:28px;border:0;background:transparent;color:#4B5B60;cursor:grab;padding:0}
.sod-block-body{min-width:0;overflow:visible}
.sod-block .sod-mini{display:none;position:absolute;top:-11px;right:6px;z-index:5;gap:2px;padding:2px;background:#fff;border:1px solid #D5DFE0;border-radius:4px}
.sod-block.selected > .sod-mini{display:flex}
.sod-mini button{display:flex;align-items:center;justify-content:center;width:24px;height:24px;padding:0;border:0;border-radius:4px;background:transparent;color:#11181C;cursor:pointer}
.sod-mini button:hover{background:#F0FDFA;color:#0F766E}
.sod-columns{display:grid;grid-template-columns:minmax(128px,max-content) minmax(0,1fr);gap:8px}
.sod-col{min-width:0}
.sod-empty{padding:28px 12px;text-align:center;color:#4B5B60;font-size:13px}
.sod-field{display:flex;flex-direction:column;gap:4px;margin:0 0 10px;font-size:12px}
.sod-field input,.sod-field select,.sod-field textarea{border:1px solid #D5DFE0;border-radius:4px;padding:7px;font:12px "IBM Plex Sans",system-ui,sans-serif;color:#11181C;background:#fff}
.sod-tokens{display:flex;flex-wrap:wrap;gap:4px}
.sod-token{font:11px "IBM Plex Mono",ui-monospace,monospace;padding:3px 6px;border:1px solid #0F766E;border-radius:4px;background:#F0FDFA;color:#11181C;cursor:pointer}
.sod-token:hover{background:#CCFBF1}
.sod-warn{border:1px solid #D5DFE0;border-left:3px solid #F59E0B;border-radius:4px;padding:8px;margin:0 0 8px;font-size:12px;cursor:pointer}
.sod-gallery{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px;padding:16px}
.sod-card{background:#fff;border:1px solid #D5DFE0;border-radius:6px;padding:12px;display:flex;flex-direction:column;gap:8px}
.sod-card:hover{border-color:#0F766E}
.sod-card h3{margin:0;font-size:14px}
.sod-thumb{background:#F4F6F6;border:1px solid #D5DFE0;border-radius:4px;padding:10px;min-height:120px;overflow:hidden}
.sod-note{font-size:12px;color:#4B5B60;margin:0 0 8px;line-height:1.45}
.sod-history{display:grid;grid-template-columns:240px 1fr;min-height:320px}
.sod-root :focus-visible{outline:2px solid #0F766E;outline-offset:2px}
@media (max-width:900px){
  .sod-grid,.sod-history{grid-template-columns:1fr}
  .sod-mobile-tabs{display:flex}
  .sod-grid[data-pane="blocks"] .sod-canvas,.sod-grid[data-pane="blocks"] .sod-pane.right,
  .sod-grid[data-pane="canvas"] .sod-pane.left,.sod-grid[data-pane="canvas"] .sod-pane.right,
  .sod-grid[data-pane="style"] .sod-pane.left,.sod-grid[data-pane="style"] .sod-canvas{display:none}
  .sod-palette{grid-template-columns:1fr 1fr}
}
`;
