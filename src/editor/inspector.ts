import { FIELD_TOKENS } from "../model/tokens.ts";
import type {
  Block,
  BrandColor,
  BrandKit,
  LayoutColumn,
  LayoutRow,
  WidthPreset,
} from "../model/types.ts";
import { el } from "./dom.ts";

export type InspectorActions = {
  patchBlock: (id: string, patch: Partial<Block>) => void;
  patchRow: (id: string, patch: Partial<LayoutRow>) => void;
  patchColumn: (id: string, patch: Partial<LayoutColumn>) => void;
  setPreset: (rowId: string, preset: WidthPreset) => void;
  addColumn: (rowId: string) => void;
  moveRow: (rowId: string, delta: number) => void;
  duplicateRow: (rowId: string) => void;
  removeRow: (rowId: string) => void;
};

function field(label: string, control: HTMLElement): HTMLElement {
  const wrap = el("div", { class: "sod-field" });
  wrap.append(el("span", {}, label), control);
  if (!control.getAttribute("aria-label") && (control instanceof HTMLInputElement || control instanceof HTMLTextAreaElement || control instanceof HTMLSelectElement)) {
    control.setAttribute("aria-label", label);
  }
  return wrap;
}

function slider(label: string, value: number, min: number, max: number, onChange: (value: number) => void): HTMLElement {
  const wrap = el("div", { class: "sod-slider" });
  const input = el("input", { type: "range", min: String(min), max: String(max), value: String(value), "aria-label": label });
  const readout = el("output", {}, String(value));
  input.addEventListener("input", () => {
    readout.textContent = input.value;
  });
  input.addEventListener("change", () => {
    onChange(Number(input.value));
    document.querySelector<HTMLInputElement>(`.sod-slider input[aria-label="${label}"]`)?.focus();
  });
  wrap.append(input, readout);
  return field(label, wrap);
}

function segment(values: readonly string[], current: string, onPick: (value: string) => void): HTMLElement {
  const group = el("div", { class: "sod-seg", role: "group" });
  for (const value of values) {
    const btn = el("button", { type: "button" }, value);
    btn.setAttribute("aria-pressed", current === value ? "true" : "false");
    btn.addEventListener("click", () => onPick(value));
    group.append(btn);
  }
  return group;
}

function textInput(value: string, onChange: (value: string) => void): HTMLInputElement {
  const input = el("input", { type: "text", value });
  input.value = value;
  input.addEventListener("change", () => onChange(input.value));
  return input;
}

function check(label: string, checked: boolean, onChange: (value: boolean) => void): HTMLElement {
  const wrap = el("label", { class: "sod-check" });
  const input = el("input", { type: "checkbox" });
  input.checked = checked;
  input.addEventListener("change", () => onChange(input.checked));
  wrap.append(input, document.createTextNode(label));
  return wrap;
}

function swatches(brand: BrandKit, current: BrandColor, onPick: (value: BrandColor) => void): HTMLElement {
  const group = el("div", { class: "sod-swatches", role: "group", "aria-label": "Color" });
  const colors: Record<BrandColor, string> = { primary: brand.primary, accent: brand.accent, ink: brand.ink, muted: brand.muted };
  for (const value of ["primary", "accent", "ink", "muted"] as const) {
    const btn = el("button", { class: "sod-swatch", type: "button", "aria-label": value, "aria-pressed": current === value ? "true" : "false" });
    btn.style.background = colors[value];
    btn.addEventListener("click", () => onPick(value));
    group.append(btn);
  }
  return group;
}

function upload(onFile: (dataUrl: string) => void): HTMLElement {
  const input = el("input", { type: "file", accept: "image/png,image/jpeg,image/gif,image/webp", "aria-label": "Upload image" });
  input.addEventListener("change", () => {
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.addEventListener("load", () => {
      if (typeof reader.result === "string") onFile(reader.result);
    });
    reader.readAsDataURL(file);
  });
  return input;
}

