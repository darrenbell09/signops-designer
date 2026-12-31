import { isHexColor } from "../model/style.ts";
import type { BrandKit, StyleColor } from "../model/types.ts";
import { el } from "./dom.ts";

const PRESETS = ["primary", "accent", "ink", "muted"] as const;

export function colorPicker(
  brand: BrandKit,
  current: StyleColor,
  onPick: (value: StyleColor) => void,
  allowHex = true,
): HTMLElement {
  const wrap = el("div", { class: "sod-color-picker" });
  const group = el("div", { class: "sod-swatches", role: "group", "aria-label": "Brand kit color" });
  const colors: Record<(typeof PRESETS)[number], string> = {
    primary: brand.primary,
    accent: brand.accent,
    ink: brand.ink,
    muted: brand.muted,
  };
  for (const value of PRESETS) {
    const btn = el("button", {
      class: "sod-swatch",
      type: "button",
      "aria-label": value,
      "aria-pressed": current === value ? "true" : "false",
    });
    // SVG fill attribute (not a CSS style attribute) keeps CSP style-src strict for chrome.
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 22 22");
    svg.setAttribute("width", "18");
    svg.setAttribute("height", "18");
    svg.setAttribute("aria-hidden", "true");
    const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    circle.setAttribute("cx", "11");
    circle.setAttribute("cy", "11");
    circle.setAttribute("r", "10");
    circle.setAttribute("fill", colors[value]);
    svg.append(circle);
    btn.append(svg);
    btn.addEventListener("click", () => onPick(value));
    group.append(btn);
  }
  const hex = el("input", {
    type: "text",
    class: "sod-hex-input",
    maxlength: "7",
    spellcheck: "false",
    placeholder: "#RRGGBB",
    "aria-label": "Custom hex color",
  });
  hex.value = isHexColor(current) ? current : "";
  hex.addEventListener("change", () => {
    const next = hex.value.trim();
    if (!isHexColor(next)) {
      hex.setAttribute("aria-invalid", "true");
      return;
    }
    hex.removeAttribute("aria-invalid");
    onPick(next);
  });
  wrap.append(group);
  if (allowHex) wrap.append(hex);
  return wrap;
}
