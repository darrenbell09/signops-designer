import { parseDocument } from "../src/model/parse.ts";
import { STARTERS, starterById, starterPreview } from "../src/model/starters.ts";
import { SAMPLE_BRAND, SAMPLE_PERSON } from "../src/model/tokens.ts";
import { renderHtml } from "../src/render/html.ts";
import { fitFrame } from "../src/editor/fitPreview.ts";
import { shortcutLabel } from "../src/editor/platform.ts";
import { installCommandMenu, type CommandItem } from "./command.ts";
import { CAMPAIGNS, DISCLAIMERS, FOLDERS, PEOPLE, seedSignatures, type DemoCampaign, type DemoDisclaimer, type DemoFolder, type DemoSignature } from "./data.ts";
import { campaignStatus, channelMatches, testerInputError } from "./testerLogic.ts";

type DesignerApi = {
  mountDesigner: (
    root: HTMLElement,
    options?: {
      document?: unknown;
      person?: unknown;
      brand?: unknown;
      onSave?: (json: string) => void;
      onClose?: () => void;
      startInGallery?: boolean;
    },
  ) => { save: () => string; destroy: () => void };
};

declare global {
  interface Window {
    SignOpsDesigner: DesignerApi;
  }
}

type Route =
  | "home"
  | "signatures"
  | "campaigns"
  | "disclaimers"
  | "tester"
  | "analytics"
  | "meeting"
  | "rules"
  | "designer";

const NAV: { id: Route; label: string; icon: string[] }[] = [
  { id: "home", label: "Home", icon: ["M4 11.5 12 5l8 6.5V20H4v-8.5z"] },
  { id: "signatures", label: "Signatures", icon: ["M5 6h14v12H5V6zm2 3h10v1.6H7V9zm0 3.2h7v1.6H7v-1.6z"] },
  { id: "campaigns", label: "Campaigns", icon: ["M4 8h16v8H4V8zm3 3h10v2H7v-2z"] },
  { id: "disclaimers", label: "Disclaimers", icon: ["M7 4h8l4 4v12H7V4zm8 1.6V9h3.4L15 5.6z"] },
  { id: "tester", label: "Apply Tester", icon: ["M5 7h14v10H5V7zm2 2v6h10V9H7z", "M9 12h6v1.5H9V12z"] },
  { id: "analytics", label: "Analytics", icon: ["M6 16V10h2.4v6H6zm4.8 0V7h2.4v9h-2.4zM15.6 16v-4H18v4h-2.4z"] },
  { id: "meeting", label: "Meeting Themes", icon: ["M4 8h11v8H4V8zm12 2.2 4-2v7.6l-4-2V10.2z"] },
];

const state = {
  route: "home" as Route,
  tab: "all" as "all" | "security" | "reorder",
  query: "",
  folderId: null as string | null,
  signatures: seedSignatures(),
  folders: FOLDERS.map((folder) => ({ ...folder })) as DemoFolder[],
  campaigns: CAMPAIGNS.map((item) => ({ ...item })) as DemoCampaign[],
  disclaimers: DISCLAIMERS.map((item) => ({ ...item })) as DemoDisclaimer[],
  selectedId: "sig-brand",
  menuId: null as string | null,
  testerMode: "server" as "server" | "client",
  testerFrom: PEOPLE[0]?.email ?? "",
  testerTo: "partner@external.example",
  testerRan: false,
  testerError: "",
  designer: null as { save: () => string; destroy: () => void } | null,
  loading: true,
  error: "",
  openGallery: false,
  draft: null as DemoSignature | null,
  rulesTab: "Overview",
  deleted: null as { signature: DemoSignature; index: number } | null,
  notice: "",
};

