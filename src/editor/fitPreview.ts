export const FIT_MARGIN = 40;
export const ARTBOARD_MIN_HEIGHT = 220;
/** Fit may enlarge the card on a wide canvas, up to this scale. */
export const FIT_MAX_SCALE = 1.75;
/** Scale up only when the canvas is wide enough for a large-screen hero. */
export const FIT_SCALE_UP_MIN_WIDTH = 1400;
export const ARTBOARD_SIGNATURE_RATIO = 1.6;

export function previewScale(available: number, needed: number): number {
  if (!(available > 0) || !(needed > available)) return 1;
  return available / needed;
}

/**
 * Fit shrinks the whole card when the canvas is narrower than the email width.
 * On a wide canvas it scales the card up, capped at FIT_MAX_SCALE.
 */
export function fitScale(availableW: number, neededW: number): number {
  if (!(availableW > 0) || !(neededW > 0)) return 1;
  if (availableW < neededW) return availableW / neededW;
  if (availableW < FIT_SCALE_UP_MIN_WIDTH) return 1;
  return Math.min(FIT_MAX_SCALE, availableW / neededW);
}

/** Unscaled card height so the artboard fills the canvas after zoom. */
export function artboardHeight(availableH: number, scale: number, chrome = 0, signatureH = 0, viewportH = 0): number {
  const safeScale = scale > 0 ? scale : 1;
  const fill = Math.max(ARTBOARD_MIN_HEIGHT, Math.floor((availableH - chrome) / safeScale));
  if (!(signatureH > 0)) return fill;
  const signatureCap = Math.max(ARTBOARD_MIN_HEIGHT, Math.ceil(signatureH * ARTBOARD_SIGNATURE_RATIO));
  const viewportCap = viewportH > 0 ? Math.max(ARTBOARD_MIN_HEIGHT, Math.floor(viewportH / safeScale)) : fill;
  return Math.min(fill, signatureCap, viewportCap);
}

export function fitFrame(frame: HTMLElement): void {
  const content = frame.firstElementChild;
  if (!(content instanceof HTMLElement)) return;
  content.style.transform = "none";
  content.style.width = "max-content";
  const style = getComputedStyle(frame);
  const padX = Number.parseFloat(style.paddingLeft) + Number.parseFloat(style.paddingRight);
  const padY = Number.parseFloat(style.paddingTop) + Number.parseFloat(style.paddingBottom);
  const available = frame.clientWidth - padX;
  const neededW = Math.max(content.scrollWidth, 1);
  const scale = frame.classList.contains("sod-thumb")
    ? Math.min(1.35, available / neededW)
    : previewScale(available, neededW);
  if (Math.abs(scale - 1) < 0.01) {
    content.style.width = "";
    content.style.transform = "";
    const needed = content.offsetHeight + padY;
    frame.style.height = needed > frame.clientHeight ? `${Math.ceil(needed)}px` : "";
    return;
  }
  content.style.transformOrigin = "top left";
  content.style.transform = `scale(${scale})`;
  frame.style.height = `${Math.ceil(content.offsetHeight * scale + padY)}px`;
}

/** CSS scale() does not grow layout size; size the sizer to the scaled mail. */
export function expandZoomScroll(root: HTMLElement, zoom: 100 | 125 | 150 | "fit", mobile: boolean): void {
  const stage = root.querySelector<HTMLElement>(".sod-stage");
  const sizer = root.querySelector<HTMLElement>(".sod-stage-sizer");
  if (!stage || !sizer) return;
  if (mobile) {
    sizer.style.width = "";
    sizer.style.height = "";
    sizer.style.margin = "";
    return;
  }
  if (zoom === "fit") return;
  if (zoom === 100) {
    sizer.style.width = "";
    sizer.style.height = "";
    sizer.style.margin = "";
    return;
  }
  const scale = zoom / 100;
  sizer.style.width = `${Math.ceil(stage.offsetWidth * scale)}px`;
  sizer.style.height = `${Math.ceil(stage.offsetHeight * scale)}px`;
  sizer.style.marginLeft = "auto";
  sizer.style.marginRight = "auto";
}

export function fitCanvas(drop: HTMLElement): void {
  const parent = drop.parentElement;
  if (!parent) return;
  drop.style.transform = "none";
  drop.style.width = "";
  parent.style.height = "";
  const needed = drop.scrollWidth;
  const scale = previewScale(parent.clientWidth, needed);
  if (scale === 1) return;
  drop.style.width = `${needed}px`;
  drop.style.transformOrigin = "top left";
  drop.style.transform = `scale(${scale})`;
  parent.style.height = `${Math.ceil(drop.offsetHeight * scale)}px`;
}

