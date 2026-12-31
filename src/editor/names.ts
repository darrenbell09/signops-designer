import { STARTERS } from "../model/starters.ts";

const PLACEHOLDER_NAMES = new Set(
  ["", "new template", "signature", "untitled", "untitled signature", "blank", ...STARTERS.map((item) => item.name)].map((name) =>
    name.trim().toLowerCase(),
  ),
);

export function isPlaceholderName(name: string): boolean {
  return PLACEHOLDER_NAMES.has(name.trim().toLowerCase());
}
