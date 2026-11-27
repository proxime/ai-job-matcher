import { describe, expect, it } from "vitest";
import { applyOfferPatch, type Offer } from "./index.js";

const offer: Offer = {
  id: "offer-1",
  number: 14,
  company: "Harborline Systems",
  title: "Senior Front-end Engineer with React",
  source: "paste",
  status: "to-send",
  appliedAt: "2026-11-20",
  notes: "Ask about the rate.",
  createdAt: "2026-11-25T10:00:00.000Z",
  analysis: {
    score: 91,
    recommendation: "apply",
    rateVsMinimum: "above",
    summary: "Strong fit.",
    strengths: ["React and TypeScript"],
    gaps: ["No BPMN yet"],
    prep: [
      { text: "Learn BPMN basics", done: false },
      { text: "Prepare the migration story", done: false },
    ],
  },
};

describe("applyOfferPatch", () => {
  it("changes the status and keeps everything else", () => {
    expect(applyOfferPatch(offer, { status: "sent" })).toEqual({
      ...offer,
      status: "sent",
    });
  });

  it("changes the notes", () => {
    const updated = applyOfferPatch(offer, { notes: "Aim for 180." });

    expect(updated.notes).toBe("Aim for 180.");
  });

  it("sets a new applied-on date", () => {
    const updated = applyOfferPatch(offer, { appliedAt: "2026-11-27" });

    expect(updated.appliedAt).toBe("2026-11-27");
  });

  it("removes the applied-on date when it is null", () => {
    const updated = applyOfferPatch(offer, { appliedAt: null });

    expect(updated.appliedAt).toBeUndefined();
  });

  it("keeps the applied-on date when the patch doesn't mention it", () => {
    const updated = applyOfferPatch(offer, { status: "sent" });

    expect(updated.appliedAt).toBe("2026-11-20");
  });

  it("replaces the objectives inside the analysis", () => {
    const prep = [{ text: "Learn BPMN basics", done: true }];

    const updated = applyOfferPatch(offer, { prep });

    expect(updated.analysis).toEqual({ ...offer.analysis, prep });
    expect(updated).not.toHaveProperty("prep");
  });

  it("applies several changes at once", () => {
    const prep = [{ text: "Learn BPMN basics", done: true }];

    const updated = applyOfferPatch(offer, {
      status: "hr",
      notes: "Call on Friday.",
      appliedAt: null,
      prep,
    });

    expect(updated).toMatchObject({ status: "hr", notes: "Call on Friday." });
    expect(updated.appliedAt).toBeUndefined();
    expect(updated.analysis.prep).toEqual(prep);
  });

  it("returns the same data for an empty patch", () => {
    expect(applyOfferPatch(offer, {})).toEqual(offer);
  });

  it("doesn't modify the original offer", () => {
    const before = structuredClone(offer);

    applyOfferPatch(offer, {
      status: "sent",
      appliedAt: null,
      prep: [{ text: "Learn BPMN basics", done: true }],
    });

    expect(offer).toEqual(before);
  });
});
