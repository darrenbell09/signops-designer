export const DESIGNER_CSS = `
.sod-root{font-family:"IBM Plex Sans",system-ui,sans-serif;color:#11181C;background:#F4F6F6;border:1px solid #D5DFE0;border-radius:6px;overflow:hidden}
.sod-top,.sod-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:8px 12px;background:#fff;border-bottom:1px solid #D5DFE0}
.sod-top h2{margin:0;font-size:15px}
.sod-actions,.sod-tabs{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.sod-btn{height:32px;padding:0 11px;border-radius:4px;border:1px solid #D5DFE0;background:#fff;color:#11181C;font:600 12px "IBM Plex Sans",system-ui,sans-serif;cursor:pointer}
.sod-btn.primary{background:#0F766E;border-color:#115E59;color:#fff}
.sod-btn:disabled{opacity:.5;cursor:not-allowed}
.sod-tab{height:28px;padding:0 10px;border:1px solid #D5DFE0;border-radius:4px;background:#fff;color:#11181C;font:600 12px "IBM Plex Sans",system-ui,sans-serif;cursor:pointer}
.sod-tab[aria-pressed="true"]{background:#F0FDFA;border-color:#0F766E}
.sod-badge{display:inline-block;padding:2px 7px;border-radius:4px;border:1px solid #D5DFE0;background:#EAEFEF;color:#11181C;font:600 11px "IBM Plex Sans",system-ui,sans-serif}
.sod-badge.warn{background:#FEF3C7;border-color:#F59E0B}
.sod-grid{display:grid;grid-template-columns:180px 1fr 240px;min-height:420px}
.sod-pane{background:#fff;padding:10px;overflow:auto}
.sod-pane.left{border-right:1px solid #D5DFE0}
.sod-pane.right{border-left:1px solid #D5DFE0}
.sod-label{font-size:10px;font-weight:600;letter-spacing:.06em;color:#4B5B60;margin:0 0 6px}
.sod-tool,.sod-layer{display:flex;justify-content:space-between;width:100%;margin:0 0 4px;padding:6px 7px;border:1px solid #D5DFE0;border-radius:4px;background:#F4F6F6;color:#11181C;font:500 12px "IBM Plex Sans",system-ui,sans-serif;cursor:grab;text-align:left}
.sod-layer[aria-selected="true"]{border-color:#0F766E;background:#F0FDFA}
.sod-canvas{padding:14px;background:#F4F6F6}
.sod-mail{max-width:560px;background:#fff;border:1px solid #D5DFE0;border-radius:4px;padding:10px;margin-bottom:8px}
.sod-mail.mobile{max-width:320px}
.sod-mail.dark{background:#1F1F1F;border-color:#3A3A3A;color:#E8E8E8}
.sod-drop{min-height:80px;border:1px dashed #D5DFE0;border-radius:4px;padding:8px;background:#fff}
.sod-drop.over{border-color:#0F766E;background:#F0FDFA}
.sod-block{position:relative;margin:0 0 6px;padding:6px;border:1px solid transparent;border-radius:4px;cursor:pointer}
.sod-block.selected{border-color:#0F766E;background:#F0FDFA}
.sod-block .sod-mini{display:none;position:absolute;top:-10px;right:4px;gap:2px;background:#fff;border:1px solid #D5DFE0;border-radius:3px;padding:1px 4px}
.sod-block.selected .sod-mini{display:flex}
.sod-mini button{border:0;background:transparent;font:600 11px "IBM Plex Sans",system-ui,sans-serif;cursor:pointer;color:#11181C}
.sod-field{display:flex;flex-direction:column;gap:3px;margin:0 0 8px;font-size:12px}
.sod-field input,.sod-field select,.sod-field textarea{border:1px solid #D5DFE0;border-radius:4px;padding:6px;font:12px "IBM Plex Sans",system-ui,sans-serif;color:#11181C}
.sod-tokens{display:flex;flex-wrap:wrap;gap:4px}
.sod-token{font:11px "IBM Plex Mono",ui-monospace,monospace;padding:2px 5px;border:1px solid #0F766E;border-radius:4px;background:#F0FDFA;color:#11181C;cursor:pointer}
.sod-warn{border:1px solid #D5DFE0;border-left:3px solid #F59E0B;border-radius:4px;padding:6px 8px;margin:0 0 6px;font-size:12px}
.sod-gallery{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:10px;padding:14px}
.sod-card{background:#fff;border:1px solid #D5DFE0;border-radius:6px;padding:10px}
.sod-card h3{margin:0 0 4px;font-size:13px}
.sod-note{font-size:11px;color:#4B5B60;margin:0 0 8px}
.sod-history{display:grid;grid-template-columns:220px 1fr;min-height:280px}
@media (max-width:900px){.sod-grid,.sod-history{grid-template-columns:1fr}}
`;
