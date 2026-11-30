import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { sampleStates } from "./sample.ts";
import type { WidgetActions, WidgetState } from "./types.ts";
import { Widget } from "./Widget.tsx";

const stateNamed = (name: WidgetState["name"]) =>
  sampleStates.find((state) => state.name === name)!;

function renderWidget(name: WidgetState["name"]) {
  const actions: WidgetActions = {
    onSignIn: vi.fn(),
    onAnalyze: vi.fn(),
    onRetry: vi.fn(),
    onClose: vi.fn(),
  };
  render(<Widget state={stateNamed(name)} {...actions} />);
  return actions;
}

describe("Widget", () => {
  it.each(sampleStates.map((state) => state.name))(
    "shows the Job Coast name and a close button in the %s state",
    async (name) => {
      const user = userEvent.setup();
      const actions = renderWidget(name);

      expect(screen.getByRole("main")).toHaveTextContent("JOB COAST");

      await user.click(screen.getByRole("button", { name: "Close Job Coast" }));

      expect(actions.onClose).toHaveBeenCalledOnce();
    },
  );

  it("offers sign-in and a link to create an account when signed out", async () => {
    const user = userEvent.setup();
    const actions = renderWidget("signed-out");

    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(actions.onSignIn).toHaveBeenCalledOnce();
    expect(screen.getByRole("link", { name: "Create one" })).toHaveAttribute(
      "href",
      "https://app.test/sign-up",
    );
  });

  it("shows the detected offer and starts the analysis on click", async () => {
    const user = userEvent.setup();
    const actions = renderWidget("offer-detected");

    expect(
      screen.getByRole("heading", {
        name: "Senior Front-end Engineer with React",
      }),
    ).toBeVisible();
    expect(screen.getByText("170–180 PLN/h")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Analyze this offer" }));

    expect(actions.onAnalyze).toHaveBeenCalledOnce();
  });

  it("says that only this page is sent before analyzing an unknown page", () => {
    renderWidget("unknown-page");

    expect(
      screen.getByText("Only this page's text is sent, and only when you click."),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Analyze this page" })).toBeVisible();
  });

  it("shows progress while analyzing", () => {
    renderWidget("analyzing");

    expect(screen.getByRole("status")).toHaveTextContent(
      "Compiling the briefing…",
    );
  });

  it("sends the user to the app when the briefing is ready, without showing the result", () => {
    renderWidget("ready");

    expect(
      screen.getByRole("link", { name: "Open the briefing ↗" }),
    ).toHaveAttribute("href", "https://app.test/analyze/drafts/sample-draft");
    expect(screen.queryByText(/%/)).toBeNull();
  });

  it("says it is checking the page while loading", () => {
    renderWidget("loading");

    expect(screen.getByRole("status")).toHaveTextContent("Checking this page…");
  });

  it("explains a problem, links to the fix and lets the user retry", async () => {
    const user = userEvent.setup();
    const actions = renderWidget("problem");

    expect(
      screen.getByRole("heading", { name: "Complete your profile first" }),
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Open your profile ↗" }),
    ).toHaveAttribute("href", "https://app.test/profile");

    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(actions.onRetry).toHaveBeenCalledOnce();
  });

  it("links an already analyzed offer to the app and offers a new analysis", async () => {
    const user = userEvent.setup();
    const actions = renderWidget("already-analyzed");

    expect(
      screen.getByText("On 25.11.2026, saved as #014 · To send."),
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Open in the app ↗" }),
    ).toHaveAttribute("href", "https://app.test/contracts/sample-contract");

    await user.click(screen.getByRole("button", { name: "Analyze again" }));

    expect(actions.onAnalyze).toHaveBeenCalledOnce();
  });

  it("points to the app when the page is not a job offer", () => {
    renderWidget("not-an-offer");

    expect(
      screen.getByRole("heading", {
        name: "This page doesn't look like a job offer",
      }),
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Paste the text in the app" }),
    ).toHaveAttribute("href", "https://app.test/analyze");
  });
});
