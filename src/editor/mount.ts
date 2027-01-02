import {
  createHistory,
  pushHistory,
  redo,
  sampleVersionHistory,
  snapshotVersion,
  undo,
  type HistoryState,
  type VersionRecord,
} from "../model/history.ts";
import { defaultDarkModeColors } from "../model/darkMode.ts";
import { createColumn, createRow, findBlock, findColumn, findRow, firstBlockId } from "../model/layout.ts";
import {
  activeTree,
  addColumn,
  appendBlock,
  createBlock,
  insertBlock,
  duplicateBlock,
  duplicateBlocks,
  duplicateRow,
  moveBlock,
  moveBlockBy,
  moveRow,
  placeBlock,
  removeBlock,
  removeBlocks,
  removeRow,
  setColumnWidths,
  setRowPreset,
  shiftBlockColumn,
  updateBlock,
  updateColumn,
  updateRow,
  withTree,
} from "../model/ops.ts";
import { cloneDocument, parseDocument, serializeDocument } from "../model/parse.ts";
import { LAYOUT_PRESETS } from "../model/presets.ts";
import { STARTERS, starterById, starterPreview, type StarterCategory } from "../model/starters.ts";
import { fillTokenEditor } from "./tokenChips.ts";
import { FIELD_TOKENS, SAMPLE_BRAND, SAMPLE_PERSON } from "../model/tokens.ts";
import { DEFAULT_SIGNATURE_WIDTH, MAX_SIGNATURE_WIDTH, MIN_SIGNATURE_WIDTH } from "../model/types.ts";
import type { Block, BlockType, BrandKit, DarkModeColors, DropTarget, LayoutRow, Person, RenderVariant, SignatureDocument, WidthPreset } from "../model/types.ts";
import { renderHtml, renderRows } from "../render/html.ts";
import { renderCanvas } from "./canvas.ts";
import { bindPointerDrag, clearDesignerDrag } from "./pointerDrag.ts";
import { el, isTypingTarget } from "./dom.ts";
import { commitEdit, createEditSession, draftEdit } from "./editing.ts";
import { expandZoomScroll, fitFrame, fitMobileStage, fitStage, sizeArtboard } from "./fitPreview.ts";
import { zoomScale } from "./zoom.ts";
import { icon } from "./icons.ts";
import { renderDeliverabilityPanel } from "./deliverabilityPanel.ts";
import { renderInspector } from "./inspector.ts";
import { isPlaceholderName } from "./names.ts";
import { shortcutLabel } from "./platform.ts";
import { formatLocalTime } from "./time.ts";
import { readStoredZoom, storeZoom, type ZoomLevel } from "./zoom.ts";

export type ClientPreview = "outlook-desktop" | "outlook-web" | "mobile";
export type ThemePreview = "light" | "dark";
/** Legacy union kept for older hosts; prefer ClientPreview + ThemePreview. */
export type PreviewMode = ClientPreview | "gmail" | "dark";
export type MobilePane = "blocks" | "canvas" | "style";

export type DesignerOptions = {
  document?: unknown;
  person?: Person;
  brand?: BrandKit;
  startInGallery?: boolean;
  /** When true, the status badge opens as Published. Hosts should pass this after a successful save. */
  published?: boolean;
  onSave?: (json: string) => void;
  onClose?: () => void;
  /** Optional host action for returning to a classic form. Designer chrome uses onClose for ← Templates. */
  onClassic?: () => void;
  /** Optional host chrome appended at the end of the designer top bar (rebuilt each render). */
  topEnd?: () => HTMLElement;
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
  { type: "text", label: "Name & title" },
  { type: "contact", label: "Contact rows" },
  { type: "social", label: "Social icons" },
  { type: "banner", label: "Banner / CTA" },
  { type: "legal", label: "Legal text" },
  { type: "divider", label: "Divider" },
  { type: "spacer", label: "Spacer" },
];

function fitEditorPreviews(root: HTMLElement, zoom: ZoomLevel, mobile: boolean): void {
  for (const frame of Array.from(root.querySelectorAll<HTMLElement>(".sod-thumb"))) fitFrame(frame);
  const scroll = root.querySelector<HTMLElement>(".sod-canvas-scroll");
  if (scroll && scroll.clientWidth < 32) return;
  if (!mobile) {
    const drop = root.querySelector<HTMLElement>(".sod-drop");
    const body = drop?.parentElement;
    if (drop) {
      drop.style.transform = "";
      drop.style.width = "";
    }
    if (body) body.style.height = "";
    const layout = () => {
      if (zoom === "fit") fitStage(root);
      else sizeArtboard(root, zoomScale(zoom));
      expandZoomScroll(root, zoom, mobile);
    };
    layout();
    requestAnimationFrame(layout);
    for (const image of Array.from(root.querySelectorAll("img"))) {
      if (!image.complete) image.addEventListener("load", layout, { once: true });
    }
    return;
  }
  fitMobileStage(root);
  expandZoomScroll(root, zoom, mobile);
}

