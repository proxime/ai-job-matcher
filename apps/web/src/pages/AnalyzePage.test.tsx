import { ApiError, type AnalyzeResult } from "@jm/shared";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as analyzeApi from "../features/analyze/api.ts";
import * as contractsApi from "../features/contracts/api.ts";
import * as profileApi from "../features/profile/api.ts";
import { buildOffer, sampleProfile } from "../test-fixtures.ts";
import { AnalyzePage } from "./AnalyzePage.tsx";

const offerText = "Senior Front-end Engineer at Harborline Systems, remote.";

vi.mock("../features/analyze/api.ts");
vi.mock("../features/contracts/api.ts");
vi.mock("../features/profile/api.ts");

const { company, title, rate, workMode, source, analysis, createdAt } =
  buildOffer();
const analyzed = {
  isJobOffer: true,
  draft: {
    company,
    title,
    rate,
    workMode,
    source,
    analysis,
    createdAt,
    rawText: offerText,
  },
} satisfies AnalyzeResult;

function renderPage() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={["/analyze"]}>
        <Routes>
          <Route path="/analyze" element={<AnalyzePage />} />
          <Route path="/profile" element={<h1>Your profile</h1>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

async function analyzePastedText() {
  const user = userEvent.setup();
  await user.click(screen.getByRole("tab", { name: "Paste text" }));
  await user.click(screen.getByRole("textbox"));
  await user.paste(offerText);
  await user.click(screen.getByRole("button", { name: /^Analyze/ }));
  return user;
}

beforeEach(() => {
  vi.mocked(analyzeApi.analyzeOffer).mockReset();
  vi.mocked(profileApi.getProfile).mockResolvedValue(sampleProfile);
});

describe("AnalyzePage", () => {
  it("shows the analysis of a pasted offer", async () => {
    vi.mocked(analyzeApi.analyzeOffer).mockResolvedValue(analyzed);
    renderPage();

    await analyzePastedText();

    expect(
      await screen.findByRole("button", { name: "Accept contract" }),
    ).toBeVisible();
    expect(screen.getByText("React and TypeScript")).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "What they expect" }),
    ).toBeVisible();
    expect(screen.getByText("React, 5+ years")).toBeVisible();
    expect(screen.getByText("BPMN editors")).toBeVisible();
    expect(screen.getByText("Pasted job ad")).toBeVisible();
    expect(screen.queryByRole("link", { name: /Job ad/ })).toBeNull();
    expect(vi.mocked(analyzeApi.analyzeOffer).mock.calls[0][0]).toEqual({
      source: "paste",
      text: offerText,
      url: undefined,
    });
  });

  it("lets the user insist when the text is not recognized as an offer", async () => {
    vi.mocked(analyzeApi.analyzeOffer)
      .mockResolvedValueOnce({ isJobOffer: false })
      .mockResolvedValue(analyzed);
    renderPage();

    const user = await analyzePastedText();
    await user.click(
      await screen.findByRole("button", { name: "Analyze anyway" }),
    );

    expect(
      await screen.findByRole("button", { name: "Accept contract" }),
    ).toBeVisible();
    expect(vi.mocked(analyzeApi.analyzeOffer).mock.calls[1][0]).toMatchObject({
      text: offerText,
      force: true,
    });
  });

  it("sends a link to be read by the API and shows the link, not the fetched text", async () => {
    vi.mocked(analyzeApi.analyzeOffer).mockResolvedValue({
      isJobOffer: true,
      draft: {
        ...analyzed.draft,
        source: "url",
        url: "https://jobs.example.com/offer/1",
        rawText: "title: Senior Front-end Engineer",
      },
    });
    renderPage();
    const user = userEvent.setup();

    await user.type(
      screen.getByRole("textbox"),
      "https://jobs.example.com/offer/1",
    );
    await user.click(screen.getByRole("button", { name: /^Analyze/ }));

    expect(
      await screen.findByRole("button", { name: "Accept contract" }),
    ).toBeVisible();
    expect(vi.mocked(analyzeApi.analyzeOffer).mock.calls[0][0]).toEqual({
      source: "url",
      url: "https://jobs.example.com/offer/1",
    });
    expect(screen.getByRole("link", { name: /Job ad/ })).toHaveAttribute(
      "href",
      "https://jobs.example.com/offer/1",
    );
    expect(screen.queryByText("Pasted job ad")).toBeNull();
    expect(screen.queryByText(/title: Senior/)).toBeNull();
  });

  it("offers pasting the text when the page can't be read, and keeps the link", async () => {
    vi.mocked(analyzeApi.analyzeOffer).mockRejectedValue(
      new ApiError(422, "FETCH_BLOCKED"),
    );
    renderPage();
    const user = userEvent.setup();

    await user.type(
      screen.getByRole("textbox"),
      "https://jobs.example.com/offer/1",
    );
    await user.click(screen.getByRole("button", { name: /^Analyze/ }));
    await user.click(
      await screen.findByRole("button", { name: "Paste the text instead" }),
    );
    await user.click(screen.getByRole("textbox"));
    await user.paste(offerText);
    vi.mocked(analyzeApi.analyzeOffer).mockResolvedValue(analyzed);
    await user.click(screen.getByRole("button", { name: /^Analyze/ }));

    await screen.findByRole("button", { name: "Accept contract" });
    expect(vi.mocked(analyzeApi.analyzeOffer).mock.calls[1][0]).toEqual({
      source: "paste",
      text: offerText,
      url: "https://jobs.example.com/offer/1",
    });
  });

  it("drops something typed in the link field that is not a link", async () => {
    vi.mocked(analyzeApi.analyzeOffer).mockResolvedValue(analyzed);
    renderPage();
    const user = userEvent.setup();

    await user.type(screen.getByRole("textbox"), "not a link");
    await analyzePastedText();

    await screen.findByRole("button", { name: "Accept contract" });
    expect(vi.mocked(analyzeApi.analyzeOffer).mock.calls[0][0]).toEqual({
      source: "paste",
      text: offerText,
      url: undefined,
    });
  });

  it("explains when the daily limit is used up and keeps the input", async () => {
    vi.mocked(analyzeApi.analyzeOffer).mockRejectedValue(
      new ApiError(429, "LIMIT_REACHED"),
    );
    renderPage();

    const user = await analyzePastedText();

    expect(
      await screen.findByRole("heading", { name: "Daily limit reached" }),
    ).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Back to the form" }));

    expect(screen.getByRole("textbox")).toHaveValue(offerText);
  });

  it("asks the user to slow down after too many analyses in a minute", async () => {
    vi.mocked(analyzeApi.analyzeOffer).mockRejectedValue(
      new ApiError(429, "RATE_LIMITED"),
    );
    renderPage();

    await analyzePastedText();

    expect(
      await screen.findByRole("heading", { name: "A bit too fast" }),
    ).toBeVisible();
  });

  it("sends a user without a profile to the profile page", async () => {
    vi.mocked(analyzeApi.analyzeOffer).mockRejectedValue(
      new ApiError(409, "PROFILE_REQUIRED"),
    );
    renderPage();

    await analyzePastedText();

    expect(
      await screen.findByRole("heading", { name: "Your profile" }),
    ).toBeVisible();
  });

  it("saves the accepted offer as a contract", async () => {
    vi.mocked(analyzeApi.analyzeOffer).mockResolvedValue(analyzed);
    vi.mocked(contractsApi.createContract).mockResolvedValue(buildOffer());
    renderPage();

    const user = await analyzePastedText();
    await user.click(
      await screen.findByRole("button", { name: "Accept contract" }),
    );

    expect(
      vi.mocked(contractsApi.createContract).mock.calls[0][0],
    ).toMatchObject({ company: "Harborline Systems", source: "paste" });
  });
});
