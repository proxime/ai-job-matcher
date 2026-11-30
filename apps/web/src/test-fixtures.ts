import type { Offer, Profile } from "@jm/shared";

export const sampleProfile: Profile = {
  headline: "Senior Frontend",
  yearsOfExperience: 6,
  skills: [
    { name: "React", level: 3 },
    { name: "TypeScript", level: 3 },
  ],
  languages: [{ name: "English", level: "B2" }],
  minRatePlnPerHour: 130,
  preferences: { remoteOnly: true, contract: ["B2B"] },
};

export function buildOffer(overrides: Partial<Offer> = {}): Offer {
  return {
    id: "offer-1",
    number: 1,
    company: "Harborline Systems",
    title: "Senior Front-end Engineer",
    rate: "170–180 PLN/h",
    workMode: "Remote",
    source: "paste",
    status: "to-send",
    createdAt: "2026-11-25T10:00:00.000Z",
    analysis: {
      score: 91,
      recommendation: "apply",
      rateVsMinimum: "above",
      summary: "Strong fit.",
      strengths: ["React and TypeScript"],
      gaps: ["No BPMN yet"],
      prep: [{ text: "Learn BPMN basics", done: false }],
      mustHave: ["React, 5+ years", "English B2"],
      niceToHave: ["BPMN editors"],
    },
    ...overrides,
  };
}