export function renderInspector(
  pane: HTMLElement,
  brand: BrandKit,
  selected: Block | null,
  row: LayoutRow | null,
  column: LayoutColumn | null,
  actions: InspectorActions,
): void {
  if (selected) {
    pane.append(el("p", { class: "sod-label" }, `INSPECTOR · ${selected.type.toUpperCase()}`));
    blockControls(pane, brand, selected, actions);
    return;
  }
  if (column && row) {
    pane.append(el("p", { class: "sod-label" }, "INSPECTOR · COLUMN"));
    pane.append(slider("Column padding", column.spacing.padding, 0, 24, (padding) => actions.patchColumn(column.id, { spacing: { ...column.spacing, padding } })));
    pane.append(field("Background", textInput(column.background, (background) => actions.patchColumn(column.id, { background }))));
    pane.append(slider("Border", column.borderWidth, 0, 4, (borderWidth) => actions.patchColumn(column.id, { borderWidth })));
    pane.append(field("Vertical align", segment(["top", "middle", "bottom"], column.valign, (valign) => {
      if (valign === "top" || valign === "middle" || valign === "bottom") actions.patchColumn(column.id, { valign });
    })));
    return;
  }
  if (row) {
    pane.append(el("p", { class: "sod-label" }, "INSPECTOR · ROW"));
    rowControls(pane, row, actions);
    return;
  }
  pane.append(el("p", { class: "sod-label" }, "INSPECTOR"));
  pane.append(el("p", { class: "sod-note" }, "Select a block, column, or row to edit it."));
}

function rowControls(pane: HTMLElement, row: LayoutRow, actions: InspectorActions): void {
  const presets: WidthPreset[] = ["1", "1:1", "1:2", "2:1", "1:1:1", "1:1:1:1"];
  pane.append(field("Widths", segment(presets, "", (value) => actions.setPreset(row.id, value as WidthPreset))));
  pane.append(field("Vertical align", segment(["top", "middle", "bottom"], row.valign, (valign) => {
    if (valign === "top" || valign === "middle" || valign === "bottom") actions.patchRow(row.id, { valign });
  })));
  pane.append(slider("Gap", row.gap, 0, 32, (gap) => actions.patchRow(row.id, { gap })));
  pane.append(slider("Row padding", row.spacing.padding, 0, 24, (padding) => actions.patchRow(row.id, { spacing: { ...row.spacing, padding } })));
  pane.append(field("Background", textInput(row.background, (background) => actions.patchRow(row.id, { background }))));
  pane.append(check("Hide on reply", row.visibility.hideOnReply, (hideOnReply) => actions.patchRow(row.id, { visibility: { ...row.visibility, hideOnReply } })));
  pane.append(check("Hide on mobile", row.visibility.hideOnMobile, (hideOnMobile) => actions.patchRow(row.id, { visibility: { ...row.visibility, hideOnMobile } })));
  const actionsRow = el("div", { class: "sod-row-actions" });
  const up = el("button", { class: "sod-btn", type: "button" }, "Move up");
  const down = el("button", { class: "sod-btn", type: "button" }, "Move down");
  const dup = el("button", { class: "sod-btn", type: "button" }, "Duplicate row");
  const del = el("button", { class: "sod-btn", type: "button" }, "Delete row");
  const add = el("button", { class: "sod-btn", type: "button" }, "Add column");
  up.addEventListener("click", () => actions.moveRow(row.id, -1));
  down.addEventListener("click", () => actions.moveRow(row.id, 1));
  dup.addEventListener("click", () => actions.duplicateRow(row.id));
  del.addEventListener("click", () => actions.removeRow(row.id));
  add.addEventListener("click", () => actions.addColumn(row.id));
  actionsRow.append(up, down, dup, del, add);
  pane.append(actionsRow);
}

