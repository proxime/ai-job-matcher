import { ApiError } from "@jm/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { analyzePage, findAnalyzedPage } from "./api.ts";
import { acceptSession, readSession, type Session } from "./session.ts";

const session: Session = {
  accessToken: "access-token",
  expiresAt: Date.now() + 60 * 60 * 1000,
};
const pageUrl = "https://jobs.example/offers/1?ref=list";

const fetchMock = vi.fn<typeof fetch>();
const respond = (status: number, body: unknown) =>
  fetchMock.mockResolvedValueOnce(Response.json(body, { status }));

beforeEach(() => {
  fakeBrowser.reset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

describe("findAnalyzedPage", () => {
  it("asks the session's API about the page with the access token", async () => {
    respond(200, { analyzedAt: "2026-11-25T10:00:00.000Z", draftId: "draft-1" });

    await expect(findAnalyzedPage(session, pageUrl)).resolves.toEqual({
      analyzedAt: "2026-11-25T10:00:00.000Z",
      draftId: "draft-1",
    });

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe(
      `https://api.test/analyzed-pages?url=${encodeURIComponent(pageUrl)}`,
    );
    expect(init?.headers).toMatchObject({
      authorization: "Bearer access-token",
    });
  });

  it("returns nothing for a page that was never analyzed", async () => {
    respond(404, { code: "NOT_FOUND", message: "Not analyzed yet." });

    await expect(findAnalyzedPage(session, pageUrl)).resolves.toBeNull();
  });

  it("passes other errors on with their code", async () => {
    respond(409, { code: "PROFILE_REQUIRED", message: "Save a profile." });

    await expect(findAnalyzedPage(session, pageUrl)).rejects.toEqual(
      new ApiError(409, "PROFILE_REQUIRED"),
    );
  });

  it("signs the extension out when the API rejects the token", async () => {
    await acceptSession(
      { type: "job-coast-session", ...session },
      "https://app.test",
    );
    respond(401, { message: "Unauthorized" });

    await expect(findAnalyzedPage(session, pageUrl)).rejects.toBeInstanceOf(
      ApiError,
    );
    await expect(readSession()).resolves.toBeUndefined();
  });
});

describe("analyzePage", () => {
  it("sends the page's address and text as an extension analysis", async () => {
    respond(200, { isJobOffer: false, reason: "A list of offers." });

    await expect(
      analyzePage(session, { url: pageUrl, text: "Offers for you" }),
    ).resolves.toMatchObject({ isJobOffer: false });

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe("https://api.test/analyze");
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body))).toEqual({
      source: "extension",
      url: pageUrl,
      text: "Offers for you",
    });
  });
});