function esc(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function $(html: string): HTMLElement {
  const box = document.createElement("div");
  box.innerHTML = html;
  return box.firstElementChild as HTMLElement;
}

function routeFromHash(): Route {
  const hash = location.hash.replace("#/", "") || "home";
  const allowed: Route[] = ["home", "signatures", "campaigns", "disclaimers", "tester", "analytics", "meeting", "rules", "designer"];
  return (allowed as string[]).includes(hash) ? (hash as Route) : "home";
}

function go(route: Route): void {
  location.hash = `#/${route}`;
}

function openSignature(id: string): void {
  state.selectedId = id;
  if (routeFromHash() !== "designer") {
    go("designer");
    return;
  }
  if (state.designer) {
    state.designer.destroy();
    state.designer = null;
  }
  render();
}

function selected(): DemoSignature | undefined {
  return state.signatures.find((item) => item.id === state.selectedId) ?? (state.draft?.id === state.selectedId ? state.draft : undefined);
}

function startCreate(): void {
  const doc = { ...starterById("classic"), name: "New signature" };
  const id = `sig-${Date.now().toString(36)}`;
  state.draft = {
    id,
    name: "New signature",
    folderId: state.folderId,
    senders: "Everyone",
    channel: "Server-side · Microsoft 365",
    alwaysActive: true,
    recipients: "Any recipient",
    enabled: false,
    exceptions: "",
    document: { ...doc, id, name: "New signature" },
  };
  state.selectedId = id;
  state.openGallery = true;
  go("designer");
}

function visibleSignatures(): DemoSignature[] {
  return state.signatures.filter((item) => {
    if (state.folderId ? item.folderId !== state.folderId : item.folderId !== null) return false;
    if (!state.query) return true;
    return item.name.toLowerCase().includes(state.query.toLowerCase());
  });
}

function thumb(sig: DemoSignature): string {
  return renderHtml(sig.document, { person: SAMPLE_PERSON, brand: SAMPLE_BRAND, variant: "newMessage" });
}

function render(): void {
  state.route = routeFromHash();
  const app = document.getElementById("app");
  if (!app) return;
  if (state.loading) {
    app.replaceChildren(loadingView());
    return;
  }
  if (state.route !== "signatures") state.menuId = null;
  if (state.designer && state.route !== "designer") {
    state.designer.destroy();
    state.designer = null;
  }
  app.replaceChildren(shell());
  if (state.route === "designer") mountEditor();
  placeTabInk();
  fitVisiblePreviews();
  if (state.route === "signatures") {
    const search = document.querySelector<HTMLInputElement>(".search");
    if (search && document.activeElement !== search && state.query) {
      search.focus();
      search.setSelectionRange(state.query.length, state.query.length);
    }
  }
}

function fitVisiblePreviews(): void {
  for (const frame of Array.from(document.querySelectorAll<HTMLElement>(".sig-hero, .thumb"))) fitFrame(frame);
}

function loadingView(): HTMLElement {
  const root = document.createElement("div");
  root.className = "app";
  root.setAttribute("role", "status");
  const top = document.createElement("header");
  top.className = "top";
  const brand = document.createElement("div");
  brand.className = "brand";
  const mark = document.createElement("div");
  mark.className = "skeleton";
  mark.style.width = "32px";
  mark.style.height = "32px";
  const name = document.createElement("div");
  name.className = "skeleton";
  name.style.width = "120px";
  brand.append(mark, name);
  top.append(brand);
  const shellEl = document.createElement("div");
  shellEl.className = "shell";
  const navEl = document.createElement("nav");
  navEl.className = "nav";
  for (let i = 0; i < 6; i += 1) {
    const item = document.createElement("div");
    item.className = "skel-nav";
    navEl.append(item);
  }
  const mainEl = document.createElement("main");
  mainEl.className = "main";
  const title = document.createElement("strong");
  title.className = "sr-only";
  title.textContent = "Loading the SignOps console";
  mainEl.append(title);
  for (let i = 0; i < 3; i += 1) {
    const card = document.createElement("div");
    card.className = "skel-card";
    mainEl.append(card);
  }
  shellEl.append(navEl, mainEl);
  root.append(top, shellEl);
  return root;
}

function shell(): HTMLElement {
  const root = document.createElement("div");
  root.className = state.route === "designer" ? "app designer-focus" : "app";
  root.append(topBar(), body());
  return root;
}

function topBar(): HTMLElement {
  const top = document.createElement("header");
  top.className = "top";
  top.innerHTML = `
    <div class="brand">
      <img src="./assets/logo.svg" width="32" height="32" alt="" />
      <div><strong>SignOps</strong><span>Bright Harbor Co · prototype</span></div>
    </div>
    <div class="top-meta"><button type="button" class="cmd-launch" aria-label="Jump to" data-hint="Command menu" data-key="${shortcutLabel("K")}">Jump to</button><span class="badge ok">Healthy</span><span class="meta">218 / 230 licensed users covered</span></div>
  `;
  return top;
}

function body(): HTMLElement {
  const wrap = document.createElement("div");
  wrap.className = "shell";
  wrap.append(nav(), main());
  return wrap;
}

function navIcon(paths: string[]): SVGSVGElement {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "16");
  svg.setAttribute("height", "16");
  svg.setAttribute("aria-hidden", "true");
  for (const d of paths) {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", d);
    path.setAttribute("fill", "currentColor");
    svg.append(path);
  }
  return svg;
}

function nav(): HTMLElement {
  const navEl = document.createElement("nav");
  navEl.className = "nav";
  for (const item of NAV) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.append(navIcon(item.icon), document.createTextNode(item.label));
    if (state.route === item.id || (item.id === "signatures" && (state.route === "designer" || state.route === "rules"))) {
      btn.className = "active";
    }
    btn.addEventListener("click", () => go(item.id));
    navEl.append(btn);
  }
  return navEl;
}

