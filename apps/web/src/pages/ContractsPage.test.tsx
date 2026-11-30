import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as contractsApi from "../features/contracts/api.ts";
import * as profileApi from "../features/profile/api.ts";
import { buildOffer, sampleProfile } from "../test-fixtures.ts";
import { ContractsPage } from "./ContractsPage.tsx";

vi.mock("../features/contracts/api.ts");
vi.mock("../features/profile/api.ts");

const { analysis } = buildOffer();

const offers = [
  buildOffer({
    id: "low",
    company: "Pierside Retail",
    title: "Fullstack Developer",
    analysis: { ...analysis, score: 55 },
  }),
  buildOffer({
    id: "top",
    company: "Harborline Systems",
    title: "Senior Front-end Engineer",
  }),
  buildOffer({
    id: "closed",
    company: "Saltgrid",
    title: "Senior Frontend Engineer",
    status: "rejected",
    analysis: { ...analysis, score: 80 },
  }),
];

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={["/contracts"]}>
        <ContractsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const listedCompanies = () =>
  within(screen.getByRole("region", { name: "Contract list" }))
    .getAllByRole("listitem")
    .map((item) => item.querySelector(".font-bold")?.textContent);

beforeEach(() => {
  vi.mocked(contractsApi.listContracts).mockResolvedValue(offers);
  vi.mocked(contractsApi.updateContract).mockResolvedValue(offers[1]);
  vi.mocked(profileApi.getProfile).mockResolvedValue(sampleProfile);
});

describe("ContractsPage", () => {
  it("lists active contracts from the best match down and previews the first", async () => {
    renderPage();

    expect(
      await screen.findByRole("button", { name: "Active · 2" }),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Closed · 1" })).toBeVisible();
    expect(listedCompanies()).toEqual([
      "Harborline Systems",
      "Pierside Retail",
    ]);
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Senior Front-end Engineer",
      }),
    ).toBeVisible();
    expect(await screen.findByText("vs your 130 PLN/h")).toBeVisible();
  });

  it("shows closed contracts when that filter is chosen", async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole("button", { name: "Closed · 1" }));

    expect(listedCompanies()).toEqual(["Saltgrid"]);
    expect(screen.getByRole("button", { name: "Closed · 1" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("narrows the list by company or role", async () => {
    const user = userEvent.setup();
    renderPage();

    await user.type(
      await screen.findByLabelText("Search contracts"),
      "fullstack",
    );
    expect(listedCompanies()).toEqual(["Pierside Retail"]);

    await user.clear(screen.getByLabelText("Search contracts"));
    await user.type(screen.getByLabelText("Search contracts"), "zzz");
    expect(screen.getByText("No contracts match.")).toBeVisible();
  });

  it("saves a status chosen in the preview", async () => {
    const user = userEvent.setup();
    renderPage();

    await user.selectOptions(await screen.findByLabelText("Status"), "sent");

    const [id, patch] = vi.mocked(contractsApi.updateContract).mock.calls[0];
    expect(id).toBe("top");
    expect(patch).toEqual({ status: "sent" });
  });

  it("invites the user to analyze an offer when there are no contracts", async () => {
    vi.mocked(contractsApi.listContracts).mockResolvedValue([]);
    renderPage();

    expect(
      await screen.findByRole("heading", { name: "No contracts yet" }),
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Analyze an offer" }),
    ).toHaveAttribute("href", "/analyze");
  });

  it("explains when the contracts can't be loaded", async () => {
    vi.mocked(contractsApi.listContracts).mockRejectedValue(
      new Error("offline"),
    );
    renderPage();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "We couldn't load your contracts.",
    );
  });
});
