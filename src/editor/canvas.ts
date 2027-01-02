import { rowFromBlocks } from "../model/layout.ts";
import { DEFAULT_SIGNATURE_WIDTH } from "../model/types.ts";
import type { Block, BrandKit, DarkModeColors, DropTarget, LayoutRow, Person, RenderAppearance } from "../model/types.ts";
import { columnPixelWidths, renderRows } from "../render/html.ts";
import { el } from "./dom.ts";
import { collectDropHits, resolveDropHit, type DropGuide } from "./dropHit.ts";
import { icon } from "./icons.ts";
import { isHexColor } from "../model/style.ts";
import { bindPointerDrag, clearDesignerDrag } from "./pointerDrag.ts";
import { fillTokenEditor, readTokenEditor } from "./tokenChips.ts";
import { DEFAULT_ZOOM, ZOOM_LEVELS, zoomClass, type ZoomLevel } from "./zoom.ts";

export type CanvasActions = {
  selectBlock: (id: string | null, additive?: boolean) => void;
  selectRow: (id: string) => void;
  selectColumn: (id: string) => void;
  draftText: (id: string, content: string) => void;
  commitText: (id: string, content: string) => void;
  drop: (payload: string, target: DropTarget) => void;
  moveBlock: (id: string, delta: number) => void;
  shiftColumn: (id: string, delta: number) => void;
  duplicate: (id: string) => void;
  remove: (id: string) => void;
  resize: (rowId: string, widths: number[]) => void;
  patchStyle: (id: string, patch: Partial<Block["style"]>) => void;
  setZoom?: (zoom: ZoomLevel) => void;
};

export type CanvasState = {
  rows: LayoutRow[];
  selectedId: string | null;
  selectedIds?: string[];
  selectedRowId: string | null;
  selectedColumnId: string | null;
  person: Person;
  brand: BrandKit;
  appearance: RenderAppearance;
  mobile: boolean;
  reply: boolean;
  darkMode: DarkModeColors;
  zoom?: ZoomLevel;
  showFields?: boolean;
  warnDarkLogo?: boolean;
  samplePerson?: boolean;
  signatureWidth?: number;
  showMailChrome?: boolean;
};

function payloadOf(event: DragEvent): string {
  return event.dataTransfer?.getData("text/plain") ?? "";
}

const warmedImages = new Map<string, HTMLImageElement>();

function warmImage(src: string): HTMLImageElement {
  const existing = warmedImages.get(src);
  if (existing) return existing;
  const image = new Image();
  image.decoding = "sync";
  image.src = src;
  warmedImages.set(src, image);
  return image;
}

function keepImages(root: HTMLElement): void {
  for (const img of Array.from(root.querySelectorAll("img"))) {
    const src = img.getAttribute("src");
    if (!src) continue;
    const warm = warmImage(src);
    img.decoding = "sync";
    img.loading = "eager";
    if (!warm.complete || warm.naturalWidth === 0) continue;
    const stable = warm.cloneNode(true) as HTMLImageElement;
    for (const attr of Array.from(img.attributes)) stable.setAttribute(attr.name, attr.value);
    stable.decoding = "sync";
    stable.loading = "eager";
    img.replaceWith(stable);
  }
}

function dropAlreadyHandled(node: HTMLElement): boolean {
  const root = node.closest(".sod-root");
  return root instanceof HTMLElement && (root.dataset.pointerDrop === "1" || root.dataset.htmlDrop === "1");
}

function markHtmlDrop(node: HTMLElement): void {
  const root = node.closest(".sod-root");
  if (!(root instanceof HTMLElement)) return;
  root.dataset.htmlDrop = "1";
  window.setTimeout(() => {
    delete root.dataset.htmlDrop;
  }, 300);
}

function markDrop(node: HTMLElement, target: DropTarget, actions: CanvasActions): void {
  node.addEventListener("dragover", (event) => {
    event.preventDefault();
    event.stopPropagation();
    node.classList.add("is-over");
  });
  node.addEventListener("dragleave", () => node.classList.remove("is-over"));
  node.addEventListener("drop", (event) => {
    event.preventDefault();
    event.stopPropagation();
    node.classList.remove("is-over");
    if (dropAlreadyHandled(node)) {
      clearDesignerDrag(node.closest(".sod-root"));
      return;
    }
    const payload = payloadOf(event);
    markHtmlDrop(node);
    clearDesignerDrag(node.closest(".sod-root"));
    if (payload) actions.drop(payload, target);
  });
}