function main(): HTMLElement {
  const mainEl = document.createElement("main");
  mainEl.className = state.route === "designer" ? "main designer-main" : "main";
  switch (state.route) {
    case "home":
      mainEl.append(homeView());
      break;
    case "signatures":
      mainEl.append(signaturesView());
      break;
    case "designer":
      mainEl.append(designerHost());
      break;
    case "rules":
      mainEl.append(rulesView());
      break;
    case "disclaimers":
      mainEl.append(disclaimersView());
      break;
    case "campaigns":
      mainEl.append(campaignsView());
      break;
    case "tester":
      mainEl.append(testerView());
      break;
    case "analytics":
      mainEl.append(placeholder("Analytics", "Reporting for signature use will land here. This prototype uses sample counts only."));
      break;
    case "meeting":
      mainEl.append(placeholder("Meeting Themes", "Video-call themes from the brand kit will land here. No live meeting integration in this prototype."));
      break;
    default: {
      const exhaustive: never = state.route;
      mainEl.append(placeholder("Unknown", String(exhaustive)));
    }
  }
  return mainEl;
}

function head(title: string, subtitle: string, actions: HTMLElement[] = []): HTMLElement {
  const box = document.createElement("div");
  box.className = "head";
  const left = document.createElement("div");
  left.innerHTML = `<h1>${esc(title)}</h1><div class="meta">${esc(subtitle)}</div>`;
  const right = document.createElement("div");
  right.className = "actions";
  right.append(...actions);
  box.append(left, right);
  return box;
}

function button(label: string, kind: "primary" | "secondary" | "danger" = "secondary"): HTMLButtonElement {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = `btn${kind === "primary" ? " primary" : kind === "danger" ? " danger" : ""}`;
  btn.textContent = label;
  return btn;
}

let tabInk = { left: 0, width: 0 };

function placeTabInk(): void {
  const track = document.querySelector<HTMLElement>(".tab-track");
  const active = track?.querySelector<HTMLElement>(".tab.active");
  if (!track || !active) {
    tabInk = { left: 0, width: 0 };
    return;
  }
  let ink = track.querySelector<HTMLElement>(".tab-ink");
  if (!ink) {
    ink = document.createElement("span");
    ink.className = "tab-ink";
    ink.setAttribute("aria-hidden", "true");
    track.prepend(ink);
  }
  const next = { left: active.offsetLeft, width: active.offsetWidth };
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduce && tabInk.width) {
    ink.style.transition = "none";
    ink.style.transform = `translateX(${tabInk.left}px)`;
    ink.style.width = `${tabInk.width}px`;
    void ink.offsetWidth;
    ink.style.transition = "";
  }
  ink.style.transform = `translateX(${next.left}px)`;
  ink.style.width = `${next.width}px`;
  tabInk = next;
}

function commandItems(): CommandItem[] {
  const items: CommandItem[] = [
    { id: "home", label: "Home", hint: "Console", run: () => go("home") },
    { id: "signatures", label: "Signatures", hint: "List", run: () => go("signatures") },
    { id: "tester", label: "Apply Tester", hint: "Simulation", run: () => go("tester") },
    { id: "campaigns", label: "Campaigns", hint: "Console", run: () => go("campaigns") },
    { id: "disclaimers", label: "Disclaimers", hint: "Console", run: () => go("disclaimers") },
  ];
  for (const sig of state.signatures) {
    items.push({
      id: sig.id,
      label: sig.name,
      hint: "Edit signature",
      run: () => openSignature(sig.id),
    });
  }
  return items;
}

