export function previewScale(available: number, needed: number): number {
  if (!(available > 0) || !(needed > available)) return 1;
  return available / needed;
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
  if (mobile || zoom === 100 || zoom === "fit") {
    sizer.style.width = "";
    sizer.style.height = "";
    return;
  }
  const scale = zoom / 100;
  sizer.style.width = `${Math.ceil(stage.offsetWidth * scale)}px`;
  sizer.style.height = `${Math.ceil(stage.offsetHeight * scale)}px`;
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

/** Scale the email stage so the signature fills the available canvas. */
export function fitStage(root: HTMLElement): void {
  const scroll = root.querySelector<HTMLElement>(".sod-canvas-scroll");
  const stage = root.querySelector<HTMLElement>(".sod-stage");
  const mail = root.querySelector<HTMLElement>(".sod-mail");
  const sizer = root.querySelector<HTMLElement>(".sod-stage-sizer");
  if (!scroll || !stage || !mail || !sizer) return;
  stage.style.transform = "none";
  stage.style.width = "";
  sizer.style.width = "";
  sizer.style.height = "";
  const availableW = Math.max(160, scroll.clientWidth - 24);
  const availableH = Math.max(160, scroll.clientHeight - 24);
  const neededW = Math.max(stage.offsetWidth, mail.offsetWidth, 320);
  const neededH = Math.max(stage.offsetHeight, mail.offsetHeight, 180);
  const scale = Math.min(2.6, Math.min(availableW / neededW, availableH / neededH));
  if (Math.abs(scale - 1) < 0.01) return;
  stage.style.transformOrigin = "top center";
  stage.style.transform = `scale(${scale})`;
  sizer.style.width = `${Math.ceil(neededW * scale)}px`;
  sizer.style.height = `${Math.ceil(neededH * scale)}px`;
}
