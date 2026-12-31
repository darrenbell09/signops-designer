/** Canvas zoom levels for the designer shell. Default matches the approved prototype (125%). */

export const ZOOM_LEVELS = [100, 125, 150] as const;
export type ZoomLevel = (typeof ZOOM_LEVELS)[number] | "fit";

export const DEFAULT_ZOOM: ZoomLevel = 125;

export function zoomClass(zoom: ZoomLevel): string {
  return zoom === "fit" ? "sod-zoom-fit" : `sod-zoom-${zoom}`;
}

export function isZoomLevel(value: unknown): value is ZoomLevel {
  return value === "fit" || ZOOM_LEVELS.includes(value as (typeof ZOOM_LEVELS)[number]);
}