function homeView(): HTMLElement {
  const box = document.createElement("div");
  const openSigs = button("Open signatures", "primary");
  openSigs.addEventListener("click", () => go("signatures"));
  box.append(head("Home", "Sample operations view for the Bright Harbor Co tenant.", [openSigs]));
  const kpis = document.createElement("div");
  kpis.className = "kpis";
  kpis.innerHTML = `
    <div class="card kpi"><span class="meta">Licensed users covered</span><strong>218 / 230</strong><span class="badge ok">Healthy</span></div>
    <div class="card kpi"><span class="meta">Signatures live</span><strong>${state.signatures.filter((item) => item.enabled).length}</strong><span class="badge">${state.signatures.length} total</span></div>
    <div class="card kpi"><span class="meta">Disclaimers live</span><strong>1</strong><span class="badge ok">Live</span></div>
    <div class="card kpi"><span class="meta">Last directory sync</span><strong>14m ago</strong><span class="badge">Sample</span></div>
  `;
  box.append(kpis);
  const grid = document.createElement("div");
  grid.className = "home-grid";
  const recent = document.createElement("div");
  recent.className = "panel";
  const recentTitle = document.createElement("strong");
  recentTitle.textContent = "Recent signatures";
  recent.append(recentTitle);
  const list = document.createElement("div");
  list.className = "recent";
  for (const sig of state.signatures.slice(0, 4)) {
    const item = document.createElement("button");
    item.type = "button";
    const name = document.createElement("span");
    name.textContent = sig.name;
    const status = document.createElement("span");
    status.className = `badge${sig.enabled ? " ok" : ""}`;
    status.textContent = sig.enabled ? "Live" : "Not applied";
    item.append(name, status);
    item.addEventListener("click", () => {
      state.selectedId = sig.id;
      go("designer");
    });
    list.append(item);
  }
  recent.append(list);
  const shortcuts = document.createElement("div");
  shortcuts.className = "panel";
  const shortcutTitle = document.createElement("strong");
  shortcutTitle.textContent = "Shortcuts";
  const shortcutCopy = document.createElement("p");
  shortcutCopy.className = "meta";
  shortcutCopy.textContent = "Create a signature, test a sender and recipient, or review disclaimers. All data on this site is fake.";
  shortcuts.append(shortcutTitle, shortcutCopy);
  const row = document.createElement("div");
  row.className = "row";
  for (const [label, run] of [
    ["Create signature", () => startCreate()],
    ["Run tester", () => go("tester")],
    ["Disclaimers", () => go("disclaimers")],
  ] as const) {
    const btn = button(label);
    btn.addEventListener("click", () => run());
    row.append(btn);
  }
  shortcuts.append(row);
  grid.append(recent, shortcuts);
  box.append(grid);
  return box;
}

function signaturesView(): HTMLElement {
  const box = document.createElement("div");
  const create = button("New Signature", "primary");
  create.addEventListener("click", () => startCreate());
  const importBtn = button("Import");
  const importInput = document.createElement("input");
  importInput.type = "file";
  importInput.accept = "application/json,.json";
  importInput.hidden = true;
  importInput.setAttribute("aria-label", "Import signature file");
  importBtn.addEventListener("click", () => importInput.click());
  importInput.addEventListener("change", () => {
    const file = importInput.files?.[0];
    if (!file) return;
    file.text().then((text) => {
      const doc = parseDocument(JSON.parse(text));
      const id = `sig-${Date.now().toString(36)}`;
      state.signatures.push({
        id,
        name: doc.name || "Imported signature",
        folderId: state.folderId,
        senders: "Everyone",
        channel: "Client-side · Microsoft 365",
        alwaysActive: true,
        recipients: "Any recipient",
        enabled: false,
        exceptions: "",
        document: { ...doc, id, name: doc.name || "Imported signature" },
      });
      state.notice = "Signature imported.";
      render();
    }).catch(() => {
      state.notice = "That file is not a SignOps signature document.";
      render();
    });
  });
  const folderBtn = button("New Folder");
  folderBtn.addEventListener("click", () => {
    const name = window.prompt("Folder name");
    if (!name?.trim()) return;
    state.folders.push({ id: `folder-${Date.now().toString(36)}`, name: name.trim() });
    render();
  });
  box.append(head("Signatures", "Signatures are displayed below in the order in which they are evaluated.", [create, importBtn, folderBtn, importInput]));
  if (state.notice) box.append($(`<div class="panel" role="status">${esc(state.notice)}</div>`));
  if (state.deleted) {
    const undo = button("Undo delete", "primary");
    undo.addEventListener("click", () => {
      if (!state.deleted) return;
      state.signatures.splice(state.deleted.index, 0, state.deleted.signature);
      state.deleted = null;
      render();
    });
    const bar = document.createElement("div");
    bar.className = "panel row";
    bar.append(document.createTextNode("Signature deleted."), undo);
    box.append(bar);
  }
  const tabs = document.createElement("div");
  tabs.className = "tabs tab-track";
  for (const [id, label] of [
    ["all", "All"],
    ["security", "Security"],
    ["reorder", "Reorder"],
  ] as const) {
    const tab = document.createElement("button");
    tab.type = "button";
    tab.className = `tab${state.tab === id ? " active" : ""}`;
    tab.textContent = label;
    tab.addEventListener("click", () => {
      state.tab = id;
      if (id === "all") state.folderId = null;
      render();
    });
    tabs.append(tab);
  }
  const search = document.createElement("input");
  search.className = "search";
  search.placeholder = "Search signatures";
  search.setAttribute("aria-label", "Search signatures");
  search.value = state.query;
  search.addEventListener("input", () => {
    state.query = search.value;
    render();
    const next = document.querySelector<HTMLInputElement>(".search");
    next?.focus();
    next?.setSelectionRange(state.query.length, state.query.length);
  });
  const filters = document.createElement("div");
  filters.className = "tabs";
  filters.append(tabs, search);
  box.append(filters);
  if (state.folderId) {
    const back = button("Back to all signatures");
    back.addEventListener("click", () => {
      state.folderId = null;
      render();
    });
    box.append(back);
  }
  if (state.tab === "security") {
    box.append($(`<div class="panel"><strong>Security</strong><p class="meta">Admins can restrict which editors see each signature. Sample: Nia Voss can edit Brand kit signature. Cal Remy can view only.</p></div>`));
    return box;
  }
  if (state.tab === "reorder") {
    const list = document.createElement("div");
    state.signatures.forEach((sig, index) => {
      const row = document.createElement("div");
      row.className = "panel row";
      row.append(document.createTextNode(`${index + 1}. ${sig.name}`));
      const up = button("Move up");
      const down = button("Move down");
      up.disabled = index === 0;
      down.disabled = index === state.signatures.length - 1;
      up.addEventListener("click", () => {
        const prev = state.signatures[index - 1];
        if (!prev) return;
        state.signatures[index - 1] = sig;
        state.signatures[index] = prev;
        render();
      });
      down.addEventListener("click", () => {
        const next = state.signatures[index + 1];
        if (!next) return;
        state.signatures[index + 1] = sig;
        state.signatures[index] = next;
        render();
      });
      row.append(up, down);
      list.append(row);
    });
    box.append(list);
    return box;
  }
  if (!state.folderId) {
    for (const folder of state.folders) {
      const card = document.createElement("div");
      card.className = "panel row";
      card.innerHTML = `<strong>${esc(folder.name)}</strong><span class="badge">Folder</span>`;
      const open = button("Open");
      open.addEventListener("click", () => {
        state.folderId = folder.id;
        render();
      });
      card.append(open);
      box.append(card);
    }
  }
  const visible = visibleSignatures();
  if (!visible.length && (state.folderId || state.query)) {
    const empty = document.createElement("div");
    empty.className = "panel empty";
    const title = document.createElement("strong");
    title.textContent = state.query ? "No signatures match this search" : "This folder is empty";
    const copy = document.createElement("p");
    copy.className = "meta";
    copy.textContent = state.query
      ? "Clear the search or create a signature."
      : "Move a signature into this folder, or create one here.";
    empty.append(title, copy);
    box.append(empty);
  }
  for (const sig of visible) {
    box.append(signatureCard(sig));
  }
  return box;
}

