import { createColumn, createRow, rowFromBlocks } from "./layout.ts";
import { createBlock } from "./ops.ts";
import { defaultStyle } from "./style.ts";
import type { Block, LayoutRow } from "./types.ts";

function named(block: Block, patch: Partial<Block>): Block {
  return { ...block, ...patch, id: block.id, type: block.type } as Block;
}

export type LayoutPreset = {
  id: string;
  name: string;
  blurb: string;
  rows: () => LayoutRow[];
};

export const LAYOUT_PRESETS: LayoutPreset[] = [
  {
    id: "blank",
    name: "Blank",
    blurb: "One empty row.",
    rows: () => [createRow([createColumn([], 100)])],
  },
  {
    id: "photo-left",
    name: "Photo left",
    blurb: "Portrait beside name, title, and contact.",
    rows: () => {
      const photo = createBlock("photo");
      const name = named(createBlock("text"), { content: "{{display_name}}", style: defaultStyle({ bold: true, fontSize: 18, color: "primary" }) });
      const title = named(createBlock("text"), { content: "{{job_title}} · {{department}}", style: defaultStyle({ color: "muted", fontSize: 13 }) });
      const contact = createBlock("contact");
      return [createRow([createColumn([photo], 34), createColumn([name, title, contact], 66)])];
    },
  },
  {
    id: "logo-top",
    name: "Logo top",
    blurb: "Logo above a stacked identity block.",
    rows: () => [rowFromBlocks([createBlock("logo")]), rowFromBlocks([createBlock("text"), createBlock("contact")])],
  },
  {
    id: "two-column-contact",
    name: "Two-column contact",
    blurb: "Identity on the left, contact details on the right.",
    rows: () => {
      const name = named(createBlock("text"), { content: "{{display_name}}", style: defaultStyle({ bold: true, fontSize: 16 }) });
      const title = named(createBlock("text"), { content: "{{job_title}}", style: defaultStyle({ color: "muted" }) });
      return [createRow([createColumn([name, title], 50), createColumn([createBlock("contact")], 50)])];
    },
  },
  {
    id: "banner-bottom",
    name: "Banner bottom",
    blurb: "Identity stack with a call to action underneath.",
    rows: () => [
      rowFromBlocks([createBlock("logo"), createBlock("text"), createBlock("contact"), createBlock("social")]),
      rowFromBlocks([createBlock("banner")]),
    ],
  },
  {
    id: "logo-rail",
    name: "Logo rail",
    blurb: "Logo column beside the full identity stack.",
    rows: () => [
      createRow([
        createColumn([createBlock("logo")], 28),
        createColumn([createBlock("text"), createBlock("contact"), createBlock("social")], 72),
      ]),
    ],
  },
];
