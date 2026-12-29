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
  updateBlock,
  withTree,
} from "../model/ops.ts";
import { cloneDocument, parseDocument, serializeDocument } from "../model/parse.ts";
import { STARTERS, blankDocument } from "../model/starters.ts";
import { FIELD_TOKENS, SAMPLE_BRAND, SAMPLE_PERSON, mergeText } from "../model/tokens.ts";
import type {
  Block,
  BlockType,
  BrandKit,
  Person,
  RenderVariant,
  SignatureDocument,
} from "../model/types.ts";
import { renderHtml } from "../render/html.ts";
import { DESIGNER_CSS } from "./css.ts";

export type PreviewMode = "outlook-desktop" | "outlook-web" | "gmail" | "mobile" | "dark";

export type DesignerOptions = {
  document?: unknown;
  person?: Person;
  brand?: BrandKit;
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
  let showGallery = !options.document;
  let showHistory = false;
  let showChecks = false;

  const wrap = el("div", { class: "sod-root" });
  root.replaceChildren(wrap);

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
    const grid = el("div", { class: "sod-grid" });
    grid.append(toolbox(), canvas(), inspector());
    wrap.append(grid);
  }

  function topBar(): HTMLElement {
    const bar = el("div", { class: "sod-top" });
    const title = el("h2", {}, history.present.name);
    const actions = el("div", { class: "sod-actions" });
    const undoBtn = el("button", { class: "sod-btn", type: "button" }, "Undo");
    undoBtn.disabled = history.past.length === 0;
    undoBtn.addEventListener("click", () => {
      history = undo(history);
      render();
    });
    const redoBtn = el("button", { class: "sod-btn", type: "button" }, "Redo");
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
    const modes: [PreviewMode, string][] = [
      ["outlook-desktop", "Outlook desktop simulation"],
      ["outlook-web", "Outlook web simulation"],
      ["gmail", "Gmail simulation"],
      ["mobile", "Mobile simulation"],
      ["dark", "Dark mode simulation"],
    ];
    for (const [id, label] of modes) {
      const btn = el("button", { class: "sod-tab", type: "button" }, label);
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

  function gallery(): HTMLElement {
    const box = el("div");
    box.append(el("p", { class: "sod-note", style: "padding:12px 14px 0" }, "Choose an original starter layout. Thumbnails use the current brand kit."));
    const grid = el("div", { class: "sod-gallery" });
    for (const starter of STARTERS) {
      const card = el("div", { class: "sod-card" });
      card.append(el("h3", {}, starter.name), el("p", { class: "sod-note" }, starter.blurb));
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
    const blank = el("div", { class: "sod-card" });
    blank.append(el("h3", {}, "Start blank"), el("p", { class: "sod-note" }, "Empty canvas with a compact reply layout."));
    const start = el("button", { class: "sod-btn", type: "button" }, "Start blank");
    start.addEventListener("click", () => {
      history = createHistory(blankDocument(history.present.name));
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
    pane.append(el("p", { class: "sod-label" }, "BLOCKS · DRAG OR CLICK"));
    for (const item of PALETTE) {
      const btn = el("button", { class: "sod-tool", type: "button", draggable: "true" }, item.label);
      btn.addEventListener("click", () => {
        const block = createBlock(item.type);
        selectedId = block.id;
        setTree(insertBlock(tree(), block));
      });
      btn.addEventListener("dragstart", (event) => {
        event.dataTransfer?.setData("text/plain", item.type);
      });
      pane.append(btn);
    }
    pane.append(el("p", { class: "sod-label" }, "LAYERS"));
    for (const block of tree()) {
      const layer = el("button", { class: "sod-layer", type: "button" }, block.type);
      layer.setAttribute("aria-selected", selectedId === block.id ? "true" : "false");
      layer.addEventListener("click", () => {
        selectedId = block.id;
        render();
      });
      pane.append(layer);
    }
    return pane;
  }

  function canvas(): HTMLElement {
    const pane = el("div", { class: "sod-canvas" });
    const sim = preview === "outlook-desktop"
      ? "Outlook desktop simulation. Tables and fixed widths only."
      : preview === "dark"
        ? "Dark mode simulation. Colors are approximated, not a real client."
        : `${preview.replace("-", " ")} simulation.`;
    pane.append(el("p", { class: "sod-note" }, sim));
    const mail = el("div", { class: `sod-mail${preview === "mobile" ? " mobile" : ""}${preview === "dark" ? " dark" : ""}` });
    mail.append(el("div", { class: "sod-note" }, `To: partner@external.example · Subject: Q1 plan`));
    const drop = el("div", { class: "sod-drop" });
    drop.addEventListener("dragover", (event) => {
      event.preventDefault();
      drop.classList.add("over");
    });
    drop.addEventListener("dragleave", () => drop.classList.remove("over"));
    drop.addEventListener("drop", (event) => {
      event.preventDefault();
      drop.classList.remove("over");
      const type = event.dataTransfer?.getData("text/plain") ?? "";
      if (!PALETTE.some((item) => item.type === type)) return;
      const block = createBlock(type as BlockType);
      selectedId = block.id;
      setTree(insertBlock(tree(), block));
    });
    const html = renderHtml(history.present, { person, brand, variant });
    const previewHost = el("div");
    previewHost.innerHTML = html;
    drop.append(previewHost);
    for (const block of tree()) {
      const row = el("div", { class: `sod-block${selectedId === block.id ? " selected" : ""}` });
      row.draggable = true;
      row.addEventListener("click", () => {
        selectedId = block.id;
        render();
      });
      row.addEventListener("dragstart", (event) => {
        event.dataTransfer?.setData("text/block-id", block.id);
      });
      row.addEventListener("dragover", (event) => event.preventDefault());
      row.addEventListener("drop", (event) => {
        event.preventDefault();
        event.stopPropagation();
        const moving = event.dataTransfer?.getData("text/block-id");
        const incoming = event.dataTransfer?.getData("text/plain") ?? "";
        if (moving) {
          const to = tree().findIndex((item) => item.id === block.id);
          setTree(moveBlock(tree(), moving, to));
          return;
        }
        if (PALETTE.some((item) => item.type === incoming)) {
          const created = createBlock(incoming as BlockType);
          selectedId = created.id;
          const to = tree().findIndex((item) => item.id === block.id);
          setTree(insertBlock(tree(), created, to));
        }
      });
      const label = block.type === "text" || block.type === "legal"
        ? mergeText(block.content, person, brand)
        : block.type;
      row.append(el("div", {}, label || block.type));
      if (block.type === "text" || block.type === "legal") {
        row.addEventListener("dblclick", () => {
          const next = window.prompt("Edit text. Use {{field}} tokens.", block.content);
          if (next === null) return;
          setTree(updateBlock(tree(), block.id, { content: next }));
        });
      }
      const mini = el("div", { class: "sod-mini" });
      const up = el("button", { type: "button" }, "Up");
      up.addEventListener("click", (event) => {
        event.stopPropagation();
        const index = tree().findIndex((item) => item.id === block.id);
        setTree(moveBlock(tree(), block.id, Math.max(0, index - 1)));
      });
      const down = el("button", { type: "button" }, "Down");
      down.addEventListener("click", (event) => {
        event.stopPropagation();
        const index = tree().findIndex((item) => item.id === block.id);
        setTree(moveBlock(tree(), block.id, index + 1));
      });
      const dup = el("button", { type: "button" }, "Duplicate");
      dup.addEventListener("click", (event) => {
        event.stopPropagation();
        setTree(duplicateBlock(tree(), block.id));
      });
      const del = el("button", { type: "button" }, "Delete");
      del.addEventListener("click", (event) => {
        event.stopPropagation();
        selectedId = null;
        setTree(removeBlock(tree(), block.id));
      });
      mini.append(up, down, dup, del);
      row.append(mini);
      drop.append(row);
    }
    mail.append(drop);
    pane.append(mail);
    const warnings = checkDeliverability(history.present, html, brand);
    if (warnings.length) {
      pane.append(el("span", { class: "sod-badge warn" }, `${warnings.length} deliverability warnings`));
    }
    return pane;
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
        setTree(updateBlock(tree(), selected.id, { width: Number(width.value) }));
      });
      pane.append(field("Width", width));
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
    if (!(event.ctrlKey || event.metaKey)) return;
    if (event.key.toLowerCase() === "z" && event.shiftKey) {
      event.preventDefault();
      history = redo(history);
      render();
    } else if (event.key.toLowerCase() === "z") {
      event.preventDefault();
      history = undo(history);
      render();
    } else if (event.key.toLowerCase() === "y") {
      event.preventDefault();
      history = redo(history);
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
