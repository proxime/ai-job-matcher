import type { Profile } from "@jm/shared";
import { describe, expect, it } from "vitest";
import { sampleProfile } from "../test-fixtures.ts";
import { describeOfficeRequirement } from "./work-mode.ts";

const remoteOnly: Profile = {
  ...sampleProfile,
  preferences: { ...sampleProfile.preferences, remoteOnly: true },
};
const anywhere: Profile = {
  ...sampleProfile,
  preferences: { ...sampleProfile.preferences, remoteOnly: false },
};

describe("describeOfficeRequirement", () => {
  it("accepts an offer that lets the candidate choose remote work", () => {
    expect(
      describeOfficeRequirement(
        ["remote", "hybrid", "on-site"],
        "Remote, Hybrid or On-site in Gdańsk",
        remoteOnly,
      ),
    ).toBeUndefined();
  });

  it("names the office requirement for a candidate who wants remote only", () => {
    expect(
      describeOfficeRequirement(["hybrid"], "Hybrid, Gdańsk", remoteOnly),
    ).toBe(
      "You want remote work only, and this offer requires an office: Hybrid, Gdańsk.",
    );
  });

  it("stays quiet when the offer does not say where the work happens", () => {
    expect(describeOfficeRequirement([], null, remoteOnly)).toBeUndefined();
  });

  it("stays quiet for a candidate who accepts office work", () => {
    expect(
      describeOfficeRequirement(["on-site"], "On-site, Gdańsk", anywhere),
    ).toBeUndefined();
  });
});
