import { render, screen, within } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { sampleProfile } from "../../test-fixtures.ts";
import { ProfileForm } from "./ProfileForm.tsx";

const save = () => screen.getByRole("button", { name: "Save and continue" });
const skills = () => within(screen.getByRole("group", { name: "Skills" }));
const languages = () =>
  within(screen.getByRole("group", { name: "Languages" }));

async function addSkill(user: UserEvent, name: string, level: string) {
  await user.type(skills().getByLabelText("Skill name"), name);
  await user.selectOptions(skills().getByLabelText("Level"), level);
  await user.click(skills().getByRole("button", { name: "+ Add skill" }));
}

async function addLanguage(user: UserEvent, name: string, level: string) {
  await user.type(languages().getByLabelText("Language"), name);
  await user.selectOptions(languages().getByLabelText("Level"), level);
  await user.click(languages().getByRole("button", { name: "+ Add language" }));
}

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
    await addSkill(user, "React", "Regular");
    await addSkill(user, "TypeScript", "Regular");
    await addLanguage(user, "English", "B2");
    await user.click(screen.getByLabelText("Remote only"));
    await user.click(screen.getByLabelText("B2B contract"));
    await user.click(save());

    await vi.waitFor(() => expect(onSave).toHaveBeenCalledOnce());
    expect(onSave.mock.calls[0][0]).toEqual(sampleProfile);
  });

  it("lists each skill with its level and lets the user remove one", async () => {
    const user = userEvent.setup();
    render(
      <ProfileForm profile={sampleProfile} saving={false} onSave={vi.fn()} />,
    );

    expect(
      skills()
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["React · Regular×", "TypeScript · Regular×"]);

    await user.click(skills().getByRole("button", { name: "Remove React" }));

    expect(skills().getAllByRole("listitem")).toHaveLength(1);
  });

  it("changes the level when a listed skill is added again", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    render(
      <ProfileForm profile={sampleProfile} saving={false} onSave={onSave} />,
    );

    await addSkill(user, "react", "Expert");
    await user.click(save());

    await vi.waitFor(() => expect(onSave).toHaveBeenCalledOnce());
    expect(onSave.mock.calls[0][0].skills).toEqual([
      { name: "react", level: 5 },
      { name: "TypeScript", level: 3 },
    ]);
  });

  it("adds a skill with the Enter key", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    render(
      <ProfileForm profile={sampleProfile} saving={false} onSave={onSave} />,
    );

    await user.selectOptions(skills().getByLabelText("Level"), "Advanced");
    await user.type(skills().getByLabelText("Skill name"), "GraphQL{Enter}");

    expect(skills().getAllByRole("listitem")).toHaveLength(3);
    expect(skills().getByLabelText("Skill name")).toHaveValue("");
    expect(onSave).not.toHaveBeenCalled();
  });

  it("asks for a level before adding a skill", async () => {
    const user = userEvent.setup();
    render(
      <ProfileForm profile={sampleProfile} saving={false} onSave={vi.fn()} />,
    );

    await user.type(skills().getByLabelText("Skill name"), "GraphQL");
    await user.click(skills().getByRole("button", { name: "+ Add skill" }));

    expect(
      skills().getByText("Enter a name and choose a level."),
    ).toBeVisible();
    expect(skills().getAllByRole("listitem")).toHaveLength(2);
  });

  it("saves a profile without languages", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    render(
      <ProfileForm profile={sampleProfile} saving={false} onSave={onSave} />,
    );

    await user.click(
      languages().getByRole("button", { name: "Remove English" }),
    );
    await user.click(save());

    await vi.waitFor(() => expect(onSave).toHaveBeenCalledOnce());
    expect(onSave.mock.calls[0][0].languages).toEqual([]);
  });

  it("disables saving while a save is in progress", () => {
    render(<ProfileForm profile={sampleProfile} saving onSave={vi.fn()} />);

    expect(save()).toBeDisabled();
  });
});