function insertion(label: string, target: DropTarget, actions: CanvasActions): HTMLElement {
  const zone = el("div", { class: "sod-insert", "aria-label": label });
  markDrop(zone, target, actions);
  return zone;
}

function landingGhost(guide: DropGuide): HTMLElement {
  return el("div", { class: `sod-land sod-land-${guide}`, "aria-hidden": "true" }, guideLabel(guide));
}

function clearLanding(drop: HTMLElement): void {
  for (const node of Array.from(drop.querySelectorAll(".sod-land"))) node.remove();
}

function placeLanding(drop: HTMLElement, hit: { target: DropTarget; guide: DropGuide }): void {
  clearLanding(drop);
  const ghost = landingGhost(hit.guide);
  if (hit.target.kind === "beside") {
    const block = drop.querySelector<HTMLElement>(`[data-block="${hit.target.blockId}"]`);
    if (!block) return;
    if (hit.target.side === "left") block.before(ghost);
    else block.after(ghost);
    return;
  }
  if (hit.target.kind === "stack") {
    const column = drop.querySelector<HTMLElement>(`[data-column="${hit.target.columnId}"]`);
    if (!column) return;
    const blocks = Array.from(column.querySelectorAll<HTMLElement>(":scope > .sod-block"));
    const anchor = blocks[hit.target.index];
    if (anchor) anchor.before(ghost);
    else column.append(ghost);
    return;
  }
  const rows = Array.from(drop.querySelectorAll<HTMLElement>(":scope > .sod-layout-row"));
  const anchor = rows[hit.target.index];
  if (anchor) anchor.before(ghost);
  else drop.append(ghost);
}

function guideLabel(guide: DropGuide): string {
  switch (guide) {
    case "left":
      return "Place left";
    case "right":
      return "Place right";
    case "above":
      return "Place above";
    case "below":
      return "Place below";
    case "into":
      return "Drop into column";
    case "row":
      return "New row";
    default: {
      const exhaustive: never = guide;
      return exhaustive;
    }
  }
}

function paintGuide(drop: HTMLElement, guide: DropGuide, rect: DOMRect | null): void {
  let overlay = drop.querySelector<HTMLElement>(".sod-drop-guide");
  if (!overlay) {
    overlay = el("div", { class: "sod-drop-guide", "aria-hidden": "true" });
    overlay.append(el("span", { class: "sod-drop-guide-label" }));
    drop.append(overlay);
  }
  overlay.dataset.guide = guide;
  overlay.hidden = false;
  const label = overlay.querySelector(".sod-drop-guide-label");
  if (label) label.textContent = guideLabel(guide);
  const host = drop.getBoundingClientRect();
  if (!rect) {
    overlay.style.left = "8px";
    overlay.style.top = "8px";
    overlay.style.width = `${Math.max(24, host.width - 16)}px`;
    overlay.style.height = "4px";
    return;
  }
  if (guide === "left" || guide === "right") {
    overlay.style.top = `${rect.top - host.top}px`;
    overlay.style.height = `${rect.height}px`;
    overlay.style.width = "4px";
    overlay.style.left = `${(guide === "left" ? rect.left : rect.right) - host.left - 2}px`;
    return;
  }
  overlay.style.left = `${rect.left - host.left}px`;
  overlay.style.width = `${rect.width}px`;
  overlay.style.height = guide === "into" ? `${rect.height}px` : "4px";
  if (guide === "above" || guide === "row") overlay.style.top = `${rect.top - host.top - 2}px`;
  else if (guide === "below") overlay.style.top = `${rect.bottom - host.top - 2}px`;
  else overlay.style.top = `${rect.top - host.top}px`;
}

function hideGuide(drop: HTMLElement): void {
  const overlay = drop.querySelector<HTMLElement>(".sod-drop-guide");
  if (overlay) overlay.hidden = true;
}

function hitFromEvent(drop: HTMLElement, event: DragEvent) {
  const hits = collectDropHits(drop);
  return resolveDropHit(event.clientX, event.clientY, hits.blocks, hits.columns, hits.rows);
}

