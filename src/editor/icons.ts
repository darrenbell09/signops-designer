import type { BlockType } from "../model/types.ts";

export type IconName = BlockType | "columns" | "grip" | "up" | "down" | "copy" | "trash" | "undo" | "redo" | "history";

const PATHS: Record<IconName, string[]> = {
  logo: ["M4 6h16v12H4V6zm2 2v8h12V8H6z", "M8 10h8v1.5H8V10zm0 3h5v1.5H8V13z"],
  photo: ["M12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z", "M6.5 19c.7-3.2 2.8-5 5.5-5s4.8 1.8 5.5 5H6.5z"],
  text: ["M6 6h12v2.2h-4.7V18h-2.6V8.2H6V6z"],
  contact: ["M5 6h3v3H5V6zm5 0.6h9v1.8h-9V6.6z", "M5 11h3v3H5v-3zm5 0.6h9v1.8h-9v-1.8z", "M5 16h3v3H5v-3zm5 0.6h7v1.8h-7v-1.8z"],
  social: ["M7 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4z", "M17 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4z", "M12 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"],
  banner: ["M3 8h18v8H3V8zm2 2v4h14v-4H5z", "M8 11h8v2H8v-2z"],
  legal: ["M7 3h7l5 5v13H7V3zm7 1.8V9h4.2L14 4.8z", "M9 12h8v1.6H9V12zm0 3.2h6v1.6H9v-1.6z"],
  divider: ["M4 11h16v2H4v-2z"],
  spacer: ["M11 3h2v5h-2V3zm0 13h2v5h-2v-5z", "M7 11h10v2H7v-2z"],
  columns: ["M4 5h7v14H4V5zm9 0h7v14h-7V5z"],
  grip: ["M8 6h2.2v2.2H8V6zm5.8 0H16v2.2h-2.2V6z", "M8 10.9h2.2v2.2H8v-2.2zm5.8 0H16v2.2h-2.2v-2.2z", "M8 15.8h2.2V18H8v-2.2zm5.8 0H16V18h-2.2v-2.2z"],
  up: ["M12 6l6 7h-4v5h-4v-5H6l6-7z"],
  down: ["M12 18l-6-7h4V6h4v5h4l-6 7z"],
  copy: ["M8 7h9v11H8V7zm-3 3h2v9h8v2H5V10z"],
  trash: ["M9 4h6l1 2h4v2H4V6h4l1-2zm-2 6h10l-1 10H8L7 10z"],
  undo: ["M8 7H5v3", "M5.4 9.2A7 7 0 1 1 6 16.5"],
  redo: ["M16 7h3v3", "M18.6 9.2A7 7 0 1 0 18 16.5"],
  history: ["M12 7v5l3 2", "M12 4a8 8 0 1 1-7.4 5"],
};

export function icon(name: IconName, size = 18): SVGSVGElement {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  for (const d of PATHS[name]) {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", d);
    if (name === "undo" || name === "redo" || name === "history") {
      path.setAttribute("fill", "none");
      path.setAttribute("stroke", "currentColor");
      path.setAttribute("stroke-width", "1.8");
      path.setAttribute("stroke-linecap", "round");
      path.setAttribute("stroke-linejoin", "round");
    } else {
      path.setAttribute("fill", "currentColor");
    }
    svg.append(path);
  }
  return svg;
}
