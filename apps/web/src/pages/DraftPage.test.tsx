import { ApiError, type OfferDraft } from "@jm/shared";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as contractsApi from "../features/contracts/api.ts";
import * as profileApi from "../features/profile/api.ts";
import { buildOffer, sampleProfile } from "../test-fixtures.ts";
import { DraftPage } from "./DraftPage.tsx";

vi.mock("../features/contracts/api.ts");
vi.mock("../features/profile/api.ts");

const { company, title, analysis, createdAt } = buildOffer();
const draft: OfferDraft = {
  company,
  title,
  analysis,
  createdAt,
  source: "extension",
  url: "https://jobs.example.com/offer/1",
};

function renderPage() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={["/analyze/drafts/draft-1"]}>
        <Routes>
          <Route path="/analyze/drafts/:draftId" element={<DraftPage />} />
          <Route path="/contracts/:contractId" element={<h1>Contract</h1>} />
          <Route path="/contracts" element={<h1>Contracts</h1>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.mocked(contractsApi.getDraft).mockReset();
  vi.mocked(profileApi.getProfile).mockResolvedValue(sampleProfile);
});

describe("DraftPage", () => {
  it("shows the briefing saved by the extension and accepts it as a contract", async () => {
    const user = userEvent.setup();
    vi.mocked(contractsApi.getDraft).mockResolvedValue(draft);
    vi.mocked(contractsApi.createContract).mockResolvedValue(buildOffer());
    renderPage();

    expect(await screen.findByText("React and TypeScript")).toBeVisible();
    expect(vi.mocked(contractsApi.getDraft)).toHaveBeenCalledWith("draft-1");
    expect(screen.getByRole("link", { name: /Job ad/ })).toHaveAttribute(
      "href",
      "https://jobs.example.com/offer/1",
    );

    await user.click(screen.getByRole("button", { name: "Accept contract" }));

    expect(
      await screen.findByRole("heading", { name: "Contract" }),
    ).toBeVisible();
    expect(
      vi.mocked(contractsApi.createContract).mock.calls[0][0],
    ).toMatchObject({ company, source: "extension" });
  });

  it("goes to the contracts when the user passes", async () => {
    const user = userEvent.setup();
    vi.mocked(contractsApi.getDraft).mockResolvedValue(draft);
    renderPage();

    await user.click(await screen.findByRole("button", { name: "Pass" }));

    expect(
      await screen.findByRole("heading", { name: "Contracts" }),
    ).toBeVisible();
  });

  it("explains when the briefing has expired", async () => {
    vi.mocked(contractsApi.getDraft).mockRejectedValue(
      new ApiError(404, "NOT_FOUND"),
    );
    renderPage();

    expect(
      await screen.findByRole("heading", {
        name: "This briefing is no longer here",
      }),
    ).toBeVisible();
  });
});
