let seq = 0;

export function newId(prefix = "b"): string {
  seq += 1;
  return `${prefix}_${seq.toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function resetIdsForTests(): void {
  seq = 0;
}