export function renderCanvas(state: CanvasState, actions: CanvasActions): HTMLElement {
  const zoom = state.zoom ?? DEFAULT_ZOOM;
  const pane = el("div", {
    class: `sod-canvas${state.appearance === "dark" ? " dark-stage" : ""} ${zoomClass(state.mobile ? 100 : zoom)}`.trim(),
  });
  const width = state.mobile ? 360 : (state.signatureWidth ?? DEFAULT_SIGNATURE_WIDTH);
  const note = state.mobile
    ? "Mobile 360px layout. Zoom controls do not apply."
    : state.appearance === "dark"
      ? "Dark mode simulation. Table, text, and logo plate are remapped. This is not a real client."
      : "Outlook desktop simulation. Tables and fixed widths only.";
  const sample = state.samplePerson
    ? ` ${state.person.display_name || "Sample person"}${state.person.job_title ? ` · ${state.person.job_title}` : ""} · sample data.`
    : "";
  const scroll = el("div", { class: "sod-canvas-scroll" });
  scroll.append(el("p", { class: "sod-note sod-canvas-note" }, `${note}${sample}`));
  const stage = el("div", { class: "sod-stage" });
  const mail = el("div", { class: `sod-mail${state.mobile ? " mobile" : ""}${state.appearance === "dark" ? " dark" : ""}` });
  mail.style.width = `${width + 24}px`;
  mail.style.maxWidth = state.mobile ? "360px" : "none";
  const body = el("div", { class: "sod-mail-body" });
  if (state.showMailChrome) {
    const bar = el("div", { class: "sod-mail-bar" });
    bar.append(el("span", { class: "sod-mail-title" }, "Message"));
    bar.append(el("span", { class: "sod-mail-width" }, state.mobile ? "360px preview" : `Signature ${width}px`));
    mail.append(bar);
    body.append(el("p", { class: "sod-note sod-mail-meta" }, state.reply ? "To: partner@external.example · Subject: Re: Q1 plan" : "To: partner@external.example · Subject: Q1 plan"));
  }
  const drop = el("div", { class: "sod-drop" });
  drop.addEventListener("click", (event) => {
    if (event.target === drop) actions.selectBlock(null);
  });
  const selected = new Set(state.selectedIds ?? (state.selectedId ? [state.selectedId] : []));
  drop.addEventListener(
    "dragover",
    (event) => {
      event.preventDefault();
      pane.closest(".sod-root")?.classList.add("sod-dragging");
      const hit = hitFromEvent(drop, event);
      paintGuide(drop, hit.guide, hit.rect as DOMRect | null);
      placeLanding(drop, hit);
      drop.dataset.dropKind = hit.target.kind;
    },
    true,
  );
  drop.addEventListener("dragleave", (event) => {
    if (event.target === drop) {
      pane.closest(".sod-root")?.classList.remove("sod-dragging");
      hideGuide(drop);
      clearLanding(drop);
    }
  });
  drop.addEventListener(
    "drop",
    (event) => {
      const root = pane.closest(".sod-root");
      clearDesignerDrag(root);
      hideGuide(drop);
      clearLanding(drop);
      if (root instanceof HTMLElement && root.dataset.pointerDrop === "1") return;
      const payload = payloadOf(event);
      if (!payload) return;
      event.preventDefault();
      event.stopPropagation();
      if (root instanceof HTMLElement) {
        root.dataset.htmlDrop = "1";
        window.setTimeout(() => {
          delete root.dataset.htmlDrop;
        }, 300);
      }
      const hit = hitFromEvent(drop, event);
      actions.drop(payload, hit.target);
    },
    true,
  );
  const signatureEmpty = !state.rows.some((row) => row.columns.some((column) => column.blocks.length > 0));
  if (signatureEmpty) drop.classList.add("sod-drop-empty");
  drop.append(insertion("Insert row at start", { kind: "row", index: 0 }, actions));
  state.rows.forEach((row, rowIndex) => {
    drop.append(renderRow(row, rowIndex, state, actions, selected, signatureEmpty));
    drop.append(insertion("Insert row", { kind: "row", index: rowIndex + 1 }, actions));
  });
  if (!state.rows.length) drop.append(el("p", { class: "sod-empty" }, "Drop a block here to start the signature."));
  if (!signatureEmpty) {
    const end = el("div", { class: "sod-sig-end", "aria-hidden": "true" });
    end.append(el("span", {}, "Signature ends here"));
    drop.append(end);
  }
  const open = el(
    "div",
    { class: "sod-artboard-open" },
    signatureEmpty ? "Drop a block here to start the signature." : "Drop a block here to add a row",
  );
  markDrop(open, { kind: "row", index: state.rows.length }, actions);
  open.addEventListener("click", (event) => {
    if (event.target === open) actions.selectBlock(null);
  });
  drop.append(open);
  body.append(drop);
  mail.append(body);
  if (state.selectedId) {
    const block = state.rows.flatMap((row) => row.columns.flatMap((column) => column.blocks)).find((item) => item.id === state.selectedId);
    const host = block ? drop.querySelector<HTMLElement>(`[data-block="${block.id}"]`) : null;
    if (block && host) host.append(selectionBar(block, actions));
  }
  stage.append(mail);
  const sizer = el("div", { class: "sod-stage-sizer" });
  sizer.append(stage);
  scroll.append(sizer);
  pane.append(scroll);
  if (!state.mobile && actions.setZoom) {
    const zoomBar = el("div", { class: "sod-zoom-float sod-tab-track", role: "group", "aria-label": "Canvas zoom" });
    zoomBar.append(el("span", { class: "sod-zoom-label" }, "Zoom"));
    for (const level of [...ZOOM_LEVELS, "fit"] as ZoomLevel[]) {
      const label = level === "fit" ? "Fit" : `${level}%`;
      const btn = el("button", { class: "sod-tab", type: "button" }, label);
      btn.setAttribute("aria-pressed", zoom === level ? "true" : "false");
      btn.addEventListener("click", () => actions.setZoom?.(level));
      zoomBar.append(btn);
    }
    pane.append(zoomBar);
  }
  return pane;
}

