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
      return;
    }
    if (showHistory) {
      wrap.append(historyView());
      return;
    }
    wrap.append(mobileTabs());
    const grid = el("div", { class: "sod-grid", "data-pane": mobilePane });
    grid.append(toolbox(), canvas(), inspector());
    wrap.append(grid);
  }

  function topBar(): HTMLElement {
    const bar = el("div", { class: "sod-top" });
    const title = el("h2", {}, history.present.name);
    const actions = el("div", { class: "sod-actions" });
    const undoBtn = el("button", { class: "sod-btn", type: "button", "aria-label": "Undo" }, "Undo");
    undoBtn.disabled = history.past.length === 0;
    undoBtn.addEventListener("click", () => {
      history = undo(history);
      render();
    });
    const redoBtn = el("button", { class: "sod-btn", type: "button", "aria-label": "Redo" }, "Redo");
    redoBtn.disabled = history.future.length === 0;
    redoBtn.addEventListener("click", () => {
      history = redo(history);
      render();
    });
    const histBtn = el("button", { class: "sod-btn", type: "button" }, "History");
    histBtn.addEventListener("click", () => {
      showHistory = !showHistory;
      showGallery = false;
      render();
    });
    const checksBtn = el("button", { class: "sod-btn", type: "button" }, "Deliverability");
    checksBtn.addEventListener("click", () => {
      showChecks = !showChecks;
      mobilePane = "style";
      render();
    });
    const saveBtn = el("button", { class: "sod-btn primary", type: "button" }, "Save");
    saveBtn.addEventListener("click", () => {
      versions = [snapshotVersion(history.present, "Saved"), ...versions];
      options.onSave?.(serializeDocument(history.present));
    });
    const closeBtn = el("button", { class: "sod-btn", type: "button" }, "Close");
    closeBtn.addEventListener("click", () => options.onClose?.());
    actions.append(undoBtn, redoBtn, histBtn, checksBtn, saveBtn, closeBtn);
    bar.append(title, actions);
    return bar;
  }

  function previewBar(): HTMLElement {
    const bar = el("div", { class: "sod-bar" });
    const left = el("div", { class: "sod-tabs" });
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
    const right = el("div", { class: "sod-tabs" });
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
    const bar = el("div", { class: "sod-mobile-tabs", role: "tablist" });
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
      btn.append(icon(item.type), el("span", {}, item.label));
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
    const pane = el("div", { class: "sod-canvas" });
    const sim = preview === "outlook-desktop"
      ? "Outlook desktop simulation. Tables and fixed widths only."
      : preview === "dark"
        ? "Dark mode simulation. Table, text, and logo plate are remapped. This is not a real client."
        : `${preview.replace("-", " ")} simulation.`;
    pane.append(el("p", { class: "sod-note" }, sim));
    const mail = el("div", { class: `sod-mail${preview === "mobile" ? " mobile" : ""}${preview === "dark" ? " dark" : ""}` });
    mail.append(el("div", { class: "sod-note" }, "To: partner@external.example · Subject: Q1 plan"));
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
    mail.append(drop);
    pane.append(mail);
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
    const action = (label: string, name: "up" | "down" | "copy" | "trash", run: () => void) => {
      const btn = el("button", { type: "button", "aria-label": label, title: label });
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
      }),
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
    const color = el("select");
    for (const value of ["primary", "accent", "ink", "muted"]) {
      const opt = el("option", { value }, value);
      if (selected.style.color === value) opt.selected = true;
      color.append(opt);
    }
    color.addEventListener("change", () => {
      setTree(updateBlock(tree(), selected.id, { style: { ...selected.style, color: color.value as Block["style"]["color"] } }));
    });
    const font = el("select");
    for (const value of ["brand", "arial", "georgia"]) {
      const opt = el("option", { value }, value);
      if (selected.style.font === value) opt.selected = true;
      font.append(opt);
    }
    font.addEventListener("change", () => {
      setTree(updateBlock(tree(), selected.id, { style: { ...selected.style, font: font.value as Block["style"]["font"] } }));
    });
    pane.append(field("Color", color), field("Font", font));
    if (selected.type === "text" || selected.type === "legal") {
      const area = el("textarea");
      area.value = selected.content;
      area.rows = 4;
      area.addEventListener("change", () => {
        setTree(updateBlock(tree(), selected.id, { content: area.value }));
      });
      pane.append(field("Text", area));
      const tokens = el("div", { class: "sod-tokens" });
      for (const token of FIELD_TOKENS) {
        const chip = el("button", { class: "sod-token", type: "button" }, `{{${token.key}}}`);
        chip.addEventListener("click", () => {
          setTree(updateBlock(tree(), selected.id, { content: `${selected.content}{{${token.key}}}` }));
        });
        tokens.append(chip);
      }
      pane.append(el("p", { class: "sod-label" }, "INSERT FIELD"), tokens);
    }
    if (selected.type === "logo") {
      const width = el("input", { type: "number", min: "40", max: "240" });
      width.value = String(selected.width);
      width.addEventListener("change", () => {
        setTree(updateBlock(tree(), selected.id, { width: Math.min(240, Math.max(40, Number(width.value) || 52)) }));
      });
      pane.append(field("Width", width));
    }
    if (selected.type === "photo") {
      const size = el("input", { type: "number", min: "32", max: "120" });
      size.value = String(selected.size);
      size.addEventListener("change", () => {
        setTree(updateBlock(tree(), selected.id, { size: Math.min(120, Math.max(32, Number(size.value) || 64)) }));
      });
      pane.append(field("Size", size));
    }
    return pane;
  }

  function field(label: string, control: HTMLElement): HTMLElement {
    const wrapField = el("label", { class: "sod-field" });
    wrapField.append(el("span", {}, label), control);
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
  window.addEventListener("keydown", onKey);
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
      root.replaceChildren();
    },
  };
}
