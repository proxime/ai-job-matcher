import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AnalyzeForm } from "./AnalyzeForm.tsx";
import type { AnalyzeFormValues } from "./schema.ts";

const emptyLink: AnalyzeFormValues = { mode: "link", url: "", text: "" };
const analyze = () => screen.getByRole("button", { name: "Analyze" });

describe("AnalyzeForm", () => {
  it("asks for a link before analyzing", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<AnalyzeForm defaultValues={emptyLink} onSubmit={onSubmit} />);

    await user.click(analyze());

    expect(
      await screen.findByText("Paste the link to the offer."),
    ).toBeVisible();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("rejects text that isn't a web link", async () => {
    const user = userEvent.setup();
    render(<AnalyzeForm defaultValues={emptyLink} onSubmit={vi.fn()} />);

    await user.type(screen.getByLabelText("Offer link"), "not a link");
    await user.click(analyze());

    expect(
      await screen.findByText("Enter a full link that starts with https://"),
    ).toBeVisible();
  });

  it("submits a valid link", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<AnalyzeForm defaultValues={emptyLink} onSubmit={onSubmit} />);

    await user.type(
      screen.getByLabelText("Offer link"),
      "https://example.com/jobs/1",
    );
    await user.click(analyze());

    await vi.waitFor(() => expect(onSubmit).toHaveBeenCalledOnce());
    expect(onSubmit.mock.calls[0][0]).toEqual({
      mode: "link",
      url: "https://example.com/jobs/1",
      text: "",
    });
  });

  it("switches to pasted text and keeps the link that was typed", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<AnalyzeForm defaultValues={emptyLink} onSubmit={onSubmit} />);

    await user.type(
      screen.getByLabelText("Offer link"),
      "https://example.com/jobs/1",
    );
    await user.click(screen.getByRole("tab", { name: "Paste text" }));
    await user.click(analyze());
    expect(
      await screen.findByText("Paste the text of the offer."),
    ).toBeVisible();

    await user.type(screen.getByLabelText("Offer text"), "Senior React role");
    await user.click(analyze());

    await vi.waitFor(() => expect(onSubmit).toHaveBeenCalledOnce());
    expect(onSubmit.mock.calls[0][0]).toEqual({
      mode: "text",
      url: "https://example.com/jobs/1",
      text: "Senior React role",
    });
  });

  it("moves between the tabs with the arrow keys", async () => {
    const user = userEvent.setup();
    render(<AnalyzeForm defaultValues={emptyLink} onSubmit={vi.fn()} />);

    screen.getByRole("tab", { name: "Paste link" }).focus();
    await user.keyboard("{ArrowRight}");

    expect(screen.getByRole("tab", { name: "Paste text" })).toHaveFocus();
    expect(screen.getByRole("tab", { name: "Paste text" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });
});