function renderRow(
  row: LayoutRow,
  rowIndex: number,
  state: CanvasState,
  actions: CanvasActions,
  selected: Set<string>,
  signatureEmpty = false,
): HTMLElement {
  const hasBg = isHexColor(row.background);
  const wrap = el("div", {
    class: `sod-layout-row${state.selectedRowId === row.id ? " selected" : ""}${hasBg ? " has-bg" : ""}`,
    "data-row": row.id,
  });
  if (hasBg) wrap.style.background = row.background;
  const chrome = el("button", {
    class: "sod-row-handle",
    type: "button",
    draggable: "true",
    "aria-label": `Select row ${rowIndex + 1}`,
    "data-hint": "Drag to reorder row",
  }, `Row ${rowIndex + 1}`);
  chrome.addEventListener("click", () => actions.selectRow(row.id));
  chrome.addEventListener("dragstart", (event) => {
    event.dataTransfer?.setData("text/plain", `row:${row.id}`);
    wrap.closest(".sod-root")?.classList.add("sod-dragging");
  });
  chrome.addEventListener("dragend", () => clearDesignerDrag(wrap.closest(".sod-root")));
  const cols = el("div", { class: "sod-layout-cols" });
  const gap = Math.max(0, row.gap);
  const signatureWidth = state.mobile ? 360 : (state.signatureWidth ?? DEFAULT_SIGNATURE_WIDTH);
  const widths = columnPixelWidths(row, signatureWidth);
  if (state.mobile) {
    cols.style.gridTemplateColumns = "1fr";
    cols.style.gap = "8px";
  } else {
    cols.style.gridTemplateColumns = row.columns.map((column) => (column.width <= 4 ? "2px" : `${column.width}fr`)).join(` ${gap}px `);
  }
  cols.style.alignItems = row.valign === "middle" ? "center" : row.valign === "bottom" ? "end" : "start";
  row.columns.forEach((column, columnIndex) => {
    const col = el("div", {
      class: `sod-layout-col${state.selectedColumnId === column.id ? " selected" : ""}`,
      "data-column": column.id,
    });
    if (isHexColor(column.background)) col.style.background = column.background;
    if (column.borderWidth > 0 && isHexColor(column.borderColor)) {
      col.style.boxShadow = `inset 0 0 0 ${column.borderWidth}px ${column.borderColor}`;
    }
    col.addEventListener("click", (event) => {
      if (event.target === col) actions.selectColumn(column.id);
    });
    markDrop(col, { kind: "stack", columnId: column.id, index: column.blocks.length }, actions);
    if (column.width <= 4 && isHexColor(column.background)) {
      if (state.mobile) return;
      col.classList.add("sod-rule-col");
      cols.append(col);
      if (columnIndex < row.columns.length - 1) cols.append(divider(row, columnIndex, cols, actions));
      return;
    }
    const columnWidth = state.mobile ? signatureWidth : (widths[columnIndex] ?? signatureWidth);
    col.append(insertion("Drop at start of column", { kind: "stack", columnId: column.id, index: 0 }, actions));
    column.blocks.forEach((block, blockIndex) => {
      col.append(renderBlock(block, state, actions, selected.has(block.id), columnWidth));
      col.append(insertion("Drop in column", { kind: "stack", columnId: column.id, index: blockIndex + 1 }, actions));
    });
    if (!column.blocks.length && !signatureEmpty) {
      const empty = el("div", { class: "sod-col-empty" }, "Drop here");
      markDrop(empty, { kind: "stack", columnId: column.id, index: 0 }, actions);
      col.append(empty);
    }
    cols.append(col);
    if (columnIndex < row.columns.length - 1) cols.append(divider(row, columnIndex, cols, actions));
  });
  wrap.append(chrome, cols);
  return wrap;
}

