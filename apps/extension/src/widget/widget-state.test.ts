import { ApiError, type AnalyzeResult } from "@jm/shared";
import { describe, expect, it } from "vitest";
import type { PageSnapshot } from "../page.ts";
import {
  widgetStateFrom,
  type PageAnalysis,
  type PageStatus,
} from "./widget-state.ts";

const page: PageSnapshot = {
  url: "https://jobs.example/offers/1",
  text: "Senior Front-end Engineer",
  offer: { company: "Harborline Systems", title: "Senior Front-end Engineer" },
};

const idle = { isPending: false, error: null, data: undefined };
const pending = { isPending: true, error: null, data: undefined };
const failed = (error: unknown) => ({ ...idle, error });
const loaded = <Data>(data: Data) => ({ ...idle, data });

const status = (overrides: Partial<PageStatus> = {}) =>
  loaded<PageStatus>({ page, analyzed: null, ...overrides });

const analysisOf = (result: unknown) =>
  loaded<PageAnalysis>({ page, result: result as AnalyzeResult });

describe("widgetStateFrom", () => {
  it("is loading until the page has been checked", () => {
    expect(widgetStateFrom(pending, idle)).toEqual({ name: "loading" });
  });

  it("shows the offer found in the page's structured data", () => {
    expect(widgetStateFrom(status(), idle)).toEqual({
      name: "offer-detected",
      offer: page.offer,
    });
  });

  it("asks before analyzing a page without offer data", () => {
    const withoutOffer = status({ page: { ...page, offer: undefined } });

    expect(widgetStateFrom(withoutOffer, idle)).toEqual({
      name: "unknown-page",
    });
  });

  it("reports a page that could not be read", () => {
    expect(widgetStateFrom(status({ page: undefined }), idle)).toMatchObject({
      name: "problem",
      title: "We can't read this page",
    });
  });

  it("links an analyzed page to its saved contract", () => {
    const analyzed = {
      analyzedAt: "2026-11-25T10:00:00.000Z",
      draftId: "draft-1",
      contract: { id: "contract-1", number: 14, status: "to-send" as const },
    };

    expect(widgetStateFrom(status({ analyzed }), idle)).toMatchObject({
      name: "already-analyzed",
      appPath: "/contracts/contract-1",
    });
  });

  it("links an analyzed but unsaved page to its draft", () => {
    const analyzed = {
      analyzedAt: "2026-11-25T10:00:00.000Z",
      draftId: "draft-1",
    };

    expect(widgetStateFrom(status({ analyzed }), idle)).toMatchObject({
      name: "already-analyzed",
      appPath: "/analyze/drafts/draft-1",
    });
  });

  it("shows progress during the analysis, even of an analyzed page", () => {
    expect(widgetStateFrom(status(), pending)).toEqual({
      name: "analyzing",
      offer: page.offer,
    });
  });

  it("points to the stored draft when the briefing is ready", () => {
    const analysis = analysisOf({
      isJobOffer: true,
      draftId: "draft-1",
      draft: { company: "Harborline Systems", title: "Front-end Engineer" },
    });

    expect(widgetStateFrom(status(), analysis)).toEqual({
      name: "ready",
      offer: { company: "Harborline Systems", title: "Front-end Engineer" },
      appPath: "/analyze/drafts/draft-1",
    });
  });

  it("says so when the model decides the page is not an offer", () => {
    expect(
      widgetStateFrom(status(), analysisOf({ isJobOffer: false })),
    ).toEqual({ name: "not-an-offer" });
  });

  it.each([
    ["PROFILE_REQUIRED", "Complete your profile first"],
    ["RATE_LIMITED", "A bit too fast"],
    ["LIMIT_REACHED", "Daily limit reached"],
    ["ANALYSIS_FAILED", "Something went wrong"],
  ] as const)("explains the %s error", (code, title) => {
    const analysis = failed(new ApiError(400, code));

    expect(widgetStateFrom(status(), analysis)).toMatchObject({
      name: "problem",
      title,
    });
  });

  it("sends the user to the profile when it is missing", () => {
    const pageStatus = failed(new ApiError(409, "PROFILE_REQUIRED"));

    expect(widgetStateFrom(pageStatus, idle)).toMatchObject({
      name: "problem",
      link: { appPath: "/profile" },
    });
  });
});
