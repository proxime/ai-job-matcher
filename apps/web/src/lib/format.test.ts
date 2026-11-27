import { describe, expect, it } from "vitest";
import { formatContractNumber, formatDate } from "./format.ts";

describe("formatDate", () => {
  it("shows a date as day.month.year", () => {
    expect(formatDate("2026-11-25")).toBe("25.11.2026");
  });

  it("accepts a full timestamp", () => {
    expect(formatDate("2026-01-05T10:00:00.000Z")).toBe("05.01.2026");
  });
});

describe("formatContractNumber", () => {
  it("pads the number to three digits", () => {
    expect(formatContractNumber(14)).toBe("#014");
  });

  it("keeps longer numbers as they are", () => {
    expect(formatContractNumber(1234)).toBe("#1234");
  });
});
