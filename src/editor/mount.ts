import { checkDeliverability } from "../checks/deliverability.ts";
import {
  createHistory,
  pushHistory,
  redo,
  snapshotVersion,
  undo,
  type HistoryState,
  type VersionRecord,
} from "../model/history.ts";
import {
  activeTree,
  createBlock,
  duplicateBlock,
  findBlock,
  insertBlock,
  moveBlock,
  removeBlock,
  siblingIndex,
  updateBlock,
  withTree,
} from "../model/ops.ts";
import { cloneDocument, parseDocument, serializeDocument } from "../model/parse.ts";
import { STARTERS, blankDocument } from "../model/starters.ts";
import { FIELD_TOKENS, SAMPLE_BRAND, SAMPLE_PERSON } from "../model/tokens.ts";
import type {
  Block,
  BlockType,
  BrandKit,
  Person,
  RenderAppearance,
  RenderVariant,
  SignatureDocument,
} from "../model/types.ts";
import { renderBlocks, renderHtml } from "../render/html.ts";
import { fitCanvas, fitFrame } from "./fitPreview.ts";
import { icon } from "./icons.ts";

export type PreviewMode = "outlook-desktop" | "outlook-web" | "gmail" | "mobile" | "dark";
export type MobilePane = "blocks" | "canvas" | "style";

export type DesignerOptions = {
  document?: unknown;
  person?: Person;
  brand?: BrandKit;
  startInGallery?: boolean;
  onSave?: (json: string) => void;
  onClose?: () => void;
};

const sodInk = new Map<string, { left: number; width: number }>();

function fitEditorPreviews(root: HTMLElement): void {
  for (const frame of Array.from(root.querySelectorAll<HTMLElement>(".sod-thumb"))) fitFrame(frame);
  const drop = root.querySelector<HTMLElement>(".sod-drop");
  if (drop) fitCanvas(drop);
}

function placeTabInk(root: HTMLElement): void {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  root.querySelectorAll<HTMLElement>(".sod-tab-track").forEach((track, index) => {
    const active = track.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!active) return;
    let ink = track.querySelector<HTMLElement>(".sod-tab-ink");
    if (!ink) {
      ink = document.createElement("span");
      ink.className = "sod-tab-ink";
      ink.setAttribute("aria-hidden", "true");
      track.prepend(ink);
    }
    const key = `${index}`;
    const prev = sodInk.get(key);
    const next = { left: active.offsetLeft, width: active.offsetWidth };
    if (!reduce && prev && prev.width) {
      ink.style.transition = "none";
      ink.style.transform = `translateX(${prev.left}px)`;
      ink.style.width = `${prev.width}px`;
      void ink.offsetWidth;
      ink.style.transition = "";
    }
    ink.style.transform = `translateX(${next.left}px)`;
    ink.style.width = `${next.width}px`;
    sodInk.set(key, next);
  });
}

export type DesignerHandle = {
  load: (input: unknown) => void;
  save: () => string;
  renderHtml: (variant?: RenderVariant) => string;
  destroy: () => void;
};

const PALETTE: { type: BlockType; label: string }[] = [
  { type: "logo", label: "Logo" },
  { type: "photo", label: "Photo" },
  { type: "text", label: "Text" },
  { type: "contact", label: "Contact rows" },
  { type: "social", label: "Social icons" },
  { type: "banner", label: "Banner / CTA" },
  { type: "legal", label: "Legal text" },
  { type: "divider", label: "Divider" },
  { type: "spacer", label: "Spacer" },
  { type: "columns", label: "Columns" },
];

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string> = {},
  text = "",
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  if (text) node.textContent = text;
  return node;
}

function isTypingTarget(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && Boolean(target.closest("input, textarea, select"));
}

