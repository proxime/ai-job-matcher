import { describe, expect, it } from "vitest";
import { compareRateWithMinimum } from "./rate.ts";

const hourly = (min: number, max: number) =>
  ({ min, max, period: "hour", currency: "PLN" }) as const;

describe("compareRateWithMinimum", () => {
  it("is unknown when the offer gives no pay", () => {
    expect(compareRateWithMinimum(null, 1, 130)).toBe("unknown");
  });

  it("is unknown when the exchange rate is not available", () => {
    expect(compareRateWithMinimum(hourly(150, 180), undefined, 130)).toBe(
      "unknown",
    );
  });

  it("is above when the whole range reaches the minimum", () => {
    expect(compareRateWithMinimum(hourly(130, 160), 1, 130)).toBe("above");
  });

  it("is within when the minimum falls inside the range", () => {
    expect(compareRateWithMinimum(hourly(110, 140), 1, 130)).toBe("within");
  });

  it("is below when even the top of the range is under the minimum", () => {
    expect(compareRateWithMinimum(hourly(90, 120), 1, 130)).toBe("below");
  });

  it("converts weekly, monthly, daily and yearly pay to an hourly rate", () => {
    const pay = (min: number, max: number, period: "day" | "week" | "month" | "year") =>
      ({ min, max, period, currency: "PLN" }) as const;

    expect(compareRateWithMinimum(pay(5600, 6000, "week"), 1, 130)).toBe(
      "above",
    );
    expect(compareRateWithMinimum(pay(14000, 17000, "month"), 1, 130)).toBe(
      "below",
    );
    expect(compareRateWithMinimum(pay(1200, 1200, "day"), 1, 130)).toBe(
      "above",
    );
    expect(compareRateWithMinimum(pay(240000, 300000, "year"), 1, 130)).toBe(
      "within",
    );
  });

  it("converts another currency to PLN with the given rate", () => {
    const euros = { min: 5000, max: 6500, period: "month", currency: "EUR" } as const;

    expect(compareRateWithMinimum(euros, 4.4, 130)).toBe("above");
    expect(compareRateWithMinimum(euros, 4.4, 140)).toBe("within");
    expect(compareRateWithMinimum(euros, 4.4, 180)).toBe("below");
  });
});