function blockControls(pane: HTMLElement, brand: BrandKit, selected: Block, actions: InspectorActions): void {
  const patchStyle = (style: Partial<Block["style"]>) => actions.patchBlock(selected.id, { style: { ...selected.style, ...style } });
  pane.append(field("Color", swatches(brand, selected.style.color, (color) => patchStyle({ color }))));
  pane.append(field("Font", segment(["brand", "arial", "georgia"], selected.style.font, (font) => {
    if (font === "brand" || font === "arial" || font === "georgia") patchStyle({ font });
  })));
  pane.append(slider("Size", selected.style.fontSize, 10, 28, (fontSize) => patchStyle({ fontSize })));
  pane.append(slider("Weight", selected.style.fontWeight, 400, 700, (fontWeight) => patchStyle({ fontWeight, bold: fontWeight >= 600 })));
  pane.append(slider("Line height", Math.round(selected.style.lineHeight * 10), 10, 20, (value) => patchStyle({ lineHeight: value / 10 })));
  pane.append(slider("Tracking", Math.round(selected.style.letterSpacing * 10), -10, 40, (value) => patchStyle({ letterSpacing: value / 10 })));
  pane.append(field("Align", segment(["left", "center", "right"], selected.style.align, (align) => {
    if (align === "left" || align === "center" || align === "right") patchStyle({ align });
  })));
  pane.append(field("Link", textInput(selected.style.link, (link) => patchStyle({ link }))));
  pane.append(slider("Padding", selected.spacing.padding, 0, 24, (padding) => actions.patchBlock(selected.id, { spacing: { ...selected.spacing, padding } })));
  pane.append(slider("Margin", selected.spacing.margin, 0, 24, (margin) => actions.patchBlock(selected.id, { spacing: { ...selected.spacing, margin } })));
  pane.append(check("Hide on reply", selected.visibility.hideOnReply, (hideOnReply) => actions.patchBlock(selected.id, { visibility: { ...selected.visibility, hideOnReply } })));
  pane.append(check("Hide on mobile", selected.visibility.hideOnMobile, (hideOnMobile) => actions.patchBlock(selected.id, { visibility: { ...selected.visibility, hideOnMobile } })));

  if (selected.type === "text" || selected.type === "legal") {
    const area = el("textarea", { rows: "3" });
    area.value = selected.content;
    area.addEventListener("change", () => actions.patchBlock(selected.id, { content: area.value }));
    pane.append(field("Text", area));
    const tokens = el("div", { class: "sod-tokens" });
    for (const token of FIELD_TOKENS) {
      const chip = el("button", { class: "sod-token", type: "button" }, `{{${token.key}}}`);
      chip.addEventListener("click", () => actions.patchBlock(selected.id, { content: `${selected.content}{{${token.key}}}` }));
      tokens.append(chip);
    }
    pane.append(el("p", { class: "sod-label" }, "INSERT FIELD"), tokens);
  }
  if (selected.type === "logo" || selected.type === "photo") {
    pane.append(field("Source", segment(["brand", "person", "custom"], selected.source, (source) => {
      if (source === "brand" || source === "person" || source === "custom") actions.patchBlock(selected.id, { source });
    })));
    pane.append(field("Image URL", textInput(selected.src, (src) => actions.patchBlock(selected.id, { src, source: "custom" }))));
    pane.append(field("Upload", upload((src) => actions.patchBlock(selected.id, { src, source: "custom" }))));
    pane.append(slider(selected.type === "logo" ? "Width" : "Size", selected.type === "logo" ? selected.width : selected.size, 32, 160, (value) => {
      actions.patchBlock(selected.id, selected.type === "logo" ? { width: value } : { size: value });
    }));
    pane.append(slider("Radius", selected.radius, 0, 40, (radius) => actions.patchBlock(selected.id, { radius })));
    pane.append(field("Alt text", textInput(selected.alt, (alt) => actions.patchBlock(selected.id, { alt }))));
    pane.append(field("Image link", textInput(selected.type === "logo" ? selected.href : selected.href, (href) => actions.patchBlock(selected.id, { href }))));
  }
  if (selected.type === "contact") {
    const fields = ["email", "phone", "mobile", "website_url"];
    for (const name of fields) {
      pane.append(check(name, selected.fields.includes(name), (on) => {
        const next = on ? [...selected.fields, name] : selected.fields.filter((item) => item !== name);
        actions.patchBlock(selected.id, { fields: next });
      }));
    }
    pane.append(check("Icons", selected.icons, (icons) => actions.patchBlock(selected.id, { icons })));
    pane.append(field("Separator", textInput(selected.separator, (separator) => actions.patchBlock(selected.id, { separator }))));
    pane.append(field("Labels", segment(["none", "short", "full"], selected.labelStyle, (labelStyle) => {
      if (labelStyle === "none" || labelStyle === "short" || labelStyle === "full") actions.patchBlock(selected.id, { labelStyle });
    })));
    pane.append(field("Layout", segment(["inline", "stack"], selected.layout, (layout) => {
      if (layout === "inline" || layout === "stack") actions.patchBlock(selected.id, { layout });
    })));
  }
  if (selected.type === "social") {
    for (const network of ["linkedin", "x", "website", "github"] as const) {
      pane.append(check(network, selected.networks.includes(network), (on) => {
        const networks = on ? [...selected.networks, network] : selected.networks.filter((item) => item !== network);
        actions.patchBlock(selected.id, { networks });
      }));
    }
    pane.append(field("Icon style", segment(["solid", "outline", "text"], selected.iconStyle, (iconStyle) => {
      if (iconStyle === "solid" || iconStyle === "outline" || iconStyle === "text") actions.patchBlock(selected.id, { iconStyle });
    })));
    pane.append(slider("Icon size", selected.size, 16, 36, (size) => actions.patchBlock(selected.id, { size })));
    pane.append(field("Icon color", swatches(brand, selected.color, (color) => actions.patchBlock(selected.id, { color }))));
    pane.append(slider("Icon spacing", selected.iconGap, 0, 16, (iconGap) => actions.patchBlock(selected.id, { iconGap })));
  }
  if (selected.type === "banner") {
    pane.append(field("Mode", segment(["button", "image"], selected.mode, (mode) => {
      if (mode === "button" || mode === "image") actions.patchBlock(selected.id, { mode });
    })));
    pane.append(field("Label", textInput(selected.label, (label) => actions.patchBlock(selected.id, { label }))));
    pane.append(field("Link", textInput(selected.href, (href) => actions.patchBlock(selected.id, { href }))));
    pane.append(field("Image URL", textInput(selected.imageUrl, (imageUrl) => actions.patchBlock(selected.id, { imageUrl, mode: "image" }))));
    pane.append(field("Upload", upload((imageUrl) => actions.patchBlock(selected.id, { imageUrl, mode: "image" }))));
    pane.append(field("Button color", swatches(brand, selected.background, (background) => actions.patchBlock(selected.id, { background }))));
    pane.append(slider("Pad X", selected.padX, 4, 24, (padX) => actions.patchBlock(selected.id, { padX })));
    pane.append(slider("Pad Y", selected.padY, 2, 20, (padY) => actions.patchBlock(selected.id, { padY })));
  }
  if (selected.type === "divider") {
    pane.append(field("Style", segment(["solid", "dashed", "dotted"], selected.lineStyle, (lineStyle) => {
      if (lineStyle === "solid" || lineStyle === "dashed" || lineStyle === "dotted") actions.patchBlock(selected.id, { lineStyle });
    })));
    pane.append(slider("Thickness", selected.thickness, 1, 6, (thickness) => actions.patchBlock(selected.id, { thickness })));
    pane.append(field("Rule color", swatches(brand, selected.style.color, (color) => patchStyle({ color }))));
    pane.append(slider("Width %", selected.widthPercent, 20, 100, (widthPercent) => actions.patchBlock(selected.id, { widthPercent })));
  }
  if (selected.type === "spacer") {
    pane.append(slider("Height", selected.height, 4, 48, (height) => actions.patchBlock(selected.id, { height })));
  }
}
