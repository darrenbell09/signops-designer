/** Canvas zoom levels for the designer shell. Fit uses the available canvas on first visit. */

export const ZOOM_LEVELS = [100, 125, 150] as const;
export type ZoomLevel = (typeof ZOOM_LEVELS)[number] | "fit";

export const DEFAULT_ZOOM: ZoomLevel = "fit";
export const ZOOM_STORAGE_KEY = "sod-zoom";

export function zoomClass(zoom: ZoomLevel): string {
  return zoom === "fit" ? "sod-zoom-fit" : `sod-zoom-${zoom}`;
}

export function isZoomLevel(value: unknown): value is ZoomLevel {
  return value === "fit" || ZOOM_LEVELS.includes(value as (typeof ZOOM_LEVELS)[number]);
}

export function parseStoredZoom(raw: string | null): ZoomLevel {
  if (raw === "fit") return "fit";
  const numeric = Number(raw);
  if (raw === null || raw === "") return DEFAULT_ZOOM;
  return isZoomLevel(numeric) ? numeric : DEFAULT_ZOOM;
}

export function readStoredZoom(storage: Pick<Storage, "getItem"> | null | undefined = globalThis.sessionStorage): ZoomLevel {
  if (!storage) return DEFAULT_ZOOM;
  try {
    return parseStoredZoom(storage.getItem(ZOOM_STORAGE_KEY));
  } catch {
    return DEFAULT_ZOOM;
  }
}

export function storeZoom(zoom: ZoomLevel, storage: Pick<Storage, "setItem"> | null | undefined = globalThis.sessionStorage): void {
  if (!storage) return;
  try {
    storage.setItem(ZOOM_STORAGE_KEY, String(zoom));
  } catch {
    // Private mode or blocked storage should not break the editor.
  }
}

export function zoomScale(zoom: ZoomLevel): number {
  if (zoom === "fit") return 1;
  return zoom / 100;
}
