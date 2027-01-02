import type { DropTarget } from "../model/types.ts";
import { collectDropHits, resolveDropHit, type DropGuide } from "./dropHit.ts";

type DragSession = {
  payload: string;
  label: string;
  startX: number;
  startY: number;
  active: boolean;
  ghost: HTMLElement | null;
};

function guideText(guide: DropGuide): string {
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

function paint(drop: HTMLElement, guide: DropGuide, rect: DOMRect | null): void {
  let overlay = drop.querySelector<HTMLElement>(".sod-drop-guide");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.className = "sod-drop-guide";
    overlay.setAttribute("aria-hidden", "true");
    const label = document.createElement("span");
    label.className = "sod-drop-guide-label";
    overlay.append(label);
    drop.append(overlay);
  }
  overlay.dataset.guide = guide;
  overlay.hidden = false;
  const label = overlay.querySelector(".sod-drop-guide-label");
  if (label) label.textContent = guideText(guide);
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

function hide(drop: HTMLElement | null): void {
  const overlay = drop?.querySelector<HTMLElement>(".sod-drop-guide");
  if (overlay) overlay.hidden = true;
  for (const node of Array.from(drop?.querySelectorAll(".sod-land") ?? [])) node.remove();
}

export function clearDesignerDrag(root: Element | null): void {
  if (!(root instanceof HTMLElement)) return;
  root.classList.remove("sod-dragging");
  root.querySelectorAll(".dragging").forEach((node) => node.classList.remove("dragging"));
  const drop = root.querySelector<HTMLElement>(".sod-drop");
  hide(drop);
  for (const ghost of Array.from(document.querySelectorAll(".sod-drag-ghost"))) ghost.remove();
}

export function bindPointerDrag(
  source: HTMLElement,
  payload: string,
  label: string,
  root: HTMLElement | null,
  onDrop: (payload: string, target: DropTarget) => void,
): void {
  source.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    const target = event.target;
    if (target instanceof HTMLElement) {
      const button = target.closest("button");
      if (button && button !== source) return;
      if (target.closest("a, .sod-mini, .sod-inline, .sod-split")) return;
    }
    const host = (root ?? source.closest(".sod-root")) as HTMLElement | null;
    if (!host) return;
    const session: DragSession = {
      payload,
      label,
      startX: event.clientX,
      startY: event.clientY,
      active: false,
      ghost: null,
    };
    const move = (moveEvent: PointerEvent) => {
      const dx = moveEvent.clientX - session.startX;
      const dy = moveEvent.clientY - session.startY;
      if (!session.active && Math.hypot(dx, dy) < 5) return;
      if (!session.active) {
        session.active = true;
        source.setAttribute("draggable", "false");
        host.classList.add("sod-dragging");
        session.ghost = document.createElement("div");
        session.ghost.className = "sod-drag-ghost";
        session.ghost.textContent = session.label;
        document.body.append(session.ghost);
        source.setPointerCapture?.(event.pointerId);
      }
      if (session.ghost) {
        session.ghost.style.left = `${moveEvent.clientX}px`;
        session.ghost.style.top = `${moveEvent.clientY}px`;
      }
      const drop = host.querySelector<HTMLElement>(".sod-drop");
      if (!drop) return;
      const hits = collectDropHits(drop);
      const hit = resolveDropHit(moveEvent.clientX, moveEvent.clientY, hits.blocks, hits.columns, hits.rows);
      paint(drop, hit.guide, hit.rect as DOMRect | null);
    };
    const finish = (upEvent: PointerEvent | null, dropNow: boolean) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("blur", cancel);
      const drop = host.querySelector<HTMLElement>(".sod-drop");
      const wasActive = session.active;
      if (dropNow && wasActive && drop && upEvent) {
        const hits = collectDropHits(drop);
        const hit = resolveDropHit(upEvent.clientX, upEvent.clientY, hits.blocks, hits.columns, hits.rows);
        if (host.dataset.htmlDrop === "1") {
          clearDesignerDrag(host);
          source.setAttribute("draggable", "true");
          return;
        }
        host.dataset.pointerDrop = "1";
        window.setTimeout(() => {
          delete host.dataset.pointerDrop;
        }, 300);
        clearDesignerDrag(host);
        source.setAttribute("draggable", "true");
        source.addEventListener(
          "click",
          (clickEvent) => {
            clickEvent.preventDefault();
            clickEvent.stopPropagation();
          },
          { capture: true, once: true },
        );
        onDrop(session.payload, hit.target);
        return;
      }
      clearDesignerDrag(host);
      if (wasActive) source.setAttribute("draggable", "true");
    };
    const up = (upEvent: PointerEvent) => finish(upEvent, true);
    const cancel = () => finish(null, false);
    const onKey = (keyEvent: KeyboardEvent) => {
      if (keyEvent.key === "Escape") cancel();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("keydown", onKey);
    window.addEventListener("blur", cancel);
  });
}
