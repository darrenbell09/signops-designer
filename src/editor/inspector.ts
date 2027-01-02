import { defaultDarkModeColors } from "../model/darkMode.ts";
import { FIELD_TOKENS } from "../model/tokens.ts";
import type {
  Block,
  BrandKit,
  DarkModeColors,
  FieldToken,
  LayoutColumn,
  LayoutRow,
  WidthPreset,
} from "../model/types.ts";
import { colorPicker } from "./colorPicker.ts";
import { renderDarkModeInspector } from "./darkModeInspector.ts";
import { el } from "./dom.ts";
import { renderSocialInspector } from "./socialInspector.ts";
import { fillTokenEditor, readTokenEditor, soleToken, tokenLabel } from "./tokenChips.ts";

export type InspectorActions = {
  patchBlock: (id: string, patch: Partial<Block>) => void;
  commitText?: () => void;
  advancedOpen?: boolean;
  setAdvancedOpen?: (open: boolean) => void;
  patchRow: (id: string, patch: Partial<LayoutRow>) => void;
  patchColumn: (id: string, patch: Partial<LayoutColumn>) => void;
  setPreset: (rowId: string, preset: WidthPreset) => void;
  addColumn: (rowId: string) => void;
  shiftColumn?: (blockId: string, delta: number) => void;
  moveRow: (rowId: string, delta: number) => void;
  duplicateRow: (rowId: string) => void;
  removeRow: (rowId: string) => void;
  patchDarkMode?: (patch: DarkModeColors) => void;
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

function linkInput(value: string, onChange: (value: string) => void): HTMLElement {
  const key = soleToken(value);
  if (!key) return textInput(value, onChange);
  const wrap = el("div", { class: "sod-link-token" });
  wrap.append(el("span", { class: "sod-token-chip" }, tokenLabel(key)));
  const custom = el("button", { class: "sod-btn", type: "button" }, "Custom URL");
  custom.addEventListener("click", () => {
    const input = textInput("https://", onChange);
    wrap.replaceChildren(input);
    input.focus();
  });
  wrap.append(custom);
  return wrap;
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

function spacingPreset(padding: number, onPick: (padding: number) => void): HTMLElement {
  const presets: [string, number][] = [["Compact", 4], ["Normal", 8], ["Relaxed", 16]];
  const current = presets.find(([, value]) => value === padding)?.[0] ?? "Normal";
  return segment(presets.map(([label]) => label), current, (label) => {
    const hit = presets.find(([name]) => name === label);
    if (hit) onPick(hit[1]);
  });
}

const TEXT_STYLES: { label: string; detail: string; fontSize: number; fontWeight: number; bold: boolean }[] = [
  { label: "Display", detail: "20px bold", fontSize: 20, fontWeight: 700, bold: true },
  { label: "Name", detail: "16px bold", fontSize: 16, fontWeight: 700, bold: true },
  { label: "Role", detail: "13px", fontSize: 13, fontWeight: 400, bold: false },
  { label: "Body", detail: "14px", fontSize: 14, fontWeight: 400, bold: false },
  { label: "Meta", detail: "12px", fontSize: 12, fontWeight: 400, bold: false },
];

function textStylePresets(
  current: { fontSize: number; fontWeight: number },
  onPick: (style: { fontSize: number; fontWeight: number; bold: boolean }) => void,
): HTMLElement {
  const group = el("div", { class: "sod-seg", role: "group", "aria-label": "Text style" });
  for (const preset of TEXT_STYLES) {
    const pressed = current.fontSize === preset.fontSize && current.fontWeight === preset.fontWeight;
    const btn = el("button", { type: "button" }, `${preset.label} · ${preset.detail}`);
    btn.setAttribute("aria-pressed", pressed ? "true" : "false");
    btn.addEventListener("click", () => onPick(preset));
    group.append(btn);
  }
  return group;
}

function upload(onFile: (dataUrl: string) => void): HTMLElement {
  const wrap = el("div", { class: "sod-upload" });
  const input = el("input", { type: "file", accept: "image/png,image/jpeg,image/gif,image/webp", "aria-label": "Upload image", class: "sod-upload-input" });
  const button = el("button", { class: "sod-btn sod-upload-btn", type: "button" }, "Upload image");
  button.addEventListener("click", () => input.click());
  input.addEventListener("change", () => {
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.addEventListener("load", () => {
      if (typeof reader.result === "string") onFile(reader.result);
    });
    reader.readAsDataURL(file);
  });
  wrap.append(button, input);
  return wrap;
}

function logoWidthPreset(width: number, onPick: (width: number) => void): HTMLElement {
  const presets = [48, 72, 120] as const;
  const current = presets.includes(width as (typeof presets)[number]) ? String(width) : String(presets.reduce((best, n) => Math.abs(n - width) < Math.abs(best - width) ? n : best, presets[0]));
  return segment(presets.map(String), current, (label) => onPick(Number(label)));
}

function shapePreset(radius: number, onPick: (radius: number) => void): HTMLElement {
  const presets: [string, number][] = [["Square", 0], ["Rounded", 8], ["Circle", 999]];
  const current = radius >= 40 ? "Circle" : radius >= 4 ? "Rounded" : "Square";
  return segment(presets.map(([label]) => label), current, (label) => {
    const hit = presets.find(([name]) => name === label);
    if (hit) onPick(hit[1]);
  });
}

export function renderInspector(
  pane: HTMLElement,
  brand: BrandKit,
  selected: Block | null,
  row: LayoutRow | null,
  column: LayoutColumn | null,
  actions: InspectorActions,
  darkMode: DarkModeColors = defaultDarkModeColors(),
): void {
  if (selected) {
    const title = selected.type === "text" ? "Name & title" : selected.type.charAt(0).toUpperCase() + selected.type.slice(1);
    pane.append(el("p", { class: "sod-label" }, title));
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
  renderDarkModeInspector(pane, brand, darkMode, actions.patchDarkMode);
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

function section(title: string, open: boolean, build: (body: HTMLElement) => void): HTMLDetailsElement {
  const box = document.createElement("details");
  box.className = "sod-section";
  box.open = open;
  const summary = document.createElement("summary");
  summary.textContent = title;
  const body = el("div", { class: "sod-section-body" });
  build(body);
  box.append(summary, body);
  return box;
}

function blockControls(pane: HTMLElement, brand: BrandKit, selected: Block, actions: InspectorActions): void {
  const patchStyle = (style: Partial<Block["style"]>) => actions.patchBlock(selected.id, { style: { ...selected.style, ...style } });
  pane.append(section("Content", true, (body) => {
    if (selected.type === "text" || selected.type === "legal") {
      const area = el("div", { class: "sod-inline sod-token-editor", contenteditable: "true", role: "textbox", "aria-label": "Text" });
      fillTokenEditor(area, selected.content);
      area.addEventListener("input", () => actions.patchBlock(selected.id, { content: readTokenEditor(area) }));
      area.addEventListener("blur", () => actions.commitText?.());
      body.append(field("Text", area));
      const groups: { id: FieldToken["group"]; title: string }[] = [
        { id: "employee", title: "Employee" },
        { id: "social", title: "Social" },
        { id: "brand", title: "Brand kit" },
      ];
      const insert = document.createElement("details");
      insert.className = "sod-insert-field";
      const summary = document.createElement("summary");
      summary.textContent = "+ Insert field";
      const menu = el("div", { class: "sod-insert-field-menu", role: "group", "aria-label": "Insert field" });
      for (const group of groups) {
        const tokens = FIELD_TOKENS.filter((token) => token.group === group.id);
        if (!tokens.length) continue;
        menu.append(el("p", { class: "sod-label" }, group.title));
        const list = el("div", { class: "sod-tokens" });
        for (const token of tokens) {
          const chip = el("button", { class: "sod-token sod-token-friendly", type: "button" }, token.label);
          chip.title = `{{${token.key}}}`;
          chip.addEventListener("mousedown", (event) => event.preventDefault());
          chip.addEventListener("click", () => {
            const box = body.querySelector<HTMLElement>(".sod-token-editor");
            const base = box ? readTokenEditor(box) : selected.content;
            const gap = base && !/\s$/.test(base) ? " " : "";
            const next = `${base}${gap}{{${token.key}}}`;
            if (box) fillTokenEditor(box, next);
            actions.patchBlock(selected.id, { content: next });
            actions.commitText?.();
            const used = body.parentElement?.parentElement?.querySelector(".sod-fields-used");
            if (used) {
              const keys = [...next.matchAll(/\{\{\s*([a-z0-9_]+)\s*\}\}/gi)].map((match) => match[1] ?? "");
              used.replaceChildren();
              for (const key of [...new Set(keys)]) used.append(el("span", { class: "sod-token sod-token-chip" }, tokenLabel(key)));
            }
            insert.open = false;
          });
          list.append(chip);
        }
        menu.append(list);
      }
      insert.append(summary, menu);
      body.append(insert);
    }
    if (selected.type === "logo" || selected.type === "photo") {
      body.append(field("Source", segment(["brand", "person", "custom"], selected.source, (source) => {
        if (source === "brand" || source === "person" || source === "custom") actions.patchBlock(selected.id, { source });
      })));
      body.append(field("Upload", upload((src) => actions.patchBlock(selected.id, { src, source: "custom" }))));
      if (selected.type === "logo") {
        body.append(field("Width", logoWidthPreset(selected.width, (width) => actions.patchBlock(selected.id, { width }))));
      } else {
        body.append(field("Size", logoWidthPreset(selected.size, (size) => actions.patchBlock(selected.id, { size }))));
      }
      body.append(field("Shape", shapePreset(selected.radius, (radius) => actions.patchBlock(selected.id, { radius }))));
      body.append(field("Alt text", textInput(selected.alt, (alt) => actions.patchBlock(selected.id, { alt }))));
      body.append(field("Image link", linkInput(selected.href, (href) => actions.patchBlock(selected.id, { href }))));
      if (selected.type === "logo" && brand.logoDarkOnTransparent) {
        body.append(el("p", { class: "sod-note sod-logo-warn-note" }, "This logo may fade on dark backgrounds. Use the light logo in the brand kit if the signature is read in dark mode."));
      }
      if (selected.type === "logo" && !selected.alt.trim() && !brand.company.trim()) {
        body.append(el("p", { class: "sod-note sod-logo-hint-note" }, "Add alt text for this logo."));
      }
    }
    if (selected.type === "contact") {
      const fields = ["email", "phone", "mobile", "website_url"];
      for (const name of fields) {
        body.append(check(name, selected.fields.includes(name), (on) => {
          const next = on ? [...selected.fields, name] : selected.fields.filter((item) => item !== name);
          actions.patchBlock(selected.id, { fields: next });
        }));
      }
      body.append(field("Layout", segment(["inline", "stack"], selected.layout, (layout) => {
        if (layout === "inline" || layout === "stack") actions.patchBlock(selected.id, { layout });
      })));
    }
    if (selected.type === "social") {
      renderSocialInspector(body, brand, selected, (patch) => actions.patchBlock(selected.id, patch));
      body.append(slider("Icon size", selected.size, 16, 36, (size) => actions.patchBlock(selected.id, { size })));
      body.append(field("Alignment", segment(["left", "center", "right"], selected.style.align, (align) => {
        if (align === "left" || align === "center" || align === "right") patchStyle({ align });
      })));
    }
    if (selected.type === "banner") {
      body.append(field("Mode", segment(["button", "image"], selected.mode, (mode) => {
        if (mode === "button" || mode === "image") actions.patchBlock(selected.id, { mode });
      })));
      body.append(field("Label", textInput(selected.label, (label) => actions.patchBlock(selected.id, { label }))));
      body.append(field("Link", linkInput(selected.href, (href) => actions.patchBlock(selected.id, { href }))));
      body.append(field("Image URL", textInput(selected.imageUrl, (imageUrl) => actions.patchBlock(selected.id, { imageUrl, mode: "image" }))));
      body.append(field("Upload", upload((imageUrl) => actions.patchBlock(selected.id, { imageUrl, mode: "image" }))));
    }
    if (selected.type === "divider") {
      body.append(field("Style", segment(["solid", "dashed", "dotted"], selected.lineStyle, (lineStyle) => {
        if (lineStyle === "solid" || lineStyle === "dashed" || lineStyle === "dotted") actions.patchBlock(selected.id, { lineStyle });
      })));
      body.append(slider("Thickness", selected.thickness, 1, 6, (thickness) => actions.patchBlock(selected.id, { thickness })));
      body.append(slider("Width %", selected.widthPercent, 20, 100, (widthPercent) => actions.patchBlock(selected.id, { widthPercent })));
    }
    if (selected.type === "spacer") {
      body.append(slider("Height", selected.height, 4, 48, (height) => actions.patchBlock(selected.id, { height })));
    }
    if (selected.type === "text" || selected.type === "legal") {
      body.append(field("Text style", textStylePresets(selected.style, (style) => patchStyle(style))));
    }
    if (selected.type !== "social" && selected.type !== "logo" && selected.type !== "photo") {
      body.append(field("Color (Brand kit)", colorPicker(brand, selected.style.color, (color) => patchStyle({ color }))));
      body.append(field("Spacing", spacingPreset(selected.spacing.padding, (padding) => {
        actions.patchBlock(selected.id, { spacing: { ...selected.spacing, padding } });
      })));
      body.append(field("Alignment", segment(["left", "center", "right"], selected.style.align, (align) => {
        if (align === "left" || align === "center" || align === "right") patchStyle({ align });
      })));
      if (selected.type !== "text" && selected.type !== "legal" && selected.type !== "spacer") {
        body.append(slider("Size", selected.style.fontSize, 10, 28, (fontSize) => patchStyle({ fontSize })));
      }
    }
    if (actions.shiftColumn) {
      const moves = el("div", { class: "sod-seg" });
      const left = el("button", { class: "sod-btn", type: "button" }, "Column left");
      const right = el("button", { class: "sod-btn", type: "button" }, "Column right");
      left.addEventListener("click", () => actions.shiftColumn?.(selected.id, -1));
      right.addEventListener("click", () => actions.shiftColumn?.(selected.id, 1));
      moves.append(left, right);
      body.append(field("Column", moves));
    }
    if (selected.type === "text" || selected.type === "legal") {
      body.append(el("p", { class: "sod-label" }, "FIELDS IN THIS BLOCK"));
      const used = el("div", { class: "sod-tokens sod-fields-used" });
      const keys = [...selected.content.matchAll(/\{\{\s*([a-z0-9_]+)\s*\}\}/gi)].map((m) => m[1]);
      for (const key of [...new Set(keys)]) {
        used.append(el("span", { class: "sod-token sod-token-chip" }, tokenLabel(key ?? "")));
      }
      if (!keys.length) used.append(el("span", { class: "sod-note" }, "No field tokens yet."));
      body.append(used);
    }
  }));
  const advanced = section("Advanced", actions.advancedOpen === true, (body) => {
    body.append(field("Font", segment(["brand", "arial", "georgia"], selected.style.font, (font) => {
      if (font === "brand" || font === "arial" || font === "georgia") patchStyle({ font });
    })));
    body.append(slider("Weight", selected.style.fontWeight, 400, 700, (fontWeight) => patchStyle({ fontWeight, bold: fontWeight >= 600 })));
    body.append(slider("Line height", Math.round(selected.style.lineHeight * 10), 10, 20, (value) => patchStyle({ lineHeight: value / 10 })));
    body.append(slider("Tracking", Math.round(selected.style.letterSpacing * 10), -10, 40, (value) => patchStyle({ letterSpacing: value / 10 })));
    body.append(field("Link", textInput(selected.style.link, (link) => patchStyle({ link }))));
    body.append(slider("Padding", selected.spacing.padding, 0, 24, (padding) => actions.patchBlock(selected.id, { spacing: { ...selected.spacing, padding } })));
    body.append(slider("Margin", selected.spacing.margin, 0, 24, (margin) => actions.patchBlock(selected.id, { spacing: { ...selected.spacing, margin } })));
    if (selected.type === "contact") {
      body.append(check("Icons", selected.icons, (icons) => actions.patchBlock(selected.id, { icons })));
      body.append(field("Separator", textInput(selected.separator, (separator) => actions.patchBlock(selected.id, { separator }))));
      body.append(field("Labels", segment(["none", "short", "full"], selected.labelStyle, (labelStyle) => {
        if (labelStyle === "none" || labelStyle === "short" || labelStyle === "full") actions.patchBlock(selected.id, { labelStyle });
      })));
    }
    if (selected.type === "social") {
      body.append(slider("Icon spacing", selected.iconGap, 0, 16, (iconGap) => actions.patchBlock(selected.id, { iconGap })));
    }
    if (selected.type === "banner") {
      body.append(field("Button color", colorPicker(brand, selected.background, (background) => {
        if (background === "primary" || background === "accent" || background === "ink" || background === "muted") {
          actions.patchBlock(selected.id, { background });
        }
      }, false)));
      body.append(slider("Pad X", selected.padX, 4, 24, (padX) => actions.patchBlock(selected.id, { padX })));
      body.append(slider("Pad Y", selected.padY, 2, 20, (padY) => actions.patchBlock(selected.id, { padY })));
    }
    body.append(check("Hide on reply", selected.visibility.hideOnReply, (hideOnReply) => actions.patchBlock(selected.id, { visibility: { ...selected.visibility, hideOnReply } })));
    body.append(check("Hide on mobile", selected.visibility.hideOnMobile, (hideOnMobile) => actions.patchBlock(selected.id, { visibility: { ...selected.visibility, hideOnMobile } })));
  });
  advanced.addEventListener("toggle", () => actions.setAdvancedOpen?.(advanced.open));
  pane.append(advanced);
}
