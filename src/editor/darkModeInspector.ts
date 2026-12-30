import { defaultDarkModeColors, resolveDarkModeColors, safeHex } from "../model/darkMode.ts";
import type { BrandKit, DarkModeColors } from "../model/types.ts";
import { el } from "./dom.ts";

function field(label: string, control: HTMLElement): HTMLElement {
  const wrap = el("div", { class: "sod-field" });
  wrap.append(el("span", {}, label), control);
  if (!control.getAttribute("aria-label") && control instanceof HTMLInputElement) {
    control.setAttribute("aria-label", label);
  }
  return wrap;
}

function colorField(
  label: string,
  value: string,
  placeholder: string,
  onChange: (value: string) => void,
): HTMLElement {
  const input = el("input", { type: "text", value, placeholder });
  input.value = value;
  input.setAttribute("aria-label", label);
  input.addEventListener("change", () => {
    const next = input.value.trim();
    if (next === "") {
      onChange("");
      return;
    }
    const hex = safeHex(next);
    if (hex) onChange(hex);
  });
  return field(label, input);
}

export function renderDarkModeInspector(
  pane: HTMLElement,
  brand: BrandKit,
  darkMode: DarkModeColors,
  patchDarkMode: ((next: DarkModeColors) => void) | undefined,
): void {
  const resolved = resolveDarkModeColors(darkMode, brand);
  pane.append(el("p", { class: "sod-label" }, "DARK MODE COLORS"));
  pane.append(el("p", { class: "sod-note" }, "Used when the reader prefers a dark theme. Empty fields use auto defaults from the brand. Icon color recolors badge fills only when it is dark enough for white icons."));
  const patch = (partial: Partial<DarkModeColors>) => {
    patchDarkMode?.({ ...darkMode, ...partial });
  };
  pane.append(colorField("Text", darkMode.text, resolved.text, (text) => patch({ text })));
  pane.append(colorField("Muted", darkMode.muted, resolved.muted, (muted) => patch({ muted })));
  pane.append(colorField("Link", darkMode.link, resolved.link, (link) => patch({ link })));
  pane.append(colorField("Icon", darkMode.icon, resolved.icon, (icon) => patch({ icon })));
  const reset = el("button", { class: "sod-btn", type: "button" }, "Reset to auto");
  reset.addEventListener("click", () => patchDarkMode?.(defaultDarkModeColors()));
  pane.append(reset);
}