function signatureCard(sig: DemoSignature): HTMLElement {
  const card = document.createElement("article");
  card.className = "card sig";
  const thumbEl = document.createElement("div");
  thumbEl.className = "sig-hero";
  thumbEl.innerHTML = thumb(sig);
  const info = document.createElement("div");
  info.className = "sig-body";
  info.innerHTML = `<div class="sig-name"><strong>${esc(sig.name)}</strong><span class="badge${sig.enabled ? " ok" : ""}">${sig.enabled ? "Live" : "Not applied"}</span></div>
    <div class="sig-meta">
      <div class="sig-meta-row"><span class="meta">Senders</span><span>${esc(sig.senders)}</span></div>
      <div class="sig-meta-row"><span class="meta">Channel</span><span>${esc(sig.enabled ? sig.channel : "Not applied")}</span></div>
      <div class="sig-meta-row"><span class="meta">Schedule</span><span>${sig.alwaysActive ? "Always on" : "Date range applies"}</span></div>
      <div class="sig-meta-row"><span class="meta">Recipients</span><span>${esc(sig.recipients)}</span></div>
    </div>`;
  const actions = document.createElement("div");
  actions.className = "actions menu";
  const edit = button("Edit Signature", "primary");
  edit.addEventListener("click", () => {
    state.selectedId = sig.id;
    go("designer");
  });
  const rules = button("Edit Rules");
  rules.addEventListener("click", () => {
    state.selectedId = sig.id;
    go("rules");
  });
  const more = button("More");
  more.addEventListener("click", () => {
    state.menuId = state.menuId === sig.id ? null : sig.id;
    render();
  });
  actions.append(edit, rules, more);
  if (state.menuId === sig.id) {
    const menu = document.createElement("div");
    menu.className = "menu-list";
    for (const [label, fn] of [
      ["Duplicate", () => duplicateSig(sig)],
      ["Move", () => moveSig(sig)],
      ["Export", () => exportSig(sig)],
      ["Delete", () => deleteSig(sig)],
    ] as const) {
      const item = document.createElement("button");
      item.type = "button";
      item.textContent = label;
      item.addEventListener("click", fn);
      menu.append(item);
    }
    actions.append(menu);
  }
  card.append(thumbEl, info, actions);
  return card;
}