export function mountDesigner(root: HTMLElement, options: DesignerOptions = {}): DesignerHandle {
  const samplePerson = options.person === undefined;
  const openingPreview = options.document ? null : starterPreview("classic");
  let person = options.person ?? openingPreview?.person ?? SAMPLE_PERSON;
  let brand = { ...(options.brand ?? openingPreview?.brand ?? SAMPLE_BRAND) };
  let history: HistoryState = createHistory(options.document ? parseDocument(options.document) : starterById("classic"));
  let versions: VersionRecord[] = options.document
    ? sampleVersionHistory(history.present)
    : [snapshotVersion(history.present, "Opened", { status: "current", author: "Nia Voss" })];
  let selectedVersionId: string | null = versions[0]?.id ?? null;
  let galleryPick: string | null = STARTERS.some((item) => item.id === "classic") ? "starter:classic" : STARTERS[0] ? `starter:${STARTERS[0].id}` : null;
  let galleryFilter: "all" | StarterCategory = "all";
  let selectedId: string | null = null;
  let selectedIds: string[] = [];
  let selectedRowId: string | null = null;
  let selectedColumnId: string | null = null;
  let leftOpen = true;
  let rightOpen = false;
  let inspectorKey = "";
  let variant: RenderVariant = "newMessage";
  let client: ClientPreview = "outlook-desktop";
  let theme: ThemePreview = "light";
  let zoom: ZoomLevel = readStoredZoom();
  let showFields = true;
  let mobilePane: MobilePane = "canvas";
  let showGallery = options.startInGallery ?? !options.document;
  let showHistory = false;
  let showChecks = false;
  let advancedOpen = false;
  let toolboxTab: "blocks" | "fields" = "blocks";
  let savedNote = "";
  let published = options.published === true;
  let editingName = false;
  let namingForPublish = false;
  let focusInline = false;
  let focusMode = false;
  let showMailChrome = false;
  let phoneNoteDismissed = false;
  let layoutObserver: ResizeObserver | null = null;
  let lastCanvasBox = "";
  const editSession = createEditSession();

  const wrap = el("div", { class: "sod-root" });
  root.replaceChildren(wrap);

  const tree = () => activeTree(history.present, variant);
  const commitText = () => {
    const result = commitEdit(editSession, history.present);
    if (result.changed && result.origin) {
      history = {
        past: [...history.past, result.origin].slice(-50),
        present: history.present,
        future: [],
      };
      published = false;
      savedNote = "";
    }
  };
  const commit = (next: SignatureDocument) => {
    commitText();
    history = pushHistory(history, next);
    savedNote = "";
    published = false;
    render();
  };
  const setTree = (next: LayoutRow[]) => commit(withTree(history.present, variant, next));
  const draftText = (id: string, content: string) => {
    history = { ...history, present: draftEdit(editSession, history.present, variant, id, content) };
    const area = wrap.querySelector<HTMLElement>(".sod-pane.right .sod-token-editor");
    if (area && document.activeElement !== area) fillTokenEditor(area, content);
    const inline = wrap.querySelector<HTMLElement>(".sod-inline");
    if (inline && document.activeElement !== inline) fillTokenEditor(inline, content);
  };

  function selectionKey(): string {
    return `${selectedId ?? ""}|${selectedRowId ?? ""}|${selectedColumnId ?? ""}`;
  }

  function render(): void {
    const nextKey = selectionKey();
    if (nextKey !== inspectorKey) {
      inspectorKey = nextKey;
      if (!focusMode && window.innerWidth >= 1200) rightOpen = Boolean(selectedId || selectedRowId || selectedColumnId);
    }
    wrap.replaceChildren();
    wrap.classList.toggle("sod-focus", focusMode);
    wrap.classList.toggle("sod-phone", window.innerWidth < 768);
    wrap.classList.toggle("sod-note-dismissed", phoneNoteDismissed);
    wrap.append(topBar(), previewBar());
    if (window.innerWidth < 768 && !phoneNoteDismissed) wrap.append(phoneNote());
    wrap.append(mobileTabs());
    const grid = el("div", {
      class: `sod-grid${leftOpen ? "" : " left-collapsed"}${rightOpen ? "" : " right-collapsed"}`,
      "data-pane": mobilePane,
    });
    grid.append(toolbox(), canvasShell(), inspector());
    wrap.append(grid);
    if (showGallery) wrap.append(gallery());
    if (showHistory) wrap.append(historyView());
    if (namingForPublish) wrap.append(namePrompt());
    fitEditorPreviews(wrap, zoom, client === "mobile");
    watchCanvas();
    if (focusInline) {
      focusInline = false;
      const inline = wrap.querySelector<HTMLElement>(".sod-inline");
      if (inline) {
        inline.focus();
        const range = document.createRange();
        range.selectNodeContents(inline);
        range.collapse(false);
        const selection = window.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
      }
    }
  }

  function topBar(): HTMLElement {
    const bar = el("div", { class: "sod-top" });
    const titleWrap = el("div", { class: "sod-top-title" });
    const back = el("button", { class: "sod-back", type: "button" }, "← Templates");
    back.addEventListener("click", () => {
      commitText();
      options.onClose?.();
    });
    titleWrap.append(back, nameControl(), statusBadge());
    const actions = el("div", { class: "sod-actions" });
    const modeTrack = el("div", { class: "sod-tabs sod-tab-track" });
    for (const [id, label] of [["visual", "Visual"], ["html", "HTML"]] as const) {
      const btn = el("button", { class: "sod-tab", type: "button" }, label);
      btn.setAttribute("aria-pressed", id === "visual" ? "true" : "false");
      if (id === "html") {
        btn.disabled = true;
        btn.title = "HTML mode editing is not available in this build yet.";
      }
      modeTrack.append(btn);
    }
    const undoBtn = el("button", { class: "sod-icon-btn", type: "button", "aria-label": "Undo", "data-hint": "Undo", "data-key": shortcutLabel("Z") });
    undoBtn.append(icon("undo"));
    undoBtn.disabled = history.past.length === 0;
    undoBtn.addEventListener("click", () => {
      commitText();
      history = undo(history);
      render();
    });
    const redoBtn = el("button", { class: "sod-icon-btn", type: "button", "aria-label": "Redo", "data-hint": "Redo", "data-key": shortcutLabel("redo") });
    redoBtn.append(icon("redo"));
    redoBtn.disabled = history.future.length === 0;
    redoBtn.addEventListener("click", () => {
      commitText();
      history = redo(history);
      render();
    });
    const focusBtn = el("button", { class: "sod-btn", type: "button" }, focusMode ? "Exit focus" : "Focus");
    focusBtn.setAttribute("aria-pressed", focusMode ? "true" : "false");
    focusBtn.addEventListener("click", () => {
      focusMode = !focusMode;
      if (focusMode) {
        leftOpen = false;
        rightOpen = false;
      } else {
        leftOpen = true;
        rightOpen = Boolean(selectedId || selectedRowId || selectedColumnId);
      }
      render();
    });
    const historyBtn = el("button", { class: "sod-btn", type: "button" }, "Version history");
    historyBtn.addEventListener("click", () => {
      showHistory = true;
      showGallery = false;
      render();
    });
    const sendTest = el("button", { class: "sod-btn", type: "button" }, "Send test to me");
    sendTest.disabled = true;
    sendTest.title = "Send test needs a wired SignOps endpoint.";
    // No data-hint: the label is already "Publish", and an upward tooltip is clipped by .sod-root overflow.
    const saveBtn = el("button", { class: "sod-btn primary sod-publish", type: "button", "aria-label": "Publish", "data-key": shortcutLabel("S") }, "Publish");
    saveBtn.addEventListener("click", () => publish());
    actions.append(modeTrack, undoBtn, redoBtn);
    if (savedNote) actions.append(el("span", { class: "sod-save-note", role: "status" }, savedNote));
    actions.append(focusBtn, historyBtn, sendTest, phoneMoreMenu(), saveBtn);
    if (options.topEnd) actions.append(options.topEnd());
    bar.append(titleWrap, actions);
    return bar;
  }

  function phoneNote(): HTMLElement {
    const note = el("div", { class: "sod-phone-note", role: "note" });
    note.append(el("span", {}, "Editing is easiest on a larger screen"));
    const dismiss = el("button", { type: "button" }, "Dismiss");
    dismiss.addEventListener("click", () => {
      phoneNoteDismissed = true;
      render();
    });
    note.append(dismiss);
    return note;
  }

  function phoneMoreMenu(): HTMLElement {
    const menu = el("details", { class: "sod-more-menu" });
    const summary = el("summary", { class: "sod-btn" }, "More");
    summary.setAttribute("aria-label", "More designer controls");
    const panel = el("div", { class: "sod-more-panel" });
    const modeTrack = el("div", { class: "sod-tabs sod-tab-track" });
    for (const [id, label] of [["visual", "Visual"], ["html", "HTML"]] as const) {
      const btn = el("button", { class: "sod-tab", type: "button" }, label);
      btn.setAttribute("aria-pressed", id === "visual" ? "true" : "false");
      if (id === "html") {
        btn.disabled = true;
        btn.title = "HTML mode editing is not available in this build yet.";
      }
      modeTrack.append(btn);
    }
    const undoBtn = el("button", { class: "sod-btn", type: "button" }, "Undo");
    undoBtn.disabled = history.past.length === 0;
    undoBtn.addEventListener("click", () => {
      commitText();
      history = undo(history);
      render();
    });
    const redoBtn = el("button", { class: "sod-btn", type: "button" }, "Redo");
    redoBtn.disabled = history.future.length === 0;
    redoBtn.addEventListener("click", () => {
      commitText();
      history = redo(history);
      render();
    });
    const focusBtn = el("button", { class: "sod-btn", type: "button" }, focusMode ? "Exit focus" : "Focus");
    focusBtn.addEventListener("click", () => {
      focusMode = !focusMode;
      if (focusMode) {
        leftOpen = false;
        rightOpen = false;
      } else {
        leftOpen = true;
        rightOpen = window.innerWidth >= 1200 && Boolean(selectedId || selectedRowId || selectedColumnId);
      }
      render();
    });
    const historyBtn = el("button", { class: "sod-btn", type: "button" }, "Version history");
    historyBtn.addEventListener("click", () => {
      showHistory = true;
      showGallery = false;
      render();
    });
    const sendTest = el("button", { class: "sod-btn", type: "button" }, "Send test to me");
    sendTest.disabled = true;
    sendTest.title = "Send test needs a wired SignOps endpoint.";
    const variantTrack = el("div", { class: "sod-tabs sod-tab-track", role: "radiogroup", "aria-label": "Message type" });
    for (const [id, label] of [["newMessage", "New email"], ["reply", "Reply"]] as const) {
      const btn = el("button", { class: "sod-tab", type: "button" }, label);
      btn.setAttribute("aria-pressed", variant === id ? "true" : "false");
      btn.addEventListener("click", () => {
        variant = id;
        selectedId = null;
        selectedIds = [];
        selectedRowId = null;
        selectedColumnId = null;
        render();
      });
      variantTrack.append(btn);
    }
    const clientTrack = el("div", { class: "sod-tabs sod-tab-track", role: "radiogroup", "aria-label": "Client preview" });
    for (const [id, label] of [["outlook-desktop", "Outlook desktop"], ["outlook-web", "Outlook web"], ["mobile", "Mobile"]] as const) {
      const btn = el("button", { class: "sod-tab", type: "button" }, label);
      btn.setAttribute("aria-pressed", client === id ? "true" : "false");
      btn.addEventListener("click", () => {
        client = id;
        render();
      });
      clientTrack.append(btn);
    }
    const widthTrack = el("div", { class: "sod-tabs sod-tab-track sod-width-seg", role: "radiogroup", "aria-label": "Signature width" });
    const currentWidth = history.present.width ?? DEFAULT_SIGNATURE_WIDTH;
    for (const value of [500, 560, 600]) {
      const btn = el("button", { class: "sod-tab", type: "button" }, String(value));
      btn.setAttribute("aria-pressed", currentWidth === value ? "true" : "false");
      btn.setAttribute("aria-label", `${value}px`);
      btn.addEventListener("click", () => {
        const width = Math.min(MAX_SIGNATURE_WIDTH, Math.max(MIN_SIGNATURE_WIDTH, value));
        commit({ ...history.present, width });
      });
      widthTrack.append(btn);
    }
    const themeTrack = el("div", { class: "sod-tabs sod-tab-track", role: "radiogroup", "aria-label": "Preview theme" });
    for (const [id, label] of [["light", "Light"], ["dark", "Dark"]] as const) {
      const btn = el("button", { class: "sod-tab", type: "button" }, label);
      btn.setAttribute("aria-pressed", theme === id ? "true" : "false");
      btn.addEventListener("click", () => {
        theme = id;
        render();
      });
      themeTrack.append(btn);
    }
    const chromeBtn = el("button", { class: "sod-btn", type: "button" }, "Mail chrome");
    chromeBtn.setAttribute("aria-pressed", showMailChrome ? "true" : "false");
    chromeBtn.addEventListener("click", () => {
      showMailChrome = !showMailChrome;
      render();
    });
    const fieldsBtn = el("button", { class: "sod-btn", type: "button" }, "Show fields");
    fieldsBtn.setAttribute("aria-pressed", showFields ? "true" : "false");
    fieldsBtn.addEventListener("click", () => {
      showFields = !showFields;
      render();
    });
    const previewAs = el("button", {
      class: "sod-preview-as",
      type: "button",
      "aria-label": `Preview as ${person.display_name || person.email}`,
    });
    const identity = person.display_name
      ? `${person.display_name}${person.job_title ? ` · ${person.job_title}` : ""}`
      : person.email;
    previewAs.append(
      el("span", { class: "sod-preview-as-label" }, "Preview as"),
      el("strong", {}, samplePerson ? `${identity} · sample data` : identity),
    );
    previewAs.disabled = true;
    panel.append(
      modeTrack,
      undoBtn,
      redoBtn,
      focusBtn,
      historyBtn,
      sendTest,
      previewAs,
      el("p", { class: "sod-label" }, "MESSAGE"),
      variantTrack,
      el("p", { class: "sod-label" }, "PREVIEW"),
      clientTrack,
      el("p", { class: "sod-label" }, "WIDTH"),
      widthTrack,
      themeTrack,
      chromeBtn,
      fieldsBtn,
    );
    menu.append(summary, panel);
    return menu;
  }

  function previewBar(): HTMLElement {
    const bar = el("div", { class: "sod-bar" });
    const left = el("div", { class: "sod-bar-group" });
    const previewAs = el("button", {
      class: "sod-preview-as",
      type: "button",
      "aria-haspopup": "listbox",
      "aria-label": `Preview as ${person.display_name || person.email}`,
    });
    const identity = person.display_name
      ? `${person.display_name}${person.job_title ? ` · ${person.job_title}` : ""}`
      : person.email;
    const label = samplePerson ? `${identity} · sample data` : identity;
    previewAs.append(
      el("span", { class: "sod-preview-as-label" }, "Preview as"),
      el("strong", {}, label),
      el("span", { class: "sod-preview-as-chevron", "aria-hidden": "true" }, "▾"),
    );
    previewAs.title = label;
    previewAs.disabled = true;
    const variantTrack = el("div", { class: "sod-tabs sod-tab-track", role: "radiogroup", "aria-label": "Message type" });
    for (const [id, label] of [["newMessage", "New email"], ["reply", "Reply"]] as const) {
      const btn = el("button", { class: "sod-tab", type: "button" }, label);
      btn.setAttribute("aria-pressed", variant === id ? "true" : "false");
      btn.addEventListener("click", () => {
        variant = id;
        selectedId = null;
        selectedIds = [];
        selectedRowId = null;
        selectedColumnId = null;
        render();
      });
      variantTrack.append(btn);
    }
    left.append(previewAs, variantTrack);
    const right = el("div", { class: "sod-bar-group" });
    const clientTrack = el("div", { class: "sod-tabs sod-tab-track", role: "radiogroup", "aria-label": "Client preview" });
    for (const [id, label] of [["outlook-desktop", "Outlook desktop"], ["outlook-web", "Outlook web"], ["mobile", "Mobile"]] as const) {
      const btn = el("button", { class: "sod-tab", type: "button" }, label);
      btn.setAttribute("aria-pressed", client === id ? "true" : "false");
      btn.addEventListener("click", () => {
        client = id;
        render();
      });
      clientTrack.append(btn);
    }
    const widthTrack = el("div", { class: "sod-tabs sod-tab-track sod-width-seg", role: "radiogroup", "aria-label": "Signature width" });
    const currentWidth = history.present.width ?? DEFAULT_SIGNATURE_WIDTH;
    for (const value of [500, 560, 600]) {
      const btn = el("button", { class: "sod-tab", type: "button" }, String(value));
      btn.setAttribute("aria-pressed", currentWidth === value ? "true" : "false");
      btn.setAttribute("aria-label", `${value}px`);
      btn.addEventListener("click", () => {
        const width = Math.min(MAX_SIGNATURE_WIDTH, Math.max(MIN_SIGNATURE_WIDTH, value));
        commit({ ...history.present, width });
      });
      widthTrack.append(btn);
    }
    const viewMenu = el("details", { class: "sod-view-menu" });
    const viewSummary = el("summary", { class: "sod-btn" }, "View");
    viewSummary.setAttribute("aria-label", "View options");
    const viewPanel = el("div", { class: "sod-view-panel", role: "menu" });
    const themeTrack = el("div", { class: "sod-tabs sod-tab-track", role: "radiogroup", "aria-label": "Preview theme" });
    for (const [id, label] of [["light", "Light"], ["dark", "Dark"]] as const) {
      const btn = el("button", { class: "sod-tab", type: "button" }, label);
      btn.setAttribute("aria-pressed", theme === id ? "true" : "false");
      btn.addEventListener("click", () => {
        theme = id;
        render();
      });
      themeTrack.append(btn);
    }
    const chromeBtn = el("button", { class: "sod-tab", type: "button" }, "Mail chrome");
    chromeBtn.setAttribute("aria-pressed", showMailChrome ? "true" : "false");
    chromeBtn.addEventListener("click", () => {
      showMailChrome = !showMailChrome;
      render();
    });
    const fieldsBtn = el("button", { class: "sod-tab", type: "button" }, "Show fields");
    fieldsBtn.setAttribute("aria-pressed", showFields ? "true" : "false");
    fieldsBtn.addEventListener("click", () => {
      showFields = !showFields;
      render();
    });
    viewPanel.append(themeTrack, chromeBtn, fieldsBtn);
    viewMenu.append(viewSummary, viewPanel);
    right.append(clientTrack, widthTrack, viewMenu);
    bar.append(left, right);
    return bar;
  }

  function mobileTabs(): HTMLElement {
    const bar = el("div", { class: "sod-mobile-tabs sod-tab-track" });
    for (const [id, label] of [["blocks", "Blocks"], ["canvas", "Canvas"], ["style", "Style"]] as const) {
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

  function applyGalleryPick(): void {
    const [kind, id] = (galleryPick ?? "").split(":");
    commitText();
    const edited = history.past.length > 0;
    if (edited && !window.confirm("Replace this design with the selected layout? You can undo this.")) return;
    if (kind === "layout") {
      // layout: picks remain supported for hosts that stored an older gallery id.
      const preset = LAYOUT_PRESETS.find((item) => item.id === id);
      if (!preset) return;
      const next = cloneDocument(history.present);
      const rows = preset.rows();
      selectedId = null;
      selectedIds = [];
      showGallery = false;
      commit(withTree(next, variant, rows));
      return;
    }
    const starter = STARTERS.find((item) => item.id === id) ?? STARTERS[0];
    if (!starter) return;
    if (samplePerson) {
      const preview = starterPreview(starter.id);
      brand = { ...preview.brand };
      person = { ...preview.person };
    }
    history = pushHistory(history, { ...cloneDocument(starter.document), id: history.present.id, name: starter.name });
    selectedId = null;
    selectedIds = [];
    selectedRowId = null;
    selectedColumnId = null;
    showGallery = false;
    render();
  }

  function gallery(): HTMLElement {
    const overlay = el("div", { class: "sod-modal", role: "dialog", "aria-modal": "true", "aria-label": "Choose a starting layout" });
    const panel = el("div", { class: "sod-modal-panel" });
    const head = el("div", { class: "sod-modal-head" });
    head.append(el("h2", {}, "Choose a starting layout"));
    const closeX = el("button", { class: "sod-modal-x", type: "button", "aria-label": "Close" }, "×");
    const closeGallery = () => {
      showGallery = false;
      render();
    };
    closeX.addEventListener("click", closeGallery);
    head.append(closeX);
    const body = el("div", { class: "sod-modal-body" });
    body.append(
      el(
        "p",
        { class: "sod-note" },
        "Each layout is shown with its own sample company, logo, and photography. Applying a layout keeps the structure; your brand kit still supplies the live logo and details.",
      ),
    );
    const filters = el("div", { class: "sod-gallery-filters", role: "toolbar", "aria-label": "Filter starting layouts" });
    const filterOptions: Array<["all" | StarterCategory, string]> = [
      ["all", "All"],
      ["photo", "Photo"],
      ["brand", "Brand"],
      ["campaign", "Campaign"],
      ["industry", "Industry"],
      ["compact", "Compact"],
    ];
    for (const [id, label] of filterOptions) {
      const chip = el("button", {
        class: "sod-gallery-filter",
        type: "button",
        "aria-pressed": galleryFilter === id ? "true" : "false",
      }, label);
      chip.addEventListener("click", () => {
        galleryFilter = id;
        render();
      });
      filters.append(chip);
    }
    body.append(filters);
    const grid = el("div", { class: "sod-gallery" });
    const visible = STARTERS.filter((starter) => galleryFilter === "all" || starter.category === galleryFilter);
    for (const starter of visible) {
      const rows = variant === "reply" ? starter.document.reply : starter.document.newMessage;
      const pick = `starter:${starter.id}`;
      const preview = starterPreview(starter.id);
      grid.append(
        galleryCard(pick, starter.name, starter.blurb, rows, starter.id === "classic", preview, starter.document.width, () => {
          galleryPick = pick;
          render();
        }),
      );
    }
    body.append(grid);
    const footer = el("div", { class: "sod-modal-footer" });
    const close = el("button", { class: "sod-btn", type: "button" }, "Close");
    close.addEventListener("click", closeGallery);
    const use = el("button", { class: "sod-btn primary", type: "button" }, "Use layout");
    use.disabled = !galleryPick;
    use.addEventListener("click", () => applyGalleryPick());
    footer.append(close, use);
    panel.append(head, body, footer);
    overlay.append(panel);
    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) closeGallery();
    });
    return overlay;
  }

  function galleryCard(
    id: string,
    name: string,
    blurb: string,
    rows: LayoutRow[],
    isDefault: boolean,
    preview: { brand: BrandKit; person: Person },
    width: number,
    onPick: () => void,
  ): HTMLElement {
    const selected = galleryPick === id;
    const card = el("article", { class: `sod-card${selected ? " is-selected" : ""}` });
    card.setAttribute("aria-pressed", selected ? "true" : "false");
    card.tabIndex = 0;
    card.addEventListener("click", onPick);
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onPick();
      }
    });
    const head = el("div", { class: "sod-card-head" });
    head.append(el("h3", {}, name));
    if (isDefault) head.append(el("span", { class: "sod-badge sod-badge-ok" }, "Default"));
    if (selected) head.append(el("span", { class: "sod-badge sod-badge-ok" }, "Selected"));
    const thumb = el("div", { class: "sod-thumb sod-thumb-lg" });
    const scale = el("div", { class: "sod-thumb-scale" });
    scale.innerHTML = renderRows(rows, {
      person: preview.person,
      brand: preview.brand,
      variant: "newMessage",
      width,
      galleryPlaceholders: !preview.brand.logoUrl || !preview.person.photo_url,
    });
    thumb.append(scale);
    card.append(head, el("p", { class: "sod-note" }, blurb), thumb);
    return card;
  }

  function compactLayout(): boolean {
    return window.innerWidth < 1024 || wrap.clientWidth < 901;
  }

  function addPaletteBlock(type: BlockType): void {
    const block = createBlock(type);
    const besideId = selectedId;
    selectedId = block.id;
    selectedIds = [block.id];
    selectedRowId = null;
    selectedColumnId = null;
    focusInline = block.type === "text" || block.type === "legal";
    if (compactLayout()) {
      mobilePane = "canvas";
      const rows = tree();
      setTree(besideId
        ? insertBlock(rows, block, { kind: "beside", blockId: besideId, side: "right" })
        : insertBlock(rows, block, { kind: "row", index: rows.length }));
      return;
    }
    setTree(appendBlock(tree(), block));
  }

  function toolbox(): HTMLElement {
    const pane = el("div", { class: "sod-pane left" });
    const tabs = el("div", { class: "sod-toolbox-tabs sod-tab-track", role: "tablist", "aria-label": "Palette" });
    for (const [id, label] of [["blocks", "Blocks"], ["fields", "Fields"]] as const) {
      const btn = el("button", { class: "sod-tab", type: "button", role: "tab" }, label);
      btn.setAttribute("aria-selected", toolboxTab === id ? "true" : "false");
      btn.setAttribute("aria-pressed", toolboxTab === id ? "true" : "false");
      btn.addEventListener("click", () => {
        toolboxTab = id;
        render();
      });
      tabs.append(btn);
    }
    pane.append(tabs);
    if (toolboxTab === "fields") {
      pane.append(el("p", { class: "sod-note" }, "Drag a field chip onto a text block, or click to copy the token."));
      const chips = el("div", { class: "sod-tokens" });
      for (const token of FIELD_TOKENS.filter((item) => item.group === "employee" || item.group === "brand").slice(0, 16)) {
        const chip = el("button", { class: "sod-field-chip", type: "button", draggable: "true" }, token.label);
        chip.title = `{{${token.key}}}`;
        chip.addEventListener("dragstart", (event) => {
          event.dataTransfer?.setData("text/plain", `field:{{${token.key}}}`);
          wrap.classList.add("sod-dragging");
        });
        chip.addEventListener("dragend", () => clearDesignerDrag(wrap));
        chip.addEventListener("click", async () => {
          try {
            await navigator.clipboard.writeText(`{{${token.key}}}`);
            savedNote = `Copied ${token.label}`;
            render();
            window.setTimeout(() => {
              if (savedNote === `Copied ${token.label}`) {
                savedNote = "";
                render();
              }
            }, 2000);
          } catch {
            savedNote = token.label;
            render();
          }
        });
        chips.append(chip);
      }
      pane.append(chips);
      return pane;
    }
    pane.append(el("p", { class: "sod-label" }, "BLOCKS"));
    const palette = el("div", { class: "sod-palette" });
    for (const item of PALETTE) {
      const tile = el("button", { class: "sod-tool", type: "button", draggable: "true" });
      tile.append(icon(item.type), el("span", {}, item.label));
      tile.title = "Drag onto the canvas, or press Enter to add";
      tile.addEventListener("dragstart", (event) => {
        event.dataTransfer?.setData("text/plain", `palette:${item.type}`);
        wrap.classList.add("sod-dragging");
      });
      tile.addEventListener("dragend", () => clearDesignerDrag(wrap));
      bindPointerDrag(tile, `palette:${item.type}`, item.label, wrap, (payload, target) => applyDrop(payload, target));
      tile.addEventListener("click", () => addPaletteBlock(item.type));
      tile.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          addPaletteBlock(item.type);
        }
      });
      palette.append(tile);
    }
    const twoCol = el("button", { class: "sod-tool", type: "button" });
    twoCol.append(icon("divider"), el("span", {}, "2 columns"));
    twoCol.title = "Add a two-column row";
    twoCol.addEventListener("click", () => {
      const left = createBlock("text");
      const right = createBlock("contact");
      selectedId = left.id;
      selectedIds = [left.id];
      if (compactLayout()) mobilePane = "canvas";
      setTree([...tree(), createRow([createColumn([left], 50), createColumn([right], 50)])]);
    });
    palette.append(twoCol);
    pane.append(palette);
    const browse = el("button", { class: "sod-btn sod-browse-layouts", type: "button" }, "Browse starter layouts");
    browse.addEventListener("click", () => {
      showGallery = true;
      showHistory = false;
      render();
    });
    pane.append(browse);
    pane.append(el("p", { class: "sod-label" }, "ROWS"));
    tree().forEach((row, index) => {
      const btn = el("button", { class: "sod-layer", type: "button" }, `Row ${index + 1} · ${row.columns.length} col`);
      btn.setAttribute("aria-selected", selectedRowId === row.id ? "true" : "false");
      btn.addEventListener("click", () => {
        commitText();
        selectedRowId = row.id;
        selectedId = null;
        selectedIds = [];
        selectedColumnId = null;
        if (compactLayout()) mobilePane = "style";
        render();
      });
      pane.append(btn);
    });
    return pane;
  }

  function canvasShell(): HTMLElement {
    const shell = el("div", { class: "sod-canvas-shell" });
    const leftToggle = el("button", {
      class: "sod-pane-toggle left",
      type: "button",
      "aria-label": leftOpen ? "Collapse blocks panel" : "Expand blocks panel",
      "aria-pressed": leftOpen ? "true" : "false",
    }, leftOpen ? "‹" : "›");
    leftToggle.addEventListener("click", () => {
      leftOpen = !leftOpen;
      render();
    });
    const rightToggle = el("button", {
      class: "sod-pane-toggle right",
      type: "button",
      "aria-label": rightOpen ? "Collapse style panel" : "Expand style panel",
      "aria-pressed": rightOpen ? "true" : "false",
    }, rightOpen ? "›" : "‹");
    rightToggle.addEventListener("click", () => {
      rightOpen = !rightOpen;
      render();
    });
    shell.append(leftToggle, canvas(), rightToggle);
    return shell;
  }

  function canvas(): HTMLElement {
    return renderCanvas(
      {
        rows: tree(),
        selectedId,
        selectedIds,
        selectedRowId,
        selectedColumnId,
        person,
        brand,
        appearance: theme,
        mobile: client === "mobile",
        reply: variant === "reply",
        darkMode: history.present.darkMode ?? defaultDarkModeColors(),
        zoom,
        showFields,
        samplePerson,
        signatureWidth: history.present.width ?? DEFAULT_SIGNATURE_WIDTH,
        showMailChrome,
      },
      {
        selectBlock: (id, additive = false) => {
          commitText();
          if (!id) {
            selectedId = null;
            selectedIds = [];
            selectedRowId = null;
            selectedColumnId = null;
          } else if (additive) {
            selectedIds = selectedIds.includes(id) ? selectedIds.filter((item) => item !== id) : [...selectedIds, id];
            selectedId = selectedIds[selectedIds.length - 1] ?? id;
          } else {
            selectedId = id;
            selectedIds = [id];
          }
          selectedRowId = null;
          selectedColumnId = null;
          focusInline = Boolean(selectedId) && !additive;
          render();
        },
        selectRow: (id) => {
          commitText();
          selectedRowId = id;
          selectedId = null;
          selectedColumnId = null;
          render();
        },
        selectColumn: (id) => {
          commitText();
          selectedColumnId = id;
          selectedId = null;
          selectedRowId = null;
          render();
        },
        draftText,
        commitText: (id, content) => {
          draftText(id, content);
          commitText();
        },
        drop: (payload, target) => applyDrop(payload, target),
        moveBlock: (id, delta) => setTree(moveBlockBy(tree(), id, delta)),
        shiftColumn: (id, delta) => setTree(shiftBlockColumn(tree(), id, delta)),
        duplicate: (id) => setTree(duplicateBlocks(tree(), selectedIds.includes(id) ? selectedIds : [id])),
        remove: (id) => {
          const ids = selectedIds.includes(id) ? selectedIds : [id];
          selectedId = null;
          selectedIds = [];
          setTree(removeBlocks(tree(), ids));
        },
        resize: (rowId, widths) => setTree(setColumnWidths(tree(), rowId, widths)),
        patchStyle: (id, patch) => {
          const block = findBlock(tree(), id);
          if (!block) return;
          setTree(updateBlock(tree(), id, { style: { ...block.style, ...patch } }));
        },
        setZoom: (next) => {
          zoom = next;
          storeZoom(next);
          render();
        },
      },
    );
  }

  function applyDrop(payload: string, target: DropTarget): void {
    clearDesignerDrag(wrap);
    window.getSelection()?.removeAllRanges();
    if (payload.startsWith("field:")) {
      const token = payload.slice("field:".length);
      if (target.kind === "beside" || target.kind === "stack") {
        const blockId = target.kind === "beside" ? target.blockId : undefined;
        const at = blockId ? findBlock(tree(), blockId) : null;
        if (at && (at.type === "text" || at.type === "legal")) {
          setTree(updateBlock(tree(), at.id, { content: `${at.content} ${token}`.trim() }));
          selectedId = null;
          return;
        }
      }
      const block = createBlock("text");
      if (block.type === "text") block.content = token;
      selectedId = null;
      setTree(placeBlock(tree(), block, target));
      return;
    }
    if (payload.startsWith("palette:")) {
      const type = payload.slice("palette:".length) as BlockType;
      if (!PALETTE.some((item) => item.type === type)) return;
      const block = createBlock(type);
      selectedId = null;
      setTree(placeBlock(tree(), block, target));
      return;
    }
    if (payload.startsWith("block:")) {
      const id = payload.slice("block:".length);
      selectedId = null;
      setTree(moveBlock(tree(), id, target));
      return;
    }
    if (payload.startsWith("row:") && target.kind === "row") {
      const id = payload.slice("row:".length);
      const from = tree().findIndex((row) => row.id === id);
      if (from < 0) return;
      const to = from < target.index ? target.index - 1 : target.index;
      selectedRowId = null;
      selectedId = null;
      setTree(moveRow(tree(), id, to));
    }
  }

  function inspector(): HTMLElement {
    const pane = el("div", { class: "sod-pane right" });
    if (!showChecks) {
      const selected = selectedId ? findBlock(tree(), selectedId) : null;
      const row = selectedRowId ? findRow(tree(), selectedRowId) : null;
      const columnHit = selectedColumnId ? findColumn(tree(), selectedColumnId) : null;
      renderInspector(pane, brand, selected, row ?? columnHit?.row ?? null, columnHit?.column ?? null, {
        patchBlock: (id, patch) => {
          const keys = Object.keys(patch);
          if (keys.length === 1 && "content" in patch && typeof patch.content === "string") {
            draftText(id, patch.content);
            return;
          }
          setTree(updateBlock(tree(), id, patch));
        },
        commitText: () => {
          commitText();
          render();
        },
        advancedOpen,
        setAdvancedOpen: (open) => {
          advancedOpen = open;
        },
        patchRow: (id, patch) => setTree(updateRow(tree(), id, patch)),
        patchColumn: (id, patch) => setTree(updateColumn(tree(), id, patch)),
        patchDarkMode: (darkMode: DarkModeColors) => {
          commit({ ...history.present, darkMode, updatedAt: new Date().toISOString() });
        },
        setPreset: (rowId, preset: WidthPreset) => setTree(setRowPreset(tree(), rowId, preset)),
        addColumn: (rowId) => setTree(addColumn(tree(), rowId)),
        shiftColumn: (id, delta) => setTree(shiftBlockColumn(tree(), id, delta)),
        moveRow: (rowId, delta) => {
          const index = tree().findIndex((item) => item.id === rowId);
          setTree(moveRow(tree(), rowId, Math.max(0, index + delta)));
        },
        duplicateRow: (rowId) => setTree(duplicateRow(tree(), rowId)),
        removeRow: (rowId) => {
          selectedRowId = null;
          setTree(removeRow(tree(), rowId));
        },
      }, history.present.darkMode ?? defaultDarkModeColors());
    } else {
      pane.append(el("p", { class: "sod-label" }, "CHECKS"));
      pane.append(el("p", { class: "sod-note" }, "Deliverability lives under the inspector. Toggle Checks off to edit block properties."));
    }
    pane.append(
      renderDeliverabilityPanel(history.present, person, brand, {
        selectBlock: (id) => {
          selectedId = id;
          selectedIds = [id];
          selectedRowId = null;
          selectedColumnId = null;
          showChecks = false;
          render();
        },
        useLightLogoVariant: () => {
          brand = { ...brand, logoDarkOnTransparent: false };
          savedNote = "Using light logo variant for this session";
          render();
        },
      }),
    );
    return pane;
  }

  function historyView(): HTMLElement {
    const drawer = el("aside", { class: "sod-history-drawer", role: "dialog", "aria-label": "Version history" });
    const head = el("div", { class: "sod-history-head" });
    head.append(el("h2", {}, "Version history"));
    const close = el("button", { class: "sod-btn", type: "button", "aria-label": "Close version history" }, "Close");
    close.addEventListener("click", () => {
      showHistory = false;
      render();
    });
    head.append(close);
    drawer.append(head);
    const body = el("div", { class: "sod-history" });
    const list = el("div", { class: "sod-history-list", role: "listbox", "aria-label": "Versions" });
    for (const version of versions) {
      const selected = selectedVersionId === version.id;
      const btn = el("button", { class: "sod-layer", type: "button", role: "option" });
      btn.setAttribute("aria-selected", selected ? "true" : "false");
      const when = formatLocalTime(version.savedAt);
      btn.append(
        el("strong", {}, version.label),
        el("span", { class: "sod-note" }, `${version.author ?? "Company admin"} · ${when}`),
      );
      if (version.status === "published") btn.append(el("span", { class: "sod-badge sod-badge-ok" }, "Published"));
      if (version.status === "current") btn.append(el("span", { class: "sod-badge" }, "Current"));
      btn.addEventListener("click", () => {
        selectedVersionId = version.id;
        render();
      });
      list.append(btn);
    }
    const detail = el("div", { class: "sod-history-detail" });
    const selected = versions.find((item) => item.id === selectedVersionId) ?? versions[0];
    if (selected) {
      detail.append(el("p", { class: "sod-label" }, selected.label.toUpperCase()));
      detail.append(
        el("p", { class: "sod-note" }, `${selected.author ?? "Company admin"} · ${formatLocalTime(selected.savedAt)}`),
      );
      const thumb = el("div", { class: "sod-thumb sod-history-thumb" });
      thumb.innerHTML = renderRows(selected.document.newMessage, {
        person,
        brand,
        variant: "newMessage",
        width: selected.document.width,
      });
      detail.append(thumb);
      if (selected.summary?.length) {
        const changes = el("ul", { class: "sod-history-summary" });
        for (const line of selected.summary) changes.append(el("li", {}, line));
        detail.append(changes);
      }
      const actions = el("div", { class: "sod-history-actions" });
      const dupLabel = selected.status === "current" ? "Duplicate current draft" : "Duplicate this version";
      const dup = el("button", { class: "sod-btn", type: "button" }, dupLabel);
      dup.addEventListener("click", () => {
        const copy = cloneDocument(selected.document);
        copy.name = `${selected.document.name} copy`;
        history = createHistory(copy);
        versions = [snapshotVersion(copy, "Duplicated", { status: "current", author: "Nia Voss" }), ...versions];
        selectedVersionId = versions[0]?.id ?? null;
        selectedId = firstBlockId(copy.newMessage);
        showHistory = false;
        savedNote = "Duplicated version";
        render();
      });
      actions.append(dup);
      if (selected.status !== "current") {
        const restore = el("button", { class: "sod-btn primary", type: "button" }, "Restore as draft");
        restore.addEventListener("click", () => {
          history = createHistory(selected.document);
          versions = [
            snapshotVersion(selected.document, "Restored", { status: "current", author: "Nia Voss", summary: [`Restored ${selected.label}`] }),
            ...versions,
          ];
          selectedVersionId = versions[0]?.id ?? null;
          selectedId = firstBlockId(selected.document.newMessage);
          showHistory = false;
          savedNote = "Restored version";
          render();
        });
        actions.append(restore);
      }
      detail.append(actions);
    } else {
      detail.append(el("p", { class: "sod-note" }, "No versions yet."));
    }
    body.append(list, detail);
    drawer.append(body);
    return drawer;
  }

  function statusBadge(): HTMLElement {
    if (published) return el("span", { class: "sod-badge sod-badge-ok sod-published" }, "Published");
    return el("span", { class: "sod-draft" }, "Draft");
  }

  function nameControl(): HTMLElement {
    if (!editingName) {
      const title = el("h2", { class: "sod-name", tabindex: "0", title: "Click to rename" }, history.present.name);
      const start = () => {
        editingName = true;
        render();
      };
      title.addEventListener("click", start);
      title.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          start();
        }
      });
      return title;
    }
    const input = el("input", {
      class: "sod-name-input", type: "text", "aria-label": "Template name", maxlength: "200",
    });
    input.value = history.present.name;
    const commitName = () => {
      const next = input.value.trim() || history.present.name;
      editingName = false;
      if (next !== history.present.name) {
        commit({ ...history.present, name: next, updatedAt: new Date().toISOString() });
        return;
      }
      render();
    };
    input.addEventListener("blur", commitName);
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        input.blur();
      }
      if (event.key === "Escape") {
        event.preventDefault();
        editingName = false;
        render();
      }
    });
    queueMicrotask(() => {
      input.focus();
      input.select();
    });
    return input;
  }

  function publish(): void {
    commitText();
    if (isPlaceholderName(history.present.name)) {
      namingForPublish = true;
      render();
      return;
    }
    finishPublish();
  }

  function finishPublish(): void {
    namingForPublish = false;
    versions = [snapshotVersion(history.present, "Published", { status: "published" }), ...versions];
    options.onSave?.(serializeDocument(history.present));
    published = true;
    savedNote = "Template saved.";
    render();
  }

  function namePrompt(): HTMLElement {
    const overlay = el("div", { class: "sod-modal", role: "dialog", "aria-modal": "true", "aria-label": "Name this template" });
    const panel = el("div", { class: "sod-modal-panel sod-name-prompt" });
    const head = el("div", { class: "sod-modal-head" });
    head.append(el("h2", {}, "Name this template"));
    const body = el("div", { class: "sod-modal-body" });
    body.append(el("p", { class: "sod-note" }, "Give this template a name before publishing."));
    const input = el("input", {
      class: "sod-name-input", type: "text", "aria-label": "Template name", maxlength: "200",
    });
    input.value = isPlaceholderName(history.present.name) ? "" : history.present.name;
    input.placeholder = "Template name";
    body.append(input);
    const footer = el("div", { class: "sod-modal-footer" });
    const cancel = el("button", { class: "sod-btn", type: "button" }, "Cancel");
    const save = el("button", { class: "sod-btn primary", type: "button" }, "Publish");
    const close = () => {
      namingForPublish = false;
      render();
    };
    const submit = () => {
      const next = input.value.trim();
      if (!next || isPlaceholderName(next)) {
        input.setAttribute("aria-invalid", "true");
        input.focus();
        return;
      }
      history = {
        ...history,
        present: { ...history.present, name: next, updatedAt: new Date().toISOString() },
      };
      finishPublish();
    };
    cancel.addEventListener("click", close);
    save.addEventListener("click", submit);
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        submit();
      }
      if (event.key === "Escape") {
        event.preventDefault();
        close();
      }
    });
    footer.append(cancel, save);
    panel.append(head, body, footer);
    overlay.append(panel);
    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) close();
    });
    queueMicrotask(() => input.focus());
    return overlay;
  }

  const onKey = (event: KeyboardEvent) => {
    if (event.key === "Escape") clearDesignerDrag(wrap);
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "a" && isTypingTarget(event.target)) {
      const target = event.target;
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
        event.preventDefault();
        target.select();
        return;
      }
      if (target instanceof HTMLElement && target.isContentEditable) {
        event.preventDefault();
        const range = document.createRange();
        range.selectNodeContents(target);
        const selection = window.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
        return;
      }
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
      event.preventDefault();
      publish();
      return;
    }
    if (isTypingTarget(event.target) && !(event.ctrlKey || event.metaKey)) return;
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z" && event.shiftKey) {
      event.preventDefault();
      commitText();
      history = redo(history);
      render();
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
      event.preventDefault();
      commitText();
      history = undo(history);
      render();
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "y") {
      event.preventDefault();
      commitText();
      history = redo(history);
      render();
      return;
    }
    if (isTypingTarget(event.target)) return;
    if (event.key === "Escape") {
      selectedId = null;
      selectedIds = [];
      selectedRowId = null;
      selectedColumnId = null;
      render();
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "a") {
      event.preventDefault();
      selectedIds = tree().flatMap((row) => row.columns.flatMap((column) => column.blocks.map((block) => block.id)));
      selectedId = selectedIds[0] ?? null;
      selectedRowId = null;
      selectedColumnId = null;
      render();
      return;
    }
    if ((event.key === "ArrowDown" || event.key === "ArrowUp") && !event.altKey) {
      const ids = tree().flatMap((row) => row.columns.flatMap((column) => column.blocks.map((block) => block.id)));
      if (!ids.length) return;
      event.preventDefault();
      const index = selectedId ? ids.indexOf(selectedId) : -1;
      const next = event.key === "ArrowDown" ? Math.min(ids.length - 1, index + 1) : Math.max(0, index <= 0 ? 0 : index - 1);
      selectedId = ids[next] ?? ids[0] ?? null;
      selectedIds = selectedId ? [selectedId] : [];
      selectedRowId = null;
      selectedColumnId = null;
      render();
      return;
    }
    if (selectedRowId && (event.key === "Delete" || event.key === "Backspace")) {
      event.preventDefault();
      const id = selectedRowId;
      selectedRowId = null;
      setTree(removeRow(tree(), id));
      return;
    }
    if (selectedRowId && event.altKey && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
      event.preventDefault();
      const index = tree().findIndex((row) => row.id === selectedRowId);
      setTree(moveRow(tree(), selectedRowId, Math.max(0, index + (event.key === "ArrowUp" ? -1 : 1))));
      return;
    }
    if (selectedRowId && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "d") {
      event.preventDefault();
      setTree(duplicateRow(tree(), selectedRowId));
      return;
    }
    if (!selectedId) return;
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      const ids = selectedIds.length ? selectedIds : [selectedId];
      selectedId = null;
      selectedIds = [];
      setTree(removeBlocks(tree(), ids));
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "d") {
      event.preventDefault();
      setTree(duplicateBlocks(tree(), selectedIds.length ? selectedIds : [selectedId]));
      return;
    }
    if (event.altKey && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
      event.preventDefault();
      setTree(moveBlockBy(tree(), selectedId, event.key === "ArrowUp" ? -1 : 1));
      return;
    }
    if (event.altKey && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
      event.preventDefault();
      setTree(shiftBlockColumn(tree(), selectedId, event.key === "ArrowLeft" ? -1 : 1));
    }
  };

  function watchCanvas(): void {
    if (typeof ResizeObserver === "undefined") return;
    layoutObserver?.disconnect();
    layoutObserver = new ResizeObserver(() => {
      const scroll = wrap.querySelector<HTMLElement>(".sod-canvas-scroll");
      const box = scroll ? `${scroll.clientWidth}x${scroll.clientHeight}` : "";
      if (!box || box === lastCanvasBox || (scroll && scroll.clientWidth < 32)) return;
      lastCanvasBox = box;
      fitEditorPreviews(wrap, zoom, client === "mobile");
    });
    const scroll = wrap.querySelector<HTMLElement>(".sod-canvas-scroll");
    const grid = wrap.querySelector<HTMLElement>(".sod-grid");
    if (scroll) layoutObserver.observe(scroll);
    if (grid) layoutObserver.observe(grid);
    layoutObserver.observe(wrap);
  }

  const onResize = () => {
    const phone = window.innerWidth < 768;
    if (wrap.classList.contains("sod-phone") !== phone) {
      render();
      return;
    }
    lastCanvasBox = "";
    fitEditorPreviews(wrap, zoom, client === "mobile");
  };
  window.addEventListener("keydown", onKey);
  window.addEventListener("resize", onResize);
  const endDrag = () => clearDesignerDrag(wrap);
  window.addEventListener("dragend", endDrag);
  window.addEventListener("pointercancel", endDrag);
  window.addEventListener("blur", endDrag);
  render();

  return {
    load(input: unknown) {
      history = createHistory(parseDocument(input));
      selectedId = null;
      selectedIds = [];
      selectedRowId = null;
      selectedColumnId = null;
      showGallery = false;
      render();
    },
    save() {
      commitText();
      return serializeDocument(history.present);
    },
    renderHtml(nextVariant = variant) {
      return renderHtml(history.present, { person, brand, variant: nextVariant });
    },
    destroy() {
      layoutObserver?.disconnect();
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      root.replaceChildren();
    },
  };
}