function divider(row: LayoutRow, index: number, cols: HTMLElement, actions: CanvasActions): HTMLElement {
  const handle = el("button", { class: "sod-split", type: "button", "aria-label": "Drag to resize columns" });
  handle.style.width = `${Math.max(8, row.gap)}px`;
  handle.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const widths = row.columns.map((column) => column.width);
    const step = event.key === "ArrowLeft" ? -4 : 4;
    widths[index] = (widths[index] ?? 50) + step;
    widths[index + 1] = (widths[index + 1] ?? 50) - step;
    actions.resize(row.id, widths);
  });
  handle.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    const startX = event.clientX;
    const widths = row.columns.map((column) => column.width);
    let next = [...widths];
    const move = (moveEvent: PointerEvent) => {
      const delta = ((moveEvent.clientX - startX) / Math.max(1, cols.clientWidth)) * 100;
      next = [...widths];
      const left = next[index] ?? 50;
      const right = next[index + 1] ?? 50;
      next[index] = left + delta;
      next[index + 1] = right - delta;
      cols.style.gridTemplateColumns = next.map((width) => `${Math.max(2, width)}fr`).join(` ${Math.max(0, row.gap)}px `);
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      actions.resize(row.id, next);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  });
  return handle;
}

function renderBlock(block: Block, state: CanvasState, actions: CanvasActions, selected: boolean, columnWidth: number): HTMLElement {
  const editing = selected && state.selectedId === block.id && (block.type === "text" || block.type === "legal");
  const media = block.type === "logo" || block.type === "photo";
  const card = el("div", {
    class: `sod-block${selected ? " selected" : ""}${media ? " sod-media" : ""}`,
    draggable: editing ? "false" : "true",
    tabindex: "0",
    "data-block": block.id,
    "data-type": block.type,
    "data-align": block.style.align,
  });
  card.addEventListener("dragstart", (event) => {
    event.dataTransfer?.setData("text/plain", `block:${block.id}`);
    card.classList.add("dragging");
    card.closest(".sod-root")?.classList.add("sod-dragging");
    window.getSelection()?.removeAllRanges();
  });
  card.addEventListener("dragend", () => {
    card.classList.remove("dragging");
    clearDesignerDrag(card.closest(".sod-root"));
    window.getSelection()?.removeAllRanges();
  });
  if (!editing) {
    bindPointerDrag(card, `block:${block.id}`, block.type, null, actions.drop);
  }
  card.setAttribute("role", "button");
  card.setAttribute("aria-label", `${block.type} block`);
  card.setAttribute("aria-pressed", selected ? "true" : "false");
  card.addEventListener("click", (event) => {
    event.stopPropagation();
    const target = event.target;
    if (target instanceof HTMLElement && target.closest("a") && !target.closest(".sod-add-logo")) event.preventDefault();
    actions.selectBlock(block.id, event.shiftKey || event.metaKey || event.ctrlKey);
  });
  card.addEventListener("keydown", (event) => {
    if (event.target !== card) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      actions.selectBlock(block.id);
    }
  });
  const besideLeft = el("div", { class: "sod-beside left", "aria-label": "Drop to the left" });
  const besideRight = el("div", { class: "sod-beside right", "aria-label": "Drop to the right" });
  markDrop(besideLeft, { kind: "beside", blockId: block.id, side: "left" }, actions);
  markDrop(besideRight, { kind: "beside", blockId: block.id, side: "right" }, actions);
  const body = el("div", { class: "sod-block-body" });
  if (block.type === "logo" && !state.brand.logoUrl) {
    const add = el("a", { class: "sod-add-logo", href: "#assets" }, "Add logo");
    add.addEventListener("click", (event) => event.stopPropagation());
    body.append(add);
  } else if (editing) {
    const edit = el("div", { class: "sod-inline", contenteditable: "true", role: "textbox", "aria-label": "Edit text" });
    fillTokenEditor(edit, block.content);
    edit.style.textAlign = block.style.align;
    const publish = () => actions.draftText(block.id, readTokenEditor(edit));
    edit.addEventListener("click", (event) => event.stopPropagation());
    edit.addEventListener("input", publish);
    edit.addEventListener("paste", (event) => {
      event.preventDefault();
      const text = event.clipboardData?.getData("text/plain") ?? "";
      const selection = window.getSelection();
      if (!selection || selection.rangeCount === 0) {
        edit.append(document.createTextNode(text));
      } else {
        selection.deleteFromDocument();
        selection.getRangeAt(0).insertNode(document.createTextNode(text));
        selection.collapseToEnd();
      }
      publish();
    });
    edit.addEventListener("blur", () => actions.commitText(block.id, readTokenEditor(edit)));
    body.append(edit);
  } else {
    body.innerHTML = renderRows([rowFromBlocks([block])], {
      person: state.person,
      brand: state.brand,
      variant: state.reply ? "reply" : "newMessage",
      appearance: state.appearance,
      mobile: state.mobile,
      darkMode: state.darkMode,
      width: Math.max(40, columnWidth),
      columnPreview: true,
    });
    keepImages(body);
  }
  if (block.type === "logo" && state.warnDarkLogo) {
    body.append(
      el("span", {
        class: "sod-logo-warn",
        title: "This logo may fade on dark backgrounds",
        "aria-label": "Logo contrast hint",
      }),
    );
  }
  if (block.type === "logo" && !block.alt.trim() && !state.brand.company.trim()) {
    body.append(
      el("span", {
        class: "sod-logo-hint",
        title: "Add alt text for this logo",
        "aria-label": "Missing alt text",
      }),
    );
  }
  card.append(besideLeft, body, besideRight);
  return card;
}

