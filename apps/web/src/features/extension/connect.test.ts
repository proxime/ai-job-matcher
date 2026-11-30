import { EXTENSION_ID } from "@jm/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getAccessTokenWithExpiry } from "../../lib/auth.ts";
import { connectExtension } from "./connect.ts";

vi.mock("../../lib/auth.ts");

const sendMessage = vi.fn<(id: string, message: unknown) => Promise<unknown>>();
const session = { accessToken: "access-token", expiresAt: 1_800_000_000_000 };

beforeEach(() => {
  sendMessage.mockReset();
  vi.mocked(getAccessTokenWithExpiry).mockResolvedValue(session);
  vi.stubGlobal("chrome", { runtime: { sendMessage } });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("connectExtension", () => {
  it("hands the access token, and nothing longer-lived, to our extension", async () => {
    sendMessage.mockResolvedValue({ connected: true });

    await expect(connectExtension()).resolves.toBe(true);
    expect(sendMessage).toHaveBeenCalledWith(EXTENSION_ID, {
      type: "job-coast-session",
      accessToken: "access-token",
      expiresAt: 1_800_000_000_000,
    });
  });

  it("reports failure when the extension refuses the session", async () => {
    sendMessage.mockResolvedValue({ connected: false });

    await expect(connectExtension()).resolves.toBe(false);
  });

  it("reports failure when the extension is not installed", async () => {
    vi.stubGlobal("chrome", undefined);
    await expect(connectExtension()).resolves.toBe(false);

    vi.stubGlobal("chrome", { runtime: { sendMessage } });
    sendMessage.mockRejectedValue(new Error("Could not establish connection."));
    await expect(connectExtension()).resolves.toBe(false);
  });

  it("sends nothing when nobody is signed in", async () => {
    vi.mocked(getAccessTokenWithExpiry).mockResolvedValue(undefined);

    await expect(connectExtension()).resolves.toBe(false);
    expect(sendMessage).not.toHaveBeenCalled();
  });
});
