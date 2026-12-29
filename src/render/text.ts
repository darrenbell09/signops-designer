import { mergeText } from "../model/tokens.ts";
import type { Block, BrandKit, LayoutRow, Person, RenderOptions, SignatureDocument } from "../model/types.ts";

function personValue(person: Person, field: string, brand: BrandKit): string {
  if (field === "website_url") return person.website_url || brand.websiteUrl;
  if (field in person) {
    const value = person[field as keyof Person];
    return typeof value === "string" ? value : "";
  }
  return "";
}

function renderBlock(block: Block, person: Person, brand: BrandKit): string {
  switch (block.type) {
    case "logo":
      return brand.company;
    case "photo":
      return "";
    case "text":
      return mergeText(block.content, person, brand).trim();
    case "contact":
      return block.fields
        .map((field) => personValue(person, field, brand).trim())
        .filter(Boolean)
        .join(block.layout === "stack" ? "\n" : block.separator);
    case "social":
      return block.networks
        .map((network) => {
          if (network === "linkedin") return person.linkedin_url;
          if (network === "x") return person.x_url;
          if (network === "github") return person.github_url;
          return person.website_url || brand.websiteUrl;
        })
        .filter(Boolean)
        .join("\n");
    case "banner":
      return [mergeText(block.label, person, brand), mergeText(block.href, person, brand)].filter(Boolean).join(" ");
    case "legal":
      return mergeText(block.content || brand.disclaimer, person, brand).trim();
    case "divider":
      return "---";
    case "spacer":
      return "";
    default: {
      const exhaustive: never = block;
      return exhaustive;
    }
  }
}

function renderRows(rows: LayoutRow[], person: Person, brand: BrandKit): string {
  return rows
    .map((row) =>
      row.columns
        .map((column) => column.blocks.map((block) => renderBlock(block, person, brand)).filter(Boolean).join("\n"))
        .filter(Boolean)
        .join("\n"),
    )
    .filter(Boolean)
    .join("\n");
}

export function renderText(doc: SignatureDocument, options: RenderOptions): string {
  const rows = options.variant === "reply" ? doc.reply : doc.newMessage;
  return renderRows(rows, options.person, options.brand);
}
