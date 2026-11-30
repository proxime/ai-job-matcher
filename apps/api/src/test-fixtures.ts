import type { Offer, Profile } from "@jm/shared";

export const jsonRequest = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
});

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

export const sampleOffer: Offer = {
  id: "offer-1",
  number: 14,
  company: "Harborline Systems",
  title: "Senior Front-end Engineer with React",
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
  },
};

export const signedInAs = (userId: string) => ({
  event: {
    requestContext: { authorizer: { jwt: { claims: { sub: userId } } } },
  },
});
