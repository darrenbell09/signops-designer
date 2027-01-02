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
  author?: string;
  status?: "draft" | "published" | "current";
  summary?: string[];
};

export function createHistory(doc: SignatureDocument): HistoryState {
  return { past: [], present: cloneDocument(doc), future: [] };
}

export function sampleVersionHistory(doc: SignatureDocument): VersionRecord[] {
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  const base = cloneDocument(doc);
  return [
    {
      id: "v_current",
      label: "Current draft",
      author: "Nia Voss",
      status: "current",
      savedAt: new Date(now - 2 * 60 * 1000).toISOString(),
      document: cloneDocument(base),
      summary: ["Editing in progress"],
    },
    {
      id: "v_pub",
      label: "Published",
      author: "Nia Voss",
      status: "published",
      savedAt: new Date(now - day).toISOString(),
      document: cloneDocument(base),
      summary: ["Published for Bright Harbor Co"],
    },
    {
      id: "v_legal",
      label: "Draft",
      author: "Alex Sample",
      status: "draft",
      savedAt: new Date(now - 9 * day).toISOString(),
      document: cloneDocument(base),
      summary: ["Added legal text block", "Divider above legal text", "Name & title color set to Ink"],
    },
  ];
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

export function snapshotVersion(doc: SignatureDocument, label: string, extras: Partial<VersionRecord> = {}): VersionRecord {
  const record: VersionRecord = {
    id: `v_${Date.now().toString(36)}`,
    label,
    savedAt: new Date().toISOString(),
    document: cloneDocument(doc),
    author: extras.author ?? "Company admin",
    status: extras.status ?? "draft",
  };
  if (extras.summary) record.summary = extras.summary;
  return record;
}