function duplicateSig(sig: DemoSignature): void {
  const id = `sig-${Date.now().toString(36)}`;
  state.signatures.push({
    ...sig,
    id,
    name: `${sig.name} copy`,
    document: { ...sig.document, id, name: `${sig.name} copy` },
  });
  state.menuId = null;
  render();
}

function moveSig(sig: DemoSignature): void {
  sig.folderId = sig.folderId ? null : "folder-sales";
  state.menuId = null;
  render();
}

function exportSig(sig: DemoSignature): void {
  const blob = new Blob([JSON.stringify(sig.document, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${sig.id}.json`;
  a.click();
  URL.revokeObjectURL(url);
  state.menuId = null;
  render();
}

function deleteSig(sig: DemoSignature): void {
  if (!window.confirm(`Delete ${sig.name}?`)) return;
  const index = state.signatures.findIndex((item) => item.id === sig.id);
  state.signatures = state.signatures.filter((item) => item.id !== sig.id);
  state.deleted = index >= 0 ? { signature: sig, index } : null;
  state.menuId = null;
  render();
}

function designerHost(): HTMLElement {
  const box = document.createElement("div");
  const host = document.createElement("div");
  host.id = "designer-host";
  box.append(host);
  return box;
}

function mountEditor(): void {
  const host = document.getElementById("designer-host");
  const sig = selected();
  if (!host) return;
  if (!sig || !window.SignOpsDesigner) {
    const error = document.createElement("div");
    error.className = "panel error";
    error.setAttribute("role", "alert");
    const title = document.createElement("strong");
    title.textContent = "The designer could not open";
    const copy = document.createElement("p");
    copy.className = "meta";
    copy.textContent = sig ? "The editor script did not load." : "No signature is selected.";
    const back = button("Back to signatures", "primary");
    back.addEventListener("click", () => go("signatures"));
    error.append(title, copy, back);
    host.append(error);
    return;
  }
  try {
    const startInGallery = state.openGallery;
    state.openGallery = false;
    const starterId = sig.id === "sig-banner" ? "promo" : sig.id === "sig-reply" ? "compact" : sig.id === "sig-brand" ? "classic" : "";
    const preview = starterId ? starterPreview(starterId) : null;
    state.designer = window.SignOpsDesigner.mountDesigner(host, {
      document: sig.document,
      person: preview?.person,
      brand: preview?.brand,
      startInGallery,
      onSave(json) {
        sig.document = parseDocument(JSON.parse(json));
        sig.name = sig.document.name;
        if (state.draft?.id === sig.id) {
          state.signatures.unshift(sig);
          state.draft = null;
        }
      },
      onClose() {
        if (state.draft?.id === sig.id) state.draft = null;
        go("signatures");
      },
    });
  } catch {
    state.error = "This signature document could not be opened.";
    const error = document.createElement("div");
    error.className = "panel error";
    error.setAttribute("role", "alert");
    error.textContent = state.error;
    host.append(error);
  }
}

function rulesView(): HTMLElement {
  const sig = selected();
  const box = document.createElement("div");
  const back = button("Back to signatures");
  back.addEventListener("click", () => go("signatures"));
  const edit = button("Edit Signature", "primary");
  edit.addEventListener("click", () => go("designer"));
  box.append(head("Edit Rules", sig ? sig.name : "No signature selected", [back, edit]));
  if (!sig) return box;
  const tabs = ["Overview", "Senders", "Exceptions", "Recipients", "Date/Time", "Advanced Rules", "Enable"];
  const tabRow = document.createElement("div");
  tabRow.className = "tabs";
  for (const label of tabs) {
    const tab = document.createElement("button");
    tab.type = "button";
    tab.className = `tab${state.rulesTab === label ? " active" : ""}`;
    tab.textContent = label;
    tab.addEventListener("click", () => {
      const current = box.querySelector<HTMLElement>(".panel");
      if (current) applyRules(sig, current);
      state.rulesTab = label;
      render();
    });
    tabRow.append(tab);
  }
  box.append(tabRow);
  const panel = document.createElement("div");
  panel.className = "panel";
  panel.append(rulesPanel(sig));
  const save = button("Save", "primary");
  save.addEventListener("click", () => {
    applyRules(sig, panel);
    go("signatures");
  });
  panel.append(save);
  box.append(panel);
  return box;
}

function rulesPanel(sig: DemoSignature): HTMLElement {
  const panel = document.createElement("div");
  switch (state.rulesTab) {
    case "Overview":
      panel.innerHTML = `<div class="thumb">${thumb(sig)}</div><p class="meta">Senders: ${esc(sig.senders)}. Recipients: ${esc(sig.recipients)}. ${sig.enabled ? "Enabled" : "Not applied"}.</p>`;
      break;
    case "Senders":
      panel.innerHTML = `<label class="field">Senders <input data-rule="senders" value="${esc(sig.senders)}" /></label>`;
      break;
    case "Exceptions":
      panel.innerHTML = `<label class="field">Do not apply to <input data-rule="exceptions" value="${esc(sig.exceptions)}" placeholder="name or group" /></label><p class="meta">Exceptions skip this signature for the named people.</p>`;
      break;
    case "Recipients":
      panel.innerHTML = `<label class="field">Recipients <select data-rule="recipients"><option ${sig.recipients === "Any recipient" ? "selected" : ""}>Any recipient</option><option ${sig.recipients === "External recipients" ? "selected" : ""}>External recipients</option><option ${sig.recipients === "Internal only" ? "selected" : ""}>Internal only</option></select></label>`;
      break;
    case "Date/Time":
      panel.innerHTML = `<label class="field">Schedule <select data-rule="schedule"><option ${sig.alwaysActive ? "selected" : ""}>Always on</option><option ${sig.alwaysActive ? "" : "selected"}>Date range applies</option></select></label>`;
      break;
    case "Advanced Rules":
      panel.innerHTML = `<label class="field">Channel <select data-rule="channel"><option ${sig.channel.startsWith("Server-side") ? "selected" : ""}>Server-side · Microsoft 365</option><option ${sig.channel.startsWith("Client-side") ? "selected" : ""}>Client-side · Microsoft 365</option></select></label>`;
      break;
    case "Enable":
      panel.innerHTML = `<label class="field">Enable <select data-rule="enabled"><option value="on" ${sig.enabled ? "selected" : ""}>Enabled</option><option value="off" ${sig.enabled ? "" : "selected"}>Not applied</option></select></label>`;
      break;
    default:
      panel.innerHTML = `<p class="meta">Choose a rules tab.</p>`;
  }
  return panel;
}

function applyRules(sig: DemoSignature, panel: HTMLElement): void {
  const senders = panel.querySelector<HTMLInputElement>("[data-rule=senders]");
  const recipients = panel.querySelector<HTMLSelectElement>("[data-rule=recipients]");
  const schedule = panel.querySelector<HTMLSelectElement>("[data-rule=schedule]");
  const channel = panel.querySelector<HTMLSelectElement>("[data-rule=channel]");
  const enabled = panel.querySelector<HTMLSelectElement>("[data-rule=enabled]");
  const exceptions = panel.querySelector<HTMLInputElement>("[data-rule=exceptions]");
  if (senders) sig.senders = senders.value;
  if (exceptions) sig.exceptions = exceptions.value;
  if (recipients) sig.recipients = recipients.value;
  if (schedule) sig.alwaysActive = schedule.value === "Always on";
  if (channel) sig.channel = channel.value;
  if (enabled) sig.enabled = enabled.value === "on";
}

function disclaimersView(): HTMLElement {
  const box = document.createElement("div");
  const create = button("Create Disclaimer", "primary");
  create.addEventListener("click", () => {
    state.disclaimers.push({
      id: `disc-${Date.now().toString(36)}`,
      name: "New disclaimer",
      text: "Plain-text notice for outbound mail.",
      status: "Disabled",
      recipients: "Any recipient",
    });
    render();
  });
  box.append(head("Disclaimers", "Plain-text notices applied after the signature.", [create]));
  for (const item of state.disclaimers) {
    const card = document.createElement("div");
    card.className = "panel";
    const name = document.createElement("input");
    name.value = item.name;
    name.setAttribute("aria-label", "Disclaimer name");
    name.addEventListener("change", () => {
      item.name = name.value;
    });
    const text = document.createElement("textarea");
    text.value = item.text;
    text.setAttribute("aria-label", "Disclaimer text");
    text.addEventListener("change", () => {
      item.text = text.value;
    });
    const remove = button("Delete", "danger");
    remove.addEventListener("click", () => {
      state.disclaimers = state.disclaimers.filter((entry) => entry.id !== item.id);
      render();
    });
    card.append(name, document.createTextNode(` ${item.status} `), text, remove);
    box.append(card);
  }
  return box;
}

function campaignsView(): HTMLElement {
  const box = document.createElement("div");
  const create = button("Create Campaign", "primary");
  create.addEventListener("click", () => {
    state.campaigns.push({
      id: `camp-${Date.now().toString(36)}`,
      name: "New campaign",
      label: "Read the update",
      status: "Scheduled",
      window: "1 Jan 2027 – 31 Mar 2027",
    });
    render();
  });
  box.append(head("Campaigns", "Time-boxed banners appended after a signature.", [create]));
  for (const item of state.campaigns) {
    const status = campaignStatus(item.window);
    const card = document.createElement("div");
    card.className = "panel";
    const name = document.createElement("input");
    name.value = item.name;
    name.setAttribute("aria-label", "Campaign name");
    name.addEventListener("change", () => {
      item.name = name.value;
    });
    const remove = button("Delete", "danger");
    remove.addEventListener("click", () => {
      state.campaigns = state.campaigns.filter((entry) => entry.id !== item.id);
      render();
    });
    card.append(name, $(`<span class="badge ${status === "Live" ? "ok" : ""}">${esc(status)}</span>`), $(`<p>${esc(item.label)}</p><div class="meta">${esc(item.window)}</div>`), remove);
    box.append(card);
  }
  return box;
}

function testerView(): HTMLElement {
  const box = document.createElement("div");
  box.append(head("Apply Tester", "Simulation only. No email is sent. Dark mode is not part of this test."));
  const modes = document.createElement("div");
  modes.className = "tabs tab-track";
  for (const [id, label] of [
    ["server", "Server-side"],
    ["client", "Client-side"],
  ] as const) {
    const tab = document.createElement("button");
    tab.type = "button";
    tab.className = `tab${state.testerMode === id ? " active" : ""}`;
    tab.textContent = label;
    tab.addEventListener("click", () => {
      const from = document.querySelector<HTMLInputElement>("#from");
      const to = document.querySelector<HTMLInputElement>("#to");
      if (from) state.testerFrom = from.value;
      if (to) state.testerTo = to.value;
      state.testerMode = id;
      render();
    });
    modes.append(tab);
  }
  box.append(modes);
  const form = document.createElement("div");
  form.className = "panel";
  form.innerHTML = `
    <label class="field">From <input id="from" value="${esc(state.testerFrom)}" /></label>
    <label class="field">To <input id="to" value="${esc(state.testerTo)}" /></label>
  `;
  const run = button("Test", "primary");
  run.addEventListener("click", () => {
    const from = form.querySelector("#from") as HTMLInputElement | null;
    const to = form.querySelector("#to") as HTMLInputElement | null;
    state.testerFrom = from?.value ?? "";
    state.testerTo = to?.value ?? "";
    state.testerError = testerInputError(state.testerFrom, state.testerTo);
    state.testerRan = !state.testerError;
    render();
  });
  form.append(run);
  box.append(form);
  if (state.testerError) box.append($(`<div class="panel error" role="alert">${esc(state.testerError)}</div>`));
  if (state.testerRan) box.append(testerResults());
  return box;
}

function testerResults(): HTMLElement {
  const box = document.createElement("div");
  box.className = "panel";
  const external = !state.testerTo.endsWith("@brightharbor.example");
  for (const sig of state.signatures.filter((item) => item.folderId === null)) {
    const senderOk = sig.senders === "Everyone" || sig.senders.toLowerCase().includes("maya") && state.testerFrom.includes("maya") || sig.senders.toLowerCase().includes(state.testerFrom.split("@")[0] ?? "");
    const recipientOk = sig.recipients === "Any recipient" || (sig.recipients === "External recipients" && external);
    const channelOk = channelMatches(sig.channel, state.testerMode);
    const applied = sig.enabled && senderOk && recipientOk && channelOk;
    const row = document.createElement("div");
    row.className = "result";
    row.innerHTML = `
      <strong>${esc(sig.name)}</strong>
      <div class="${applied ? "ok" : "fail"}">${applied ? "Signature applied" : "Signature not applied"}</div>
      <div class="meta">Enabled: ${sig.enabled ? "pass" : "fail"} · Senders: ${senderOk ? "pass" : "fail"} · Recipients: ${recipientOk ? "pass" : "fail"} · Channel: ${channelOk ? "pass" : "fail"} · Date/Time: pass</div>
    `;
    box.append(row);
  }
  for (const item of state.disclaimers) {
    box.append($(`<div class="result"><strong>${esc(item.name)}</strong><div class="${item.status === "Live" ? "ok" : "fail"}">${item.status === "Live" ? "Disclaimer applied" : "Disclaimer not applied"}</div></div>`));
  }
  return box;
}

function placeholder(title: string, text: string): HTMLElement {
  const box = document.createElement("div");
  box.append(head(title, text));
  box.append($(`<div class="panel"><p class="meta">This destination is in the console map so the prototype can be clicked end to end. Live data is out of scope.</p></div>`));
  return box;
}

const commandMenu = installCommandMenu(commandItems);
document.addEventListener("click", (event) => {
  const target = event.target;
  if (target instanceof HTMLElement && target.closest(".cmd-launch")) commandMenu.toggle();
});
window.addEventListener("resize", fitVisiblePreviews);
window.addEventListener("hashchange", render);
window.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && state.menuId) {
    state.menuId = null;
    render();
  }
});
if (!location.hash) location.hash = "#/home";
render();
window.setTimeout(() => {
  state.loading = false;
  render();
}, 180);

void STARTERS;
