import { beforeEach, describe, expect, it, vi } from "vitest";
import { queryClient } from "../../app/query-client.ts";
import { isSignedIn } from "../../lib/auth.ts";
import { sampleProfile } from "../../test-fixtures.ts";
import { getProfile } from "./api.ts";
import { requireProfile } from "./guards.ts";

vi.mock("../../lib/auth.ts");
vi.mock("./api.ts");

beforeEach(() => {
  queryClient.clear();
  vi.mocked(getProfile).mockReset();
  vi.mocked(isSignedIn).mockResolvedValue(true);
});

describe("requireProfile", () => {
  it("lets a user with a profile through", async () => {
    vi.mocked(getProfile).mockResolvedValue(sampleProfile);

    await expect(requireProfile()).resolves.toBeNull();
  });

  it("sends a user without a profile to the profile page", async () => {
    vi.mocked(getProfile).mockResolvedValue(null);

    const response = await requireProfile();

    expect(response?.status).toBe(302);
    expect(response?.headers.get("Location")).toBe("/profile");
  });

  it("does not block the app when the profile can't be loaded", async () => {
    vi.mocked(getProfile).mockRejectedValue(new Error("offline"));

    await expect(requireProfile()).resolves.toBeNull();
  });

  it("leaves a signed-out visitor to the sign-in guard", async () => {
    vi.mocked(isSignedIn).mockResolvedValue(false);

    await expect(requireProfile()).resolves.toBeNull();
    expect(getProfile).not.toHaveBeenCalled();
  });
});