function selectionBar(block: Block, actions: CanvasActions): HTMLElement {
  const mini = el("div", { class: "sod-mini", role: "toolbar", "aria-label": `${block.type} actions` });
  const action = (label: string, name: "up" | "down" | "copy" | "trash", run: () => void, key?: string) => {
    const btn = el("button", { type: "button", "aria-label": label, "data-hint": label });
    if (key) btn.setAttribute("data-key", key);
    btn.append(icon(name, 14));
    btn.addEventListener("click", (event) => {
      event.stopPropagation();
      run();
    });
    return btn;
  };
  mini.append(
    action("Move up", "up", () => actions.moveBlock(block.id, -1), "Alt+↑"),
    action("Move down", "down", () => actions.moveBlock(block.id, 1), "Alt+↓"),
    action("Duplicate", "copy", () => actions.duplicate(block.id), "⌘D"),
    action("Delete", "trash", () => actions.remove(block.id), "Del"),
  );
  if (block.type === "text" || block.type === "legal") {
    const bold = el("button", { type: "button", "aria-label": "Toggle bold", "data-hint": "Bold" }, "B");
    bold.addEventListener("click", (event) => {
      event.stopPropagation();
      actions.patchStyle(block.id, { bold: !block.style.bold, fontWeight: block.style.bold ? 400 : 700 });
    });
    mini.prepend(bold);
  }
  return mini;
}
