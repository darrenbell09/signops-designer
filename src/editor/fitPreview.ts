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

/** Scale the email stage so the signature fills the canvas. Export width stays unchanged. */
export function fitStage(root: HTMLElement): void {
  const scroll = root.querySelector<HTMLElement>(".sod-canvas-scroll");
  const stage = root.querySelector<HTMLElement>(".sod-stage");
  const mail = root.querySelector<HTMLElement>(".sod-mail");
  const sizer = root.querySelector<HTMLElement>(".sod-stage-sizer");
  if (!scroll || !stage || !mail || !sizer) return;
  stage.style.transform = "none";
  stage.style.width = "max-content";
  sizer.style.width = "";
  sizer.style.height = "";
  const marginX = 56;
  const marginY = 40;
  const availableW = Math.max(160, scroll.clientWidth - marginX * 2);
  const availableH = Math.max(160, scroll.clientHeight - marginY * 2);
  const neededW = Math.max(mail.offsetWidth, 320);
  const neededH = Math.max(stage.offsetHeight, mail.offsetHeight, 180);
  const scale = Math.min(1.85, availableW / neededW, availableH / neededH);
  stage.style.transformOrigin = "top center";
  stage.style.transform = `scale(${scale})`;
  sizer.style.width = `${Math.ceil(neededW * scale)}px`;
  sizer.style.height = `${Math.ceil(neededH * scale)}px`;
  sizer.style.margin = "0 auto";
}