export function mountDesigner(root: HTMLElement, options: DesignerOptions = {}): DesignerHandle {
  const person = options.person ?? SAMPLE_PERSON;
  const brand = options.brand ?? SAMPLE_BRAND;
  let history: HistoryState = createHistory(
    options.document ? parseDocument(options.document) : blankDocument(),
  );
  let versions: VersionRecord[] = [snapshotVersion(history.present, "Opened")];
  let selectedId: string | null = history.present.newMessage[0]?.id ?? null;
  let variant: RenderVariant = "newMessage";
  let preview: PreviewMode = "outlook-desktop";
  let mobilePane: MobilePane = "canvas";
  let showGallery = options.startInGallery ?? !options.document;
  let showHistory = false;
  let showChecks = false;

  const wrap = el("div", { class: "sod-root" });
  root.replaceChildren(wrap);

  const appearance = (): RenderAppearance => (preview === "dark" ? "dark" : "light");

  const commit = (next: SignatureDocument) => {
    history = pushHistory(history, next);
    render();
  };

  const tree = () => activeTree(history.present, variant);

  const setTree = (next: Block[]) => {
    commit(withTree(history.present, variant, next));
  };

  function render(): void {
    wrap.replaceChildren();
    wrap.append(topBar(), previewBar());
    if (showGallery) {
      wrap.append(gallery());
      placeTabInk(wrap);
      fitEditorPreviews(wrap);
      return;
    }
    if (showHistory) {
      wrap.append(historyView());
      placeTabInk(wrap);
      return;
    }
    wrap.append(mobileTabs());
    const grid = el("div", { class: "sod-grid", "data-pane": mobilePane });
    grid.append(toolbox(), canvas(), inspector());
    wrap.append(grid);
    placeTabInk(wrap);
    fitEditorPreviews(wrap);
  }

  function topBar(): HTMLElement {
    const bar = el("div", { class: "sod-top" });
    const title = el("h2", {}, history.present.name);
    const actions = el("div", { class: "sod-actions" });
    const undoBtn = el("button", { class: "sod-icon-btn", type: "button", "aria-label": "Undo", "data-hint": "Undo", "data-key": "⌘Z" });
    undoBtn.append(icon("undo"));
    undoBtn.disabled = history.past.length === 0;
    undoBtn.addEventListener("click", () => {
      history = undo(history);
      render();
    });
    const redoBtn = el("button", { class: "sod-icon-btn", type: "button", "aria-label": "Redo", "data-hint": "Redo", "data-key": "⇧⌘Z" });
    redoBtn.append(icon("redo"));
    redoBtn.disabled = history.future.length === 0;
    redoBtn.addEventListener("click", () => {
      history = redo(history);
      render();
    });
    const histBtn = el("button", { class: "sod-icon-btn", type: "button", "aria-label": "History", "data-hint": "History" });
    histBtn.append(icon("history"));
    histBtn.addEventListener("click", () => {
      showHistory = !showHistory;
      showGallery = false;
      render();
    });
    const checksBtn = el("button", { class: "sod-btn", type: "button", "aria-label": "Deliverability", "data-hint": "Deliverability" }, "Deliverability");
    checksBtn.addEventListener("click", () => {
      showChecks = !showChecks;
      mobilePane = "style";
      render();
    });
    const saveBtn = el("button", { class: "sod-btn primary", type: "button", "aria-label": "Save", "data-hint": "Save", "data-key": "⌘S" }, "Save");
    saveBtn.addEventListener("click", () => {
      versions = [snapshotVersion(history.present, "Saved"), ...versions];
      options.onSave?.(serializeDocument(history.present));
    });
    const closeBtn = el("button", { class: "sod-btn", type: "button", "aria-label": "Close" }, "Close");
    closeBtn.addEventListener("click", () => options.onClose?.());
    actions.append(undoBtn, redoBtn, histBtn, checksBtn, saveBtn, closeBtn);
    bar.append(title, actions);
    return bar;
  }

  function previewBar(): HTMLElement {
    const bar = el("div", { class: "sod-bar" });
    const left = el("div", { class: "sod-tabs sod-tab-track" });
    left.append(el("span", { class: "sod-badge" }, `Preview as ${person.display_name}`));
    const modes: [PreviewMode, string, string][] = [
      ["outlook-desktop", "Outlook desktop", "Outlook desktop simulation"],
      ["outlook-web", "Outlook web", "Outlook web simulation"],
      ["gmail", "Gmail", "Gmail simulation"],
      ["mobile", "Mobile", "Mobile simulation"],
      ["dark", "Dark mode", "Dark mode simulation"],
    ];
    for (const [id, label, full] of modes) {
      const btn = el("button", { class: "sod-tab", type: "button", "aria-label": full }, label);
      btn.setAttribute("aria-pressed", preview === id ? "true" : "false");
      btn.addEventListener("click", () => {
        preview = id;
        render();
      });
      left.append(btn);
    }
    const right = el("div", { class: "sod-tabs sod-tab-track" });
    for (const [id, label] of [
      ["newMessage", "New message"],
      ["reply", "Reply / Forward"],
    ] as const) {
      const btn = el("button", { class: "sod-tab", type: "button" }, label);
      btn.setAttribute("aria-pressed", variant === id ? "true" : "false");
      btn.addEventListener("click", () => {
        variant = id;
        render();
      });
      right.append(btn);
    }
    bar.append(left, right);
    return bar;
  }

  function mobileTabs(): HTMLElement {
    const bar = el("div", { class: "sod-mobile-tabs sod-tab-track", role: "tablist" });
    for (const [id, label] of [
      ["blocks", "Blocks"],
      ["canvas", "Canvas"],
      ["style", "Style"],
    ] as const) {
      const btn = el("button", { class: "sod-tab", type: "button" }, label);
      btn.setAttribute("aria-pressed", mobilePane === id ? "true" : "false");
      btn.addEventListener("click", () => {
        mobilePane = id;
        render();
      });
      bar.append(btn);
    }
    return bar;
  }

  function gallery(): HTMLElement {
    const box = el("div");
    const intro = el("p", { class: "sod-note" }, "Choose an original starter layout. Previews use the current brand kit.");
    intro.style.padding = "14px 16px 0";
    box.append(intro);
    const grid = el("div", { class: "sod-gallery" });
    for (const starter of STARTERS) {
      const card = el("article", { class: "sod-card" });
      const thumb = el("div", { class: "sod-thumb" });
      thumb.innerHTML = renderHtml(starter.document, { person, brand, variant: "newMessage" });
      card.append(el("h3", {}, starter.name), el("p", { class: "sod-note" }, starter.blurb), thumb);
      const use = el("button", { class: "sod-btn primary", type: "button" }, "Use layout");
      use.addEventListener("click", () => {
        history = createHistory({ ...cloneDocument(starter.document), name: starter.name });
        selectedId = history.present.newMessage[0]?.id ?? null;
        showGallery = false;
        render();
      });
      card.append(use);
      grid.append(card);
    }
    const blank = el("article", { class: "sod-card" });
    blank.append(el("h3", {}, "Start blank"), el("p", { class: "sod-note" }, "Empty canvas with a compact reply layout."));
    const start = el("button", { class: "sod-btn", type: "button" }, "Start blank");
    start.addEventListener("click", () => {
      history = createHistory(blankDocument(history.present.name));
      selectedId = null;
      showGallery = false;
      render();
    });
    blank.append(start);
    grid.append(blank);
    box.append(grid);
    return box;
  }

  function toolbox(): HTMLElement {
    const pane = el("div", { class: "sod-pane left" });
    pane.append(el("p", { class: "sod-label" }, "BLOCKS"));
    const palette = el("div", { class: "sod-palette" });
    for (const item of PALETTE) {
      const btn = el("button", { class: "sod-tool", type: "button", draggable: "true", "aria-label": `Add ${item.label}` });
      const grip = icon("grip", 14);
      grip.classList.add("sod-drag");
      btn.append(grip, icon(item.type, 22), el("span", {}, item.label));
      btn.addEventListener("click", () => {
        const block = createBlock(item.type);
        selectedId = block.id;
        mobilePane = "canvas";
        setTree(insertBlock(tree(), block));
      });
      btn.addEventListener("dragstart", (event) => {
        event.dataTransfer?.setData("text/plain", item.type);
      });
      palette.append(btn);
    }
    pane.append(palette);
    pane.append(el("p", { class: "sod-label" }, "LAYERS"));
    if (!tree().length) pane.append(el("p", { class: "sod-note" }, "No blocks yet."));
    const addLayers = (blocks: Block[], nested: boolean) => {
      for (const block of blocks) {
        const layer = el("button", { class: `sod-layer${nested ? " nested" : ""}`, type: "button" });
        layer.append(icon(block.type), el("span", {}, block.type));
        layer.setAttribute("aria-selected", selectedId === block.id ? "true" : "false");
        layer.addEventListener("click", () => {
          selectedId = block.id;
          render();
        });
        pane.append(layer);
        if (block.type === "columns") {
          addLayers(block.columns[0], true);
          addLayers(block.columns[1], true);
        }
      }
    };
    addLayers(tree(), false);
    return pane;
  }

  function canvas(): HTMLElement {
    const pane = el("div", { class: `sod-canvas${preview === "dark" ? " dark-stage" : ""}` });
    const sim = preview === "outlook-desktop"
      ? "Outlook desktop simulation. Tables and fixed widths only."
      : preview === "dark"
        ? "Dark mode simulation. Table, text, and logo plate are remapped. This is not a real client."
        : `${preview.replace("-", " ")} simulation.`;
    pane.append(el("p", { class: "sod-note" }, sim));
    const stage = el("div", { class: "sod-stage" });
    const mail = el("div", { class: `sod-mail${preview === "mobile" ? " mobile" : ""}${preview === "dark" ? " dark" : ""}` });
    const chrome = el("div", { class: "sod-mail-bar" });
    chrome.append(el("span", { class: "sod-mail-dot" }), el("span", { class: "sod-mail-dot" }), el("span", { class: "sod-mail-dot" }), el("span", { class: "sod-mail-title" }, "Message"));
    const body = el("div", { class: "sod-mail-body" });
    body.append(el("div", { class: "sod-note" }, "To: partner@external.example · Subject: Q1 plan"));
    const drop = el("div", { class: "sod-drop" });
    drop.addEventListener("dragover", (event) => {
      event.preventDefault();
      drop.classList.add("over");
    });
    drop.addEventListener("dragleave", () => drop.classList.remove("over"));
    drop.addEventListener("drop", (event) => {
      event.preventDefault();
      drop.classList.remove("over");
      applyDrop(tree().length, event);
    });
    if (!tree().length) {
      drop.append(el("div", { class: "sod-empty" }, "Drop a block here, or choose one from the palette."));
    }
    drop.append(slot(0));
    tree().forEach((block, index) => {
      drop.append(blockRow(block));
      drop.append(slot(index + 1));
    });
    body.append(drop);
    mail.append(chrome, body);
    stage.append(mail);
    pane.append(stage);
    const html = renderHtml(history.present, { person, brand, variant });
    const warnings = checkDeliverability(history.present, html, brand);
    if (warnings.length) {
      pane.append(el("span", { class: "sod-badge warn" }, `${warnings.length} deliverability warnings`));
    }
    return pane;
  }

  function slot(index: number): HTMLElement {
    const node = el("div", { class: "sod-slot", "data-index": String(index), "aria-hidden": "true" });
    node.addEventListener("dragover", (event) => {
      event.preventDefault();
      event.stopPropagation();
      node.classList.add("active");
    });
    node.addEventListener("dragleave", () => node.classList.remove("active"));
    node.addEventListener("drop", (event) => {
      event.preventDefault();
      event.stopPropagation();
      node.classList.remove("active");
      applyDrop(index, event);
    });
    return node;
  }

  function applyDrop(index: number, event: DragEvent): void {
    const moving = event.dataTransfer?.getData("text/block-id") ?? "";
    const incoming = event.dataTransfer?.getData("text/plain") ?? "";
    if (moving) {
      setTree(moveBlock(tree(), moving, index));
      return;
    }
    if (PALETTE.some((item) => item.type === incoming)) {
      const created = createBlock(incoming as BlockType);
      selectedId = created.id;
      setTree(insertBlock(tree(), created, index));
    }
  }

  function blockRow(block: Block): HTMLElement {
    const row = el("div", {
      class: `sod-block${selectedId === block.id ? " selected" : ""}`,
      tabindex: "0",
      role: "button",
      "aria-pressed": selectedId === block.id ? "true" : "false",
    });
    const handle = el("button", {
      class: "sod-handle",
      type: "button",
      draggable: "true",
      "aria-label": `Reorder ${block.type}`,
    });
    handle.append(icon("grip"));
    handle.addEventListener("dragstart", (event) => {
      event.dataTransfer?.setData("text/block-id", block.id);
      event.dataTransfer?.setData("text/plain", block.id);
    });
    const body = el("div", { class: "sod-block-body" });
    if (block.type === "columns") {
      const cols = el("div", { class: "sod-columns" });
      for (const column of block.columns) {
        const col = el("div", { class: "sod-col" });
        if (!column.length) col.append(el("div", { class: "sod-empty" }, "Empty column"));
        for (const child of column) col.append(blockRow(child));
        cols.append(col);
      }
      body.append(cols);
    } else {
      body.innerHTML = renderBlocks([block], person, brand, appearance());
    }
    row.append(handle, body);
    row.addEventListener("click", (event) => {
      event.stopPropagation();
      selectedId = block.id;
      render();
    });
    row.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        selectedId = block.id;
        render();
      }
    });
    if (block.type === "text" || block.type === "legal") {
      row.addEventListener("dblclick", () => {
        const next = window.prompt("Edit text. Use {{field}} tokens.", block.content);
        if (next === null) return;
        setTree(updateBlock(tree(), block.id, { content: next }));
      });
    }
    const mini = el("div", { class: "sod-mini", role: "toolbar", "aria-label": `${block.type} actions` });
    const action = (label: string, name: "up" | "down" | "copy" | "trash", run: () => void, key?: string) => {
      const btn = el("button", { type: "button", "aria-label": label, "data-hint": label });
      if (key) btn.setAttribute("data-key", key);
      btn.append(icon(name));
      btn.addEventListener("click", (event) => {
        event.stopPropagation();
        run();
      });
      return btn;
    };
    mini.append(
      action("Move up", "up", () => {
        const index = siblingIndex(tree(), block.id);
        setTree(moveBlock(tree(), block.id, Math.max(0, index - 1)));
      }),
      action("Move down", "down", () => {
        const index = siblingIndex(tree(), block.id);
        setTree(moveBlock(tree(), block.id, index + 2));
      }),
      action("Duplicate", "copy", () => {
        setTree(duplicateBlock(tree(), block.id));
      }),
      action("Delete", "trash", () => {
        selectedId = null;
        setTree(removeBlock(tree(), block.id));
      }, "Del"),
    );
    row.append(mini);
    return row;
  }

  function inspector(): HTMLElement {
    const pane = el("div", { class: "sod-pane right" });
    const html = renderHtml(history.present, { person, brand, variant });
    const warnings = checkDeliverability(history.present, html, brand);
    if (showChecks) {
      pane.append(el("p", { class: "sod-label" }, "DELIVERABILITY"));
      if (!warnings.length) pane.append(el("p", { class: "sod-note" }, "No warnings."));
      for (const warning of warnings) {
        const box = el("div", { class: "sod-warn" });
        box.append(el("div", {}, warning.message));
        if (warning.blockId) {
          box.addEventListener("click", () => {
            selectedId = warning.blockId;
            showChecks = false;
            render();
          });
        }
        pane.append(box);
      }
      return pane;
    }
    const selected = selectedId ? findBlock(tree(), selectedId) : null;
    pane.append(el("p", { class: "sod-label" }, selected ? `INSPECTOR · ${selected.type.toUpperCase()}` : "INSPECTOR"));
    if (!selected) {
      pane.append(el("p", { class: "sod-note" }, "Select a block to edit brand styles and fields."));
      return pane;
    }
    const styleSection = el("div", { class: "sod-section" });
    styleSection.append(el("p", { class: "sod-label" }, "STYLE"));
    const swatches = el("div", { class: "sod-swatches", role: "group", "aria-label": "Color" });
    const swatchColor: Record<Block["style"]["color"], string> = {
      primary: brand.primary,
      accent: brand.accent,
      ink: brand.ink,
      muted: brand.muted,
    };
    for (const value of ["primary", "accent", "ink", "muted"] as const) {
      const swatch = el("button", {
        class: "sod-swatch",
        type: "button",
        "aria-label": value,
        "aria-pressed": selected.style.color === value ? "true" : "false",
      });
      swatch.style.background = swatchColor[value];
      swatch.addEventListener("click", () => {
        setTree(updateBlock(tree(), selected.id, { style: { ...selected.style, color: value } }));
      });
      swatches.append(swatch);
    }
    styleSection.append(field("Color", swatches));
    styleSection.append(field("Font", segment(["brand", "arial", "georgia"], selected.style.font, (value) => {
      setTree(updateBlock(tree(), selected.id, { style: { ...selected.style, font: value } }));
    })));
    styleSection.append(field("Align", segment(["left", "center", "right"], selected.style.align, (value) => {
      setTree(updateBlock(tree(), selected.id, { style: { ...selected.style, align: value } }));
    })));
    pane.append(styleSection);
    const spaceSection = el("div", { class: "sod-section" });
    spaceSection.append(el("p", { class: "sod-label" }, "SPACING"));
    spaceSection.append(sliderField("Spacing", selected.style.paddingY, 0, 16, (value) => {
      setTree(updateBlock(tree(), selected.id, { style: { ...selected.style, paddingY: value } }));
    }));
    if (selected.type === "logo") {
      spaceSection.append(sliderField("Width", selected.width, 40, 240, (value) => {
        setTree(updateBlock(tree(), selected.id, { width: value }));
      }));
    }
    if (selected.type === "photo") {
      spaceSection.append(sliderField("Size", selected.size, 32, 120, (value) => {
        setTree(updateBlock(tree(), selected.id, { size: value }));
      }));
    }
    pane.append(spaceSection);
    if (selected.type === "text" || selected.type === "legal") {
      const content = el("div", { class: "sod-section" });
      content.append(el("p", { class: "sod-label" }, "CONTENT"));
      const area = el("textarea");
      area.value = selected.content;
      area.rows = 4;
      area.addEventListener("change", () => {
        setTree(updateBlock(tree(), selected.id, { content: area.value }));
      });
      content.append(field("Text", area));
      const tokens = el("div", { class: "sod-tokens" });
      for (const token of FIELD_TOKENS) {
        const chip = el("button", { class: "sod-token", type: "button" }, `{{${token.key}}}`);
        chip.addEventListener("click", () => {
          setTree(updateBlock(tree(), selected.id, { content: `${selected.content}{{${token.key}}}` }));
        });
        tokens.append(chip);
      }
      content.append(el("p", { class: "sod-label" }, "INSERT FIELD"), tokens);
      pane.append(content);
    }
    return pane;
  }

  function segment<T extends string>(values: readonly T[], current: T, onPick: (value: T) => void): HTMLElement {
    const group = el("div", { class: "sod-seg", role: "group" });
    for (const value of values) {
      const btn = el("button", { type: "button" }, value);
      btn.setAttribute("aria-pressed", current === value ? "true" : "false");
      btn.addEventListener("click", () => onPick(value));
      group.append(btn);
    }
    return group;
  }

  function sliderField(label: string, value: number, min: number, max: number, onChange: (value: number) => void): HTMLElement {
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

  function field(label: string, control: HTMLElement): HTMLElement {
    const wrapField = el("div", { class: "sod-field" });
    wrapField.append(el("span", {}, label), control);
    if (!control.getAttribute("aria-label") && (control instanceof HTMLInputElement || control instanceof HTMLTextAreaElement || control instanceof HTMLSelectElement)) {
      control.setAttribute("aria-label", label);
    }
    return wrapField;
  }

  function historyView(): HTMLElement {
    const box = el("div", { class: "sod-history" });
    const list = el("div", { class: "sod-pane left" });
    list.append(el("p", { class: "sod-label" }, "VERSION HISTORY"));
    for (const version of versions) {
      const btn = el("button", { class: "sod-layer", type: "button" }, `${version.label} · ${version.savedAt.slice(0, 16)}`);
      btn.addEventListener("click", () => {
        history = createHistory(version.document);
        showHistory = false;
        render();
      });
      list.append(btn);
    }
    const detail = el("div", { class: "sod-canvas" });
    detail.append(el("p", { class: "sod-note" }, "Restore loads a snapshot as the current draft. Save to keep it."));
    const back = el("button", { class: "sod-btn", type: "button" }, "Back to editor");
    back.addEventListener("click", () => {
      showHistory = false;
      render();
    });
    detail.append(back);
    box.append(list, detail);
    return box;
  }

  const onKey = (event: KeyboardEvent) => {
    if (isTypingTarget(event.target)) return;
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z" && event.shiftKey) {
      event.preventDefault();
      history = redo(history);
      render();
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
      event.preventDefault();
      history = undo(history);
      render();
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
      event.preventDefault();
      versions = [snapshotVersion(history.present, "Saved"), ...versions];
      options.onSave?.(serializeDocument(history.present));
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "y") {
      event.preventDefault();
      history = redo(history);
      render();
      return;
    }
    if ((event.key === "Delete" || event.key === "Backspace") && selectedId) {
      event.preventDefault();
      const id = selectedId;
      selectedId = null;
      setTree(removeBlock(tree(), id));
      return;
    }
    if (event.key === "Escape") {
      selectedId = null;
      showChecks = false;
      render();
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      const blocks = tree();
      if (!blocks.length) return;
      event.preventDefault();
      const index = Math.max(0, blocks.findIndex((block) => block.id === selectedId));
      const next = event.key === "ArrowDown" ? Math.min(blocks.length - 1, index + 1) : Math.max(0, index - 1);
      selectedId = blocks[next]?.id ?? null;
      render();
    }
  };
  const onResize = () => fitEditorPreviews(wrap);
  window.addEventListener("keydown", onKey);
  window.addEventListener("resize", onResize);
  render();

  return {
    load(input: unknown) {
      history = createHistory(parseDocument(input));
      showGallery = false;
      render();
    },
    save() {
      return serializeDocument(history.present);
    },
    renderHtml(nextVariant = variant) {
      return renderHtml(history.present, { person, brand, variant: nextVariant });
    },
    destroy() {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      root.replaceChildren();
    },
  };
}
