import { STARTERS, starterById } from "../src/model/starters.ts";
import type { SignatureDocument } from "../src/model/types.ts";

export type DemoSignature = {
  id: string;
  name: string;
  folderId: string | null;
  senders: string;
  channel: string;
  alwaysActive: boolean;
  recipients: string;
  enabled: boolean;
  exceptions: string;
  document: SignatureDocument;
};

export type DemoFolder = { id: string; name: string };

export type DemoDisclaimer = {
  id: string;
  name: string;
  text: string;
  status: "Live" | "Disabled" | "Scheduled";
  recipients: string;
};

export type DemoCampaign = {
  id: string;
  name: string;
  label: string;
  status: "Live" | "Scheduled";
  window: string;
};

export const PEOPLE = [
  { email: "nia.voss@brightharbor.example", name: "Nia Voss", group: "Engineering" },
  { email: "cal.remy@brightharbor.example", name: "Cal Remy", group: "Sales" },
  { email: "sable.quinn@brightharbor.example", name: "Sable Quinn", group: "Support" },
];

export function seedSignatures(): DemoSignature[] {
  return [
    {
      id: "sig-brand",
      name: "Brand kit signature",
      folderId: null,
      senders: "Nia Voss, Cal Remy",
      channel: "Server-side · Microsoft 365",
      alwaysActive: true,
      recipients: "External recipients",
      enabled: true,
      exceptions: "",
      document: { ...starterById("classic"), id: "sig-brand", name: "Brand kit signature" },
    },
    {
      id: "sig-banner",
      name: "Email signature with banner",
      folderId: null,
      senders: "Everyone",
      channel: "Server-side · Microsoft 365",
      alwaysActive: true,
      recipients: "Any recipient",
      enabled: true,
      exceptions: "",
      document: { ...starterById("promo"), id: "sig-banner", name: "Email signature with banner" },
    },
    {
      id: "sig-reply",
      name: "Reply signature",
      folderId: "folder-sales",
      senders: "Everyone",
      channel: "Server-side · Microsoft 365",
      alwaysActive: true,
      recipients: "Any recipient",
      enabled: true,
      exceptions: "",
      document: { ...starterById("compact"), id: "sig-reply", name: "Reply signature" },
    },
  ];
}

export const FOLDERS: DemoFolder[] = [{ id: "folder-sales", name: "Sales layouts" }];

export const DISCLAIMERS: DemoDisclaimer[] = [
  {
    id: "disc-1",
    name: "External confidentiality",
    text: "This message is intended only for the named recipient.",
    status: "Live",
    recipients: "External recipients",
  },
];

export const CAMPAIGNS: DemoCampaign[] = [
  {
    id: "camp-1",
    name: "Q1 briefing",
    label: "See this quarter's briefing",
    status: "Live",
    window: "1 Jan 2026 – 31 Mar 2026",
  },
];

export { STARTERS };