function canvasBox(scroll: HTMLElement): { availableW: number; availableH: number } {
  const style = getComputedStyle(scroll);
  const padX = Number.parseFloat(style.paddingLeft) + Number.parseFloat(style.paddingRight);
  const padY = Number.parseFloat(style.paddingTop) + Number.parseFloat(style.paddingBottom);
  return {
    availableW: Math.max(0, scroll.clientWidth - padX),
    availableH: Math.max(0, scroll.clientHeight - padY),
  };
}

function signatureContentHeight(mail: HTMLElement): number {
  const end = mail.querySelector<HTMLElement>(".sod-sig-end");
  if (!end) return 0;
  return end.offsetTop + end.offsetHeight + 28;
}

/** Stretch the white card, capped so a tall empty artboard does not dominate large screens. */
export function sizeArtboard(root: HTMLElement, scale: number): void {
  const scroll = root.querySelector<HTMLElement>(".sod-canvas-scroll");
  const mail = root.querySelector<HTMLElement>(".sod-mail");
  if (!scroll || !mail) return;
  if (scroll.clientWidth < 32 || scroll.clientHeight < 32) return;
  mail.style.height = "";
  mail.style.minHeight = "";
  const { availableH } = canvasBox(scroll);
  const signatureH = signatureContentHeight(mail);
  const target = artboardHeight(availableH, scale, 0, signatureH, scroll.clientHeight);
  mail.style.minHeight = `${target}px`;
  if (mail.scrollHeight <= target + 1) mail.style.height = `${target}px`;
  mail.dataset.artboardHeight = String(target);
}

function applyStageScale(stage: HTMLElement, mail: HTMLElement, sizer: HTMLElement, scale: number, neededW: number): void {
  stage.style.transformOrigin = "top center";
  stage.style.transform = `scale(${scale})`;
  const scaledW = Math.ceil(neededW * scale);
  const scaledH = Math.ceil(Math.max(stage.offsetHeight, mail.offsetHeight) * scale);
  sizer.style.width = `${scaledW}px`;
  sizer.style.height = `${scaledH}px`;
  sizer.style.marginLeft = "auto";
  sizer.style.marginRight = "auto";
  sizer.dataset.fitScale = scale.toFixed(3);
}

/** Fit the card to the canvas. Narrow canvases scale the whole signature; wide canvases may enlarge it. */
export function fitStage(root: HTMLElement): void {
  const scroll = root.querySelector<HTMLElement>(".sod-canvas-scroll");
  const stage = root.querySelector<HTMLElement>(".sod-stage");
  const mail = root.querySelector<HTMLElement>(".sod-mail");
  const sizer = root.querySelector<HTMLElement>(".sod-stage-sizer");
  if (!scroll || !stage || !mail || !sizer) return;
  if (scroll.clientWidth < 32) return;
  stage.style.transform = "none";
  stage.style.width = "max-content";
  mail.style.maxWidth = "none";
  mail.style.height = "";
  mail.style.minHeight = "";
  sizer.style.width = "";
  sizer.style.height = "";
  sizer.style.marginTop = "";
  sizer.style.marginBottom = "";
  const { availableW } = canvasBox(scroll);
  if (!(availableW > 0)) return;
  const neededW = Math.max(mail.offsetWidth, 320);
  const scale = fitScale(availableW, neededW);
  sizeArtboard(root, scale);
  applyStageScale(stage, mail, sizer, scale, neededW);
}

/** Mobile preview keeps stacked columns, and still scales down when the canvas is narrower than the card. */
export function fitMobileStage(root: HTMLElement): void {
  const scroll = root.querySelector<HTMLElement>(".sod-canvas-scroll");
  const stage = root.querySelector<HTMLElement>(".sod-stage");
  const mail = root.querySelector<HTMLElement>(".sod-mail");
  const sizer = root.querySelector<HTMLElement>(".sod-stage-sizer");
  if (!scroll || !stage || !mail || !sizer) return;
  if (scroll.clientWidth < 32) return;
  stage.style.transform = "none";
  stage.style.width = "max-content";
  const { availableW } = canvasBox(scroll);
  if (!(availableW > 0)) return;
  const neededW = Math.max(mail.offsetWidth, 1);
  const scale = availableW < neededW ? availableW / neededW : 1;
  if (scale >= 0.999) {
    stage.style.transform = "";
    sizer.style.width = "";
    sizer.style.height = "";
    sizer.dataset.fitScale = "1.000";
    return;
  }
  applyStageScale(stage, mail, sizer, scale, neededW);
}
