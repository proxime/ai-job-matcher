import type { DetectedOffer, WidgetState } from "./types.ts";

const offer: DetectedOffer = {
  company: "Harborline Systems",
  title: "Senior Front-end Engineer with React",
  rate: "170–180 PLN/h",
  workMode: "Remote",
};

export const sampleStates: WidgetState[] = [
  { name: "signed-out" },
  { name: "loading" },
  { name: "offer-detected", offer },
  { name: "unknown-page" },
  { name: "analyzing", offer },
  { name: "ready", offer, appPath: "/analyze/drafts/sample-draft" },
  {
    name: "already-analyzed",
    analyzedAt: "2026-11-25T10:00:00.000Z",
    contract: { number: 14, status: "to-send" },
    appPath: "/contracts/sample-contract",
  },
  { name: "not-an-offer" },
  {
    name: "problem",
    title: "Complete your profile first",
    message: "Every offer is compared with your profile.",
    link: { label: "Open your profile ↗", appPath: "/profile" },
  },
];
