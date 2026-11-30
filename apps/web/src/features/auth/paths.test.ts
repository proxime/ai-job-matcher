import { describe, expect, it } from "vitest";
import { pathAfterSignIn, signInPath } from "./paths.ts";

const params = (query: string) => new URLSearchParams(query);

describe("signInPath", () => {
  it("remembers the page the visitor wanted", () => {
    expect(signInPath("/connect-extension")).toBe(
      "/sign-in?next=%2Fconnect-extension",
    );
  });

  it("stays plain for the default landing page", () => {
    expect(signInPath("/")).toBe("/sign-in");
    expect(signInPath("/contracts")).toBe("/sign-in");
  });
});

describe("pathAfterSignIn", () => {
  it("returns to the remembered page", () => {
    expect(pathAfterSignIn(params("next=%2Fconnect-extension"))).toBe(
      "/connect-extension",
    );
  });

  it("opens the contracts when nothing was remembered", () => {
    expect(pathAfterSignIn(params(""))).toBe("/contracts");
  });

  it("never leaves the app", () => {
    expect(pathAfterSignIn(params("next=https%3A%2F%2Fevil.example"))).toBe(
      "/contracts",
    );
    expect(pathAfterSignIn(params("next=%2F%2Fevil.example"))).toBe(
      "/contracts",
    );
  });
});
