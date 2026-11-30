import type { OfferStatus } from "@jm/shared";

export const statusLabel: Record<OfferStatus, string> = {
  "to-send": "To send",
  sent: "Sent",
  contact: "Contact",
  hr: "HR interview",
  task: "Task",
  tech: "Tech interview",
  offer: "Offer",
  rejected: "Rejected",
  "no-reply": "No reply",
};

const dateFormat = new Intl.DateTimeFormat("pl-PL", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

export const formatDate = (isoDate: string) =>
  dateFormat.format(new Date(isoDate));

export const formatContractNumber = (number: number) =>
  `#${String(number).padStart(3, "0")}`;
