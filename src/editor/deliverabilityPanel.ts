import { checkDeliverability } from "../checks/deliverability.ts";
import type { BrandKit, DeliverabilityWarning, Person, SignatureDocument } from "../model/types.ts";
import { renderHtml } from "../render/html.ts";
import { el } from "./dom.ts";

export type DeliverabilityActions = {
  selectBlock: (id: string) => void;
  useLightLogoVariant: () => void;
};

function item(kind: "ok" | "warn" | "info", message: string, action?: HTMLElement): HTMLElement {
  const row = el("div", { class: `sod-check-item sod-check-${kind}` });
  row.append(el("span", { class: "sod-check-dot", "aria-hidden": "true" }), el("span", { class: "sod-check-msg" }, message));
  if (action) row.append(action);
  return row;
}

export function renderDeliverabilityPanel(
  doc: SignatureDocument,
  person: Person,
  brand: BrandKit,
  actions: DeliverabilityActions,
): HTMLElement {
  const html = renderHtml(doc, { person, brand, variant: "newMessage" });
  const warnings = checkDeliverability(doc, html, brand);
  const pane = document.createElement("details");
  pane.className = "sod-deliverability";
  pane.open = true;
  pane.setAttribute("role", "region");
  pane.setAttribute("aria-label", "Deliverability check");
  const summary = document.createElement("summary");
  summary.append(document.createTextNode("Deliverability check"));
  if (warnings.length) {
    summary.append(el("span", { class: "sod-deliverability-count" }, `• ${warnings.length} warning${warnings.length === 1 ? "" : "s"}`));
  }
  pane.append(summary);
  const body = el("div", { class: "sod-deliverability-body" });

  body.append(item("ok", "Width fits the Outlook desktop template"));
  const unresolved = warnings.filter((w) => w.code === "unknown_token");
  if (!unresolved.length) body.append(item("ok", `All fields resolve for ${person.display_name || person.email || "preview user"}`));

  for (const warning of warnings) {
    const fix =
      warning.code === "dark_logo_dark_mode"
        ? (() => {
            const btn = el("button", { class: "sod-btn sod-check-fix", type: "button" }, "Use light logo variant");
            btn.addEventListener("click", () => actions.useLightLogoVariant());
            return btn;
          })()
        : undefined;
    const row = item("warn", shortMessage(warning), fix);
    if (warning.blockId) {
      row.classList.add("is-clickable");
      row.tabIndex = 0;
      row.setAttribute("role", "button");
      row.addEventListener("click", (event) => {
        if (event.target instanceof HTMLElement && event.target.closest("button")) return;
        if (warning.blockId) actions.selectBlock(warning.blockId);
      });
      row.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          if (warning.blockId) actions.selectBlock(warning.blockId);
        }
      });
    }
    body.append(row);
  }

  if (!warnings.length) body.append(item("info", "No deliverability warnings for this layout."));
  pane.append(body);
  return pane;
}

function shortMessage(warning: DeliverabilityWarning): string {
  if (warning.code === "dark_logo_dark_mode") return "Logo may disappear on dark backgrounds";
  return warning.message;
}
