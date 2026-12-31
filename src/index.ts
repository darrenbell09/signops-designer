export { mountDesigner } from "./editor/mount.ts";
export type { ClientPreview, DesignerHandle, DesignerOptions, PreviewMode, ThemePreview } from "./editor/mount.ts";
export {
  SAMPLE_BRAND,
  SAMPLE_PERSON,
  STARTERS,
  blankDocument,
  checkDeliverability,
  cloneDocument,
  fieldCatalog,
  isDarkLogoOnTransparent,
  loadDocument,
  renderSignature,
  sanitizeHtml,
  saveDocument,
  starterById,
} from "./api.ts";
export type {
  Block,
  BrandKit,
  DarkModeColors,
  DeliverabilityWarning,
  LayoutRow,
  Person,
  SignatureDocument,
} from "./model/types.ts";
