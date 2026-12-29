export type RgbaImage = {
  width: number;
  height: number;
  data: ArrayLike<number>;
};

export function isDarkLogoOnTransparent(image: RgbaImage): boolean {
  const { width, height, data } = image;
  if (width <= 0 || height <= 0 || data.length < width * height * 4) return false;
  let opaque = 0;
  let dark = 0;
  let transparent = 0;
  const total = width * height;
  for (let i = 0; i < total; i += 1) {
    const offset = i * 4;
    const r = data[offset] ?? 0;
    const g = data[offset + 1] ?? 0;
    const b = data[offset + 2] ?? 0;
    const a = data[offset + 3] ?? 0;
    if (a < 32) {
      transparent += 1;
      continue;
    }
    opaque += 1;
    const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    if (luminance < 80) dark += 1;
  }
  if (opaque === 0) return false;
  const transparentRatio = transparent / total;
  const darkRatio = dark / opaque;
  return transparentRatio >= 0.15 && darkRatio >= 0.6;
}
