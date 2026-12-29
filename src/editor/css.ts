export const DESIGNER_CSS = `
.sod-root{--sod-elev-1:0 1px 1px rgba(17,24,28,.04),0 1px 2px rgba(17,24,28,.06);--sod-elev-2:0 1px 2px rgba(17,24,28,.05),0 6px 16px rgba(17,24,28,.08);--sod-elev-3:0 2px 4px rgba(17,24,28,.06),0 14px 32px rgba(17,24,28,.12);--sod-ease:160ms cubic-bezier(.2,.8,.2,1);--sod-spring:220ms cubic-bezier(.16,1,.3,1);font-family:"IBM Plex Sans",system-ui,sans-serif;font-variant-numeric:tabular-nums;color:#11181C;background:#F4F5F6;border:0;border-radius:12px;overflow:hidden;box-shadow:inset 0 1px 0 #fff,var(--sod-elev-2);width:100%;max-width:100%;min-width:0}
.sod-top,.sod-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:12px 16px;background:#fff}
.sod-top{box-shadow:0 1px 0 rgba(17,24,28,.06)}
.sod-top h2{margin:0;font-size:18px;font-weight:600;letter-spacing:-0.03em}
.sod-actions,.sod-tabs,.sod-mobile-tabs{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
@media (min-width:901px){
  .sod-bar{flex-wrap:nowrap}
  .sod-bar .sod-tabs{flex-wrap:nowrap;gap:4px}
  .sod-bar .sod-tab{padding:0 8px;font-size:11px;height:28px;white-space:nowrap}
}
.sod-btn,.sod-tab,.sod-token,.sod-tool,.sod-layer,.sod-handle,.sod-mini button,.sod-icon-btn,.sod-seg button,.sod-swatch{font-family:"IBM Plex Sans",system-ui,sans-serif}
.sod-btn{height:34px;padding:0 12px;border-radius:6px;border:0;background:#fff;color:#11181C;font-size:12px;font-weight:600;cursor:pointer;box-shadow:inset 0 1px 0 #fff,var(--sod-elev-1);transition:background var(--sod-ease),box-shadow var(--sod-ease),transform var(--sod-spring)}
.sod-btn:hover:not(:disabled){background:#F6F7F8;box-shadow:inset 0 1px 0 #fff,var(--sod-elev-2);transform:translateY(-1px)}
.sod-btn.primary{background:#0F766E;color:#fff;box-shadow:0 1px 1px rgba(15,118,110,.2),0 6px 14px rgba(15,118,110,.22)}
.sod-btn.primary:hover:not(:disabled){background:#115E59}
.sod-btn:disabled,.sod-icon-btn:disabled{opacity:.4;cursor:not-allowed;box-shadow:none}
.sod-icon-btn{display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;padding:0;border:0;border-radius:6px;background:#F6F7F8;color:#11181C;cursor:pointer;transition:background var(--sod-ease),color var(--sod-ease),box-shadow var(--sod-ease)}
.sod-icon-btn:hover:not(:disabled){background:#fff;color:#11181C;box-shadow:inset 0 1px 0 #fff,var(--sod-elev-1)}
.sod-tab{height:30px;padding:0 10px;border:0;border-radius:6px;background:transparent;color:#3E4E53;font-size:12px;font-weight:600;cursor:pointer;position:relative;z-index:1;transition:color var(--sod-ease)}
.sod-tab:hover{color:#11181C}
.sod-tab[aria-pressed="true"]{background:transparent;color:#11181C;box-shadow:none}
.sod-tab-track{position:relative;display:inline-flex;gap:2px;padding:2px;background:rgba(17,24,28,.08);border-radius:8px}
.sod-tab-ink{position:absolute;top:2px;bottom:2px;left:0;border-radius:6px;background:#fff;box-shadow:inset 0 1px 0 #fff,var(--sod-elev-1);transition:transform var(--sod-spring),width var(--sod-spring);pointer-events:none;z-index:0}
.sod-badge{display:inline-block;padding:2px 7px;border-radius:4px;border:0;background:#E4ECEC;color:#11181C;font:600 11px "IBM Plex Sans",system-ui,sans-serif}
.sod-badge.warn{background:#FEF3C7}
.sod-mobile-tabs{display:none;padding:8px 12px;background:#F6F7F8}
.sod-grid{display:grid;grid-template-columns:220px minmax(0,1fr) 280px;min-height:560px;min-width:0}
.sod-pane{background:#fff;padding:16px;overflow:auto}
.sod-pane.left{background:#F6F7F8}
.sod-pane.right{background:#fff}
.sod-label{font-size:11px;font-weight:600;letter-spacing:.08em;color:#3E4E53;margin:0 0 8px}
.sod-palette{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:16px}
.sod-tool{position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:8px;width:100%;min-height:76px;padding:10px;border:0;border-radius:8px;background:#fff;color:#11181C;font-size:11px;font-weight:600;cursor:grab;text-align:left;box-shadow:inset 0 1px 0 #fff,var(--sod-elev-1);transition:transform var(--sod-spring),box-shadow var(--sod-ease),background var(--sod-ease)}
.sod-tool:hover,.sod-tool:focus-visible{transform:translateY(-2px);box-shadow:inset 0 1px 0 #fff,var(--sod-elev-2);background:#fff}
.sod-tool svg{color:#3E4E53}
.sod-tool:hover svg,.sod-tool:focus-visible svg{color:#0F766E}
.sod-tool .sod-drag{position:absolute;top:8px;right:8px;color:#7A8B90}
.sod-layer{display:flex;align-items:center;gap:8px;width:100%;margin:0 0 4px;padding:8px;border:0;border-radius:6px;background:transparent;color:#11181C;font-size:12px;font-weight:500;cursor:pointer;text-align:left;transition:background var(--sod-ease),box-shadow var(--sod-ease)}
.sod-layer:hover{background:#fff;box-shadow:var(--sod-elev-1)}
.sod-layer[aria-selected="true"]{background:#fff;box-shadow:inset 0 1px 0 #fff,var(--sod-elev-1);color:#11181C}
.sod-layer.nested{margin-left:12px;width:calc(100% - 12px)}
.sod-canvas{padding:16px;background-color:#ECEEF0;background-image:radial-gradient(#C9CDD1 1px,transparent 1px);background-size:16px 16px}
.sod-canvas.dark-stage{background-color:#1A2326;background-image:radial-gradient(#314044 1px,transparent 1px)}
.sod-stage{display:flex;justify-content:center}
.sod-mail{width:100%;max-width:620px;background:#fff;border:0;border-radius:10px;padding:0;margin-bottom:12px;box-shadow:inset 0 1px 0 #fff,var(--sod-elev-3);overflow:hidden}
.sod-mail.mobile{max-width:360px}
.sod-mail.dark{background:#1C2426;color:#F3F6F6}
.sod-mail-bar{display:flex;align-items:center;gap:8px;padding:10px 12px;background:#F6F7F8;box-shadow:inset 0 -1px 0 rgba(17,24,28,.06)}
.sod-mail.dark .sod-mail-bar{background:#243033}
.sod-mail-dot{width:8px;height:8px;border-radius:2px;background:#C5D0D2}
.sod-mail.dark .sod-mail-dot{background:#5B6C70}
.sod-mail-title{margin-left:4px;font-size:12px;font-weight:600;color:#3E4E53}
.sod-mail.dark .sod-mail-title,.sod-mail.dark .sod-note{color:#C5D0D2}
.sod-mail-body{padding:12px;overflow:hidden}
.sod-drop{min-height:96px;border:0;border-radius:8px;padding:10px;background:#fff;box-shadow:inset 0 0 0 1px rgba(17,24,28,.06)}
.sod-mail.dark .sod-drop{background:#1C2426;box-shadow:inset 0 0 0 1px #314044}
.sod-drop.over{box-shadow:inset 0 0 0 2px #0F766E}
.sod-slot{height:12px;margin:0;border-radius:4px;position:relative;transition:background var(--sod-ease),height var(--sod-ease)}
.sod-slot.active{height:12px;background:#0F766E}
.sod-block{position:relative;display:grid;grid-template-columns:22px minmax(0,1fr);gap:6px;align-items:start;margin:0;padding:6px;border:1px solid transparent;border-radius:6px;cursor:pointer;transition:background var(--sod-ease),box-shadow var(--sod-ease),border-color var(--sod-ease)}
.sod-block:hover{background:#F6F7F8;box-shadow:var(--sod-elev-1)}
.sod-mail.dark .sod-block:hover{background:#243033}
.sod-block.selected{border-color:#0F766E;background:#fff;box-shadow:inset 0 1px 0 #fff,var(--sod-elev-1)}
.sod-mail.dark .sod-block.selected{background:#243033;border-color:#5EEAD4}
.sod-handle{display:flex;align-items:center;justify-content:center;width:22px;height:28px;border:0;background:transparent;color:#4B5B60;cursor:grab;padding:0}
.sod-mail.dark .sod-handle{color:#C5D0D2}
.sod-block-body{min-width:0;overflow:visible}
.sod-block .sod-mini{display:none;position:absolute;top:-12px;right:6px;z-index:5;gap:2px;padding:3px;background:#fff;border:0;border-radius:6px;box-shadow:inset 0 1px 0 #fff,var(--sod-elev-2)}
.sod-block.selected > .sod-mini{display:flex;animation:sod-pop 180ms var(--sod-spring) both}
@keyframes sod-pop{from{opacity:0;transform:translateY(6px) scale(.86)}to{opacity:1;transform:none}}
.sod-mini button{display:flex;align-items:center;justify-content:center;width:24px;height:24px;padding:0;border:0;border-radius:4px;background:transparent;color:#11181C;cursor:pointer}
.sod-mini button:hover{background:#F6F7F8;color:#11181C}
.sod-columns{display:grid;grid-template-columns:minmax(0,max-content) minmax(0,1fr);gap:8px}
.sod-col{min-width:0}
.sod-empty{padding:28px 12px;text-align:center;color:#3E4E53;font-size:13px}
.sod-section{margin:0 0 16px;padding:0 0 4px}
.sod-field{display:flex;flex-direction:column;gap:6px;margin:0 0 12px;font-size:12px;color:#3E4E53}
.sod-field input[type="text"],.sod-field input[type="number"],.sod-field select,.sod-field textarea,.sod-select{border:0;border-radius:6px;padding:8px;font:12px "IBM Plex Sans",system-ui,sans-serif;color:#11181C;background:#F6F7F8;box-shadow:inset 0 0 0 1px #D5D8DC}
.sod-field select,.sod-select{appearance:none;background-image:linear-gradient(45deg,transparent 50%,#3E4E53 50%),linear-gradient(135deg,#3E4E53 50%,transparent 50%);background-position:calc(100% - 14px) 50%,calc(100% - 9px) 50%;background-size:5px 5px,5px 5px;background-repeat:no-repeat;padding-right:28px}
.sod-slider{display:grid;grid-template-columns:1fr auto;gap:8px;align-items:center}
.sod-slider input[type="range"]{appearance:none;width:100%;height:24px;background:transparent}
.sod-slider input[type="range"]::-webkit-slider-runnable-track{height:4px;border-radius:2px;background:#E4E6E8}
.sod-slider input[type="range"]::-moz-range-track{height:4px;border-radius:2px;background:#E4E6E8}
.sod-slider input[type="range"]::-webkit-slider-thumb{appearance:none;width:14px;height:14px;margin-top:-5px;border-radius:4px;background:#fff;border:1px solid #0F766E;box-shadow:inset 0 1px 0 #fff,var(--sod-elev-1);cursor:pointer}
.sod-slider input[type="range"]::-moz-range-thumb{width:14px;height:14px;border-radius:4px;background:#fff;border:1px solid #0F766E;box-shadow:var(--sod-elev-1);cursor:pointer}
.sod-slider output{min-width:36px;text-align:right;font:600 12px "IBM Plex Mono",ui-monospace,monospace;color:#11181C;font-variant-numeric:tabular-nums}
.sod-swatches,.sod-seg{display:flex;gap:6px;flex-wrap:wrap}
.sod-swatch{width:24px;height:24px;border-radius:4px;border:2px solid transparent;cursor:pointer;box-shadow:inset 0 0 0 1px rgba(17,24,28,.12)}
.sod-swatch[aria-pressed="true"]{border-color:#0F766E}
.sod-seg{background:#ECEEF0;border-radius:6px;padding:2px;gap:2px}
.sod-seg button{flex:1;height:28px;border:0;border-radius:4px;background:transparent;color:#3E4E53;font-size:11px;font-weight:600;cursor:pointer}
.sod-seg button[aria-pressed="true"]{background:#fff;color:#11181C;box-shadow:var(--sod-elev-1)}
.sod-tokens{display:flex;flex-wrap:wrap;gap:4px}
.sod-token{font:11px "IBM Plex Mono",ui-monospace,monospace;padding:3px 6px;border:0;border-radius:4px;background:#F6F7F8;color:#11181C;cursor:pointer}
.sod-token:hover{background:#ECEEF0}
.sod-warn{border:0;border-left:3px solid #F59E0B;border-radius:6px;padding:8px;margin:0 0 8px;font-size:12px;cursor:pointer;background:#FFFBEB}
.sod-gallery{display:grid;grid-template-columns:repeat(auto-fill,minmax(360px,1fr));gap:12px;padding:16px}
.sod-card{background:#fff;border:0;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:8px;box-shadow:inset 0 1px 0 #fff,var(--sod-elev-2);transition:transform var(--sod-spring),box-shadow var(--sod-ease)}
.sod-card:hover{transform:translateY(-2px);box-shadow:inset 0 1px 0 #fff,var(--sod-elev-3)}
.sod-card h3{margin:0;font-size:15px;letter-spacing:-0.02em}
.sod-thumb{background:linear-gradient(180deg,#FAFBFC,#F1F3F4);border-radius:8px;padding:10px;min-height:120px;overflow:hidden;box-shadow:inset 0 1px 0 #fff}
.sod-note{font-size:12px;color:#3E4E53;margin:0 0 8px;line-height:1.45}
.sod-canvas.dark-stage > .sod-note{color:#C5D0D2}
.sod-history{display:grid;grid-template-columns:240px 1fr;min-height:320px}
.sod-root :focus-visible{outline:2px solid #0F766E;outline-offset:2px}
.sod-root [data-hint]{position:relative}
.sod-root [data-hint]::after{content:attr(data-hint);position:absolute;left:50%;bottom:calc(100% + 8px);transform:translate(-50%,4px);padding:4px 8px;border-radius:6px;background:#11181C;color:#fff;font-size:11px;font-weight:500;white-space:nowrap;opacity:0;pointer-events:none;box-shadow:var(--sod-elev-2);transition:opacity var(--sod-ease),transform var(--sod-spring);z-index:8}
.sod-root [data-hint][data-key]::after{content:attr(data-hint) "  " attr(data-key)}
.sod-root [data-hint]:hover::after,.sod-root [data-hint]:focus-visible::after{opacity:1;transform:translate(-50%,0)}
.sod-top [data-hint]::after,.sod-mini [data-hint]::after{bottom:auto;top:calc(100% + 8px);transform:translate(-50%,-4px)}
.sod-top [data-hint]:hover::after,.sod-top [data-hint]:focus-visible::after,.sod-mini [data-hint]:hover::after,.sod-mini [data-hint]:focus-visible::after{transform:translate(-50%,0)}
@media (prefers-reduced-motion:reduce){
  .sod-root *,.sod-root *::before,.sod-root *::after{animation:none!important;transition:none!important}
}
@media (max-width:900px){
  .sod-grid,.sod-history{grid-template-columns:1fr}
  .sod-mobile-tabs{display:flex}
  .sod-grid[data-pane="blocks"] .sod-canvas,.sod-grid[data-pane="blocks"] .sod-pane.right,
  .sod-grid[data-pane="canvas"] .sod-pane.left,.sod-grid[data-pane="canvas"] .sod-pane.right,
  .sod-grid[data-pane="style"] .sod-pane.left,.sod-grid[data-pane="style"] .sod-canvas{display:none}
  .sod-palette{grid-template-columns:1fr 1fr}
  .sod-gallery{grid-template-columns:minmax(0,1fr)}
  .sod-bar,.sod-top,.sod-tabs{min-width:0;max-width:100%}
  .sod-bar .sod-tabs{width:100%;overflow-x:auto;flex-wrap:nowrap}
  .sod-bar .sod-tab{white-space:nowrap;flex:0 0 auto}
}
`;
