const PLACEHOLDER_NAMES = new Set(
  ["", "new template", "signature", "untitled", "untitled signature"].map((name) => name.trim().toLowerCase()),
);

export function isPlaceholderName(name: string): boolean {
  return PLACEHOLDER_NAMES.has(name.trim().toLowerCase());
}
