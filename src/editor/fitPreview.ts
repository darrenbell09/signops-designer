export const FIT_MARGIN = 40;
export const ARTBOARD_MIN_HEIGHT = 220;

export function previewScale(available: number, needed: number): number {
  if (!(available > 0) || !(needed > available)) return 1;
  return available / needed;
}

/** Fit keeps the email width. Shrink only when the canvas is narrower than the card. */
export function fitScale(availableW: number, neededW: number): number {
  if (!(availableW > 0) || !(neededW > 0)) return 1;
  return Math.min(1, availableW / neededW);
}

/** Unscaled card height so the artboard fills the canvas after zoom. */
export function artboardHeight(availableH: number, scale: number, chrome = 0): number {
  const safeScale = scale > 0 ? scale : 1;
  return Math.max(ARTBOARD_MIN_HEIGHT, Math.floor((availableH - chrome) / safeScale));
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
    availableW: Math.max(160, scroll.clientWidth - padX),
    availableH: Math.max(160, scroll.clientHeight - padY),
  };
}

/** Stretch the white card to the canvas height. Signature content stays at email size. */
export function sizeArtboard(root: HTMLElement, scale: number): void {
  const scroll = root.querySelector<HTMLElement>(".sod-canvas-scroll");
  const stage = root.querySelector<HTMLElement>(".sod-stage");
  const mail = root.querySelector<HTMLElement>(".sod-mail");
  if (!scroll || !stage || !mail) return;
  mail.style.height = "";
  mail.style.minHeight = "";
  const { availableH } = canvasBox(scroll);
  const bar = stage.querySelector<HTMLElement>(".sod-mini");
  const chrome = bar ? bar.offsetHeight + 8 : 0;
  const target = artboardHeight(availableH, scale, chrome);
  mail.style.minHeight = `${target}px`;
  if (mail.scrollHeight <= target + 1) mail.style.height = `${target}px`;
  mail.dataset.artboardHeight = String(target);
}

/** Fit the card to the canvas width without enlarging it. Export width stays unchanged. */
export function fitStage(root: HTMLElement): void {
  const scroll = root.querySelector<HTMLElement>(".sod-canvas-scroll");
  const stage = root.querySelector<HTMLElement>(".sod-stage");
  const mail = root.querySelector<HTMLElement>(".sod-mail");
  const sizer = root.querySelector<HTMLElement>(".sod-stage-sizer");
  if (!scroll || !stage || !mail || !sizer) return;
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
  const neededW = Math.max(mail.offsetWidth, 320);
  const scale = fitScale(availableW, neededW);
  sizeArtboard(root, scale);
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
