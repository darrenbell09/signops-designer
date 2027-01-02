import {
  SOCIAL_NETWORKS,
  URL_TOKENS,
  addSocialItem,
  isHttpsUrl,
  moveSocialItem,
  networkInfo,
  patchSocialItem,
  removeSocialItem,
} from "../model/social.ts";
import type { BrandColor, BrandKit, SocialBlock, SocialItem } from "../model/types.ts";
import { FIELD_TOKENS } from "../model/tokens.ts";
import { brandSocialIconSrc } from "../render/social.ts";
import { el } from "./dom.ts";

type Patch = (networks: SocialItem[]) => void;

function field(label: string, control: HTMLElement): HTMLElement {
  const wrap = el("div", { class: "sod-field" });
  wrap.append(el("span", {}, label), control);
  return wrap;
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

function swatches(brand: BrandKit, current: BrandColor, onPick: (value: BrandColor) => void): HTMLElement {
  const group = el("div", { class: "sod-swatches", role: "group", "aria-label": "Icon color" });
  const colors: Record<BrandColor, string> = { primary: brand.primary, accent: brand.accent, ink: brand.ink, muted: brand.muted };
  for (const value of ["primary", "accent", "ink", "muted"] as const) {
    const btn = el("button", { class: "sod-swatch", type: "button", "aria-label": value, "aria-pressed": current === value ? "true" : "false" });
    btn.style.background = colors[value];
    btn.addEventListener("click", () => onPick(value));
    group.append(btn);
  }
  return group;
}

function itemRow(item: SocialItem, items: SocialItem[], patch: Patch): HTMLElement {
  const row = el("div", { class: "sod-social-item" });
  const head = el("div", { class: "sod-social-head" });
  head.append(el("strong", {}, networkInfo(item.network).label));
  const up = el("button", { class: "sod-btn", type: "button", "aria-label": `Move ${networkInfo(item.network).label} up` }, "Up");
  const down = el("button", { class: "sod-btn", type: "button", "aria-label": `Move ${networkInfo(item.network).label} down` }, "Down");
  const remove = el("button", { class: "sod-btn", type: "button", "aria-label": `Remove ${networkInfo(item.network).label}` }, "Remove");
  up.addEventListener("click", () => patch(moveSocialItem(items, item.id, -1)));
  down.addEventListener("click", () => patch(moveSocialItem(items, item.id, 1)));
  remove.addEventListener("click", () => patch(removeSocialItem(items, item.id)));
  head.append(up, down, remove);
  row.append(head);

  const mode = item.link.kind === "url" ? "Fixed URL" : "Profile field";
  row.append(field("Link", segment(["Profile field", "Fixed URL"], mode, (value) => {
    if (value === "Fixed URL") {
      const url = item.link.kind === "url" ? item.link.url : "";
      patch(patchSocialItem(items, item.id, { link: { kind: "url", url } }));
      return;
    }
    patch(patchSocialItem(items, item.id, { link: { kind: "token", token: networkInfo(item.network).token } }));
  })));

  if (item.link.kind === "token") {
    const select = el("select", { "aria-label": `${networkInfo(item.network).label} profile field` });
    for (const token of URL_TOKENS) {
      const option = el("option", { value: token }, FIELD_TOKENS.find((item) => item.key === token)?.label ?? token);
      if (token === item.link.token) option.selected = true;
      select.append(option);
    }
    select.addEventListener("change", () => {
      patch(patchSocialItem(items, item.id, { link: { kind: "token", token: select.value } }));
    });
    row.append(field("Profile field", select));
  } else {
    const input = el("input", { type: "url", value: item.link.url, "aria-label": `${networkInfo(item.network).label} URL` });
    input.value = item.link.url;
    const note = el("p", { class: "sod-note" }, "Use an https URL. Company pages are fine.");
    input.addEventListener("change", () => {
      if (!isHttpsUrl(input.value)) {
        input.setAttribute("aria-invalid", "true");
        note.textContent = "Enter a full https URL.";
        return;
      }
      input.removeAttribute("aria-invalid");
      patch(patchSocialItem(items, item.id, { link: { kind: "url", url: input.value.trim() } }));
    });
    row.append(field("https URL", input), note);
  }
  return row;
}

export function renderSocialInspector(
  pane: HTMLElement,
  brand: BrandKit,
  block: SocialBlock,
  patchBlock: (patch: Partial<SocialBlock>) => void,
): void {
  const patchNetworks: Patch = (networks) => patchBlock({ networks });
  pane.append(el("p", { class: "sod-label" }, "NETWORKS"));
  pane.append(el("p", { class: "sod-note" }, "An icon stays hidden until its profile field or https URL has a link."));
  for (const item of block.networks) pane.append(itemRow(item, block.networks, patchNetworks));

  pane.append(el("p", { class: "sod-label" }, "ADD NETWORK"));
  pane.append(networkPicker(block.networks, patchNetworks));

  pane.append(field("Icon style", segment(["Brand", "Mono", "Circle", "Square"], styleLabel(block.iconStyle), (value) => {
    if (value === "Brand") patchBlock({ iconStyle: "brand" });
    if (value === "Mono") patchBlock({ iconStyle: "mono" });
    if (value === "Circle") patchBlock({ iconStyle: "badge-circle" });
    if (value === "Square") patchBlock({ iconStyle: "badge-square" });
  })));
  pane.append(field("Icon color", swatches(brand, block.color, (color) => patchBlock({ color }))));
}

function networkPicker(items: SocialItem[], patch: Patch): HTMLElement {
  const used = new Set(items.map((item) => item.network));
  const grid = el("div", { class: "sod-social-picker", role: "group", "aria-label": "Add network" });
  for (const network of SOCIAL_NETWORKS) {
    const added = used.has(network.id);
    const btn = el("button", {
      class: `sod-social-pick${added ? " is-added" : ""}`,
      type: "button",
      "aria-label": added ? `${network.label} already added` : `Add ${network.label}`,
    });
    if (added) {
      btn.setAttribute("aria-disabled", "true");
      btn.title = `${network.label} is already on this signature`;
    }
    const icon = el("img", {
      class: "sod-social-pick-icon",
      src: brandSocialIconSrc(network.id),
      alt: "",
      width: "26",
      height: "26",
      decoding: "async",
    });
    const label = el("span", { class: "sod-social-pick-label" }, network.label);
    btn.append(icon, label);
    if (added) btn.append(el("span", { class: "sod-social-pick-added" }, "Added"));
    if (!added) {
      btn.addEventListener("click", () => patch(addSocialItem(items, network.id)));
    }
    grid.append(btn);
  }
  return grid;
}

function styleLabel(style: SocialBlock["iconStyle"]): string {
  switch (style) {
    case "brand":
      return "Brand";
    case "mono":
      return "Mono";
    case "badge-circle":
      return "Circle";
    case "badge-square":
      return "Square";
    default: {
      const exhaustive: never = style;
      return exhaustive;
    }
  }
}
