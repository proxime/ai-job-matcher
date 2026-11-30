import { beforeEach, describe, expect, it } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { acceptSession, clearSession, readSession } from "./session.ts";

const appOrigin = "https://app.test";
const hourFromNow = () => Date.now() + 60 * 60 * 1000;
const message = (expiresAt = hourFromNow()) => ({
  type: "job-coast-session",
  accessToken: "access-token",
  expiresAt,
});

beforeEach(() => {
  fakeBrowser.reset();
});

describe("acceptSession", () => {
  it("stores a session sent by the app", async () => {
    await expect(acceptSession(message(), appOrigin)).resolves.toBe(true);
    await expect(readSession()).resolves.toMatchObject({
      accessToken: "access-token",
    });
  });

  it("refuses a session from any other website", async () => {
    await expect(
      acceptSession(message(), "https://evil.example"),
    ).resolves.toBe(false);
    await expect(readSession()).resolves.toBeUndefined();
  });

  it("refuses a message of another shape", async () => {
    await expect(
      acceptSession({ type: "job-coast-session" }, appOrigin),
    ).resolves.toBe(false);
    await expect(acceptSession("hello", appOrigin)).resolves.toBe(false);
  });
});

describe("readSession", () => {
  it("treats an expired or nearly expired session as signed out", async () => {
    await acceptSession(message(Date.now() + 30_000), appOrigin);

    await expect(readSession()).resolves.toBeUndefined();
  });

  it("is signed out after disconnecting", async () => {
    await acceptSession(message(), appOrigin);
    await clearSession();

    await expect(readSession()).resolves.toBeUndefined();
  });
});
