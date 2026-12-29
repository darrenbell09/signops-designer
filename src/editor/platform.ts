export function isApplePlatform(platform = typeof navigator === "undefined" ? "" : navigator.platform): boolean {
  return /Mac|iPhone|iPad|iPod/i.test(platform);
}

export function shortcutLabel(key: string, platform?: string): string {
  const mod = isApplePlatform(platform) ? "⌘" : "Ctrl+";
  if (key === "redo") return isApplePlatform(platform) ? "⇧⌘Z" : "Ctrl+Shift+Z";
  return `${mod}${key}`;
}
