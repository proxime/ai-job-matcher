import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { sampleProfile } from "../../test-fixtures.ts";
import { ProfileForm } from "./ProfileForm.tsx";

const save = () => screen.getByRole("button", { name: "Save and continue" });

describe("ProfileForm", () => {
  it("starts empty for a user without a profile", () => {
    render(<ProfileForm profile={null} saving={false} onSave={vi.fn()} />);

    expect(screen.getByLabelText("Headline")).toHaveValue("");
    expect(screen.queryByRole("listitem")).not.toBeInTheDocument();
  });

  it("shows what is missing and doesn't save an empty form", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    render(<ProfileForm profile={null} saving={false} onSave={onSave} />);

    await user.click(save());

    expect(
      await screen.findByText("Describe yourself in a few words."),
    ).toBeVisible();
    expect(screen.getByText("Enter your years of experience.")).toBeVisible();
    expect(screen.getByText("Enter your minimum rate.")).toBeVisible();
    expect(screen.getByText("Add at least one skill.")).toBeVisible();
    expect(screen.getByLabelText("Headline")).toBeInvalid();
    expect(onSave).not.toHaveBeenCalled();
  });

  it("saves a completed form as a profile", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    render(<ProfileForm profile={null} saving={false} onSave={onSave} />);

    await user.type(screen.getByLabelText("Headline"), "  Senior Frontend  ");
    await user.type(screen.getByLabelText("Years of experience"), "6");
    await user.type(screen.getByLabelText(/Minimum rate/), "130");
    await user.type(screen.getByLabelText("Skills"), "React{Enter}");
    await user.type(screen.getByLabelText("Skills"), "TypeScript{Enter}");
    await user.click(screen.getByLabelText("Remote only"));
    await user.click(screen.getByLabelText("B2B contract"));
    await user.click(save());

    await vi.waitFor(() => expect(onSave).toHaveBeenCalledOnce());
    expect(onSave.mock.calls[0][0]).toEqual(sampleProfile);
  });

  it("doesn't add the same skill twice and lets the user remove one", async () => {
    const user = userEvent.setup();
    render(
      <ProfileForm profile={sampleProfile} saving={false} onSave={vi.fn()} />,
    );

    await user.type(screen.getByLabelText("Skills"), "react{Enter}");
    expect(screen.getAllByRole("listitem")).toHaveLength(2);

    await user.click(screen.getByRole("button", { name: "Remove React" }));
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    expect(screen.getByRole("listitem")).toHaveTextContent("TypeScript");
  });

  it("disables saving while a save is in progress", () => {
    render(<ProfileForm profile={sampleProfile} saving onSave={vi.fn()} />);

    expect(save()).toBeDisabled();
  });
});
