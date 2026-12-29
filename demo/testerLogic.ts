export function validEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function testerInputError(from: string, to: string): string {
  if (!from.trim() || !to.trim()) return "Enter both a sender and a recipient.";
  if (!validEmail(from) || !validEmail(to)) return "Enter a valid email address for From and To.";
  return "";
}

export function channelMatches(channel: string, mode: "server" | "client"): boolean {
  const client = channel.toLowerCase().startsWith("client-side");
  return mode === "client" ? client : !client;
}

export function campaignStatus(windowLabel: string, now = new Date()): "Live" | "Scheduled" | "Ended" {
  const match = windowLabel.match(/(\d{1,2}\s+[A-Za-z]{3}\s+\d{4})\s+[–-]\s+(\d{1,2}\s+[A-Za-z]{3}\s+\d{4})/);
  if (!match?.[1] || !match[2]) return "Scheduled";
  const startDate = new Date(match[1]);
  const endDate = new Date(match[2]);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) return "Scheduled";
  const day = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const start = Date.UTC(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
  const end = Date.UTC(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());
  if (day > end) return "Ended";
  if (day < start) return "Scheduled";
  return "Live";
}
