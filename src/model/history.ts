import { cloneDocument } from "./parse.ts";
import type { SignatureDocument } from "./types.ts";

export type HistoryState = {
  past: SignatureDocument[];
  present: SignatureDocument;
  future: SignatureDocument[];
};

export type VersionRecord = {
  id: string;
  label: string;
  savedAt: string;
  document: SignatureDocument;
};

export function createHistory(doc: SignatureDocument): HistoryState {
  return { past: [], present: cloneDocument(doc), future: [] };
}

export function pushHistory(state: HistoryState, next: SignatureDocument): HistoryState {
  return {
    past: [...state.past, cloneDocument(state.present)].slice(-50),
    present: cloneDocument(next),
    future: [],
  };
}

export function undo(state: HistoryState): HistoryState {
  const previous = state.past.at(-1);
  if (!previous) return state;
  return {
    past: state.past.slice(0, -1),
    present: cloneDocument(previous),
    future: [cloneDocument(state.present), ...state.future],
  };
}

export function redo(state: HistoryState): HistoryState {
  const next = state.future[0];
  if (!next) return state;
  return {
    past: [...state.past, cloneDocument(state.present)],
    present: cloneDocument(next),
    future: state.future.slice(1),
  };
}

export function snapshotVersion(doc: SignatureDocument, label: string): VersionRecord {
  return {
    id: `v_${Date.now().toString(36)}`,
    label,
    savedAt: new Date().toISOString(),
    document: cloneDocument(doc),
  };
}
