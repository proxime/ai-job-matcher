import type { PayRange, Profile } from "@jm/shared";
import { describe, expect, it } from "vitest";
import { sampleProfile } from "../test-fixtures.ts";
import { compareRateWithMinimum, describePayBelowMinimum } from "./rate.ts";

const b2bOnly: Profile = {
  ...sampleProfile,
  minRatePlnPerHour: 130,
  minSalaryPlnPerMonth: undefined,
  preferences: { remoteOnly: true, contract: ["B2B"] },
};

const uopOnly: Profile = {
  ...sampleProfile,
  minRatePlnPerHour: undefined,
  minSalaryPlnPerMonth: 16000,
  preferences: { remoteOnly: true, contract: ["UoP"] },
};

const both: Profile = {
  ...sampleProfile,
  minRatePlnPerHour: 130,
  minSalaryPlnPerMonth: 16000,
  preferences: { remoteOnly: true, contract: ["B2B", "UoP"] },
};

const pay = (
  contract: PayRange["contract"],
  min: number,
  max: number,
  period: PayRange["period"] = "hour",
  currency = "PLN",
): PayRange => ({ contract, min, max, period, currency });

const inPln = (...pays: PayRange[]) =>
  pays.map((entry) => ({ pay: entry, plnPerCurrencyUnit: 1 }));

describe("compareRateWithMinimum", () => {
  it("is unknown when the offer gives no pay", () => {
    expect(compareRateWithMinimum([], b2bOnly)).toEqual({
      rateVsMinimum: "unknown",
    });
  });

  it("is unknown when the exchange rate is not available", () => {
    const pays = [{ pay: pay("B2B", 45, 55, "hour", "CHF"), plnPerCurrencyUnit: undefined }];

    expect(compareRateWithMinimum(pays, b2bOnly).rateVsMinimum).toBe("unknown");
  });

  it("compares B2B pay with the hourly minimum", () => {
    expect(compareRateWithMinimum(inPln(pay("B2B", 130, 160)), b2bOnly)).toEqual(
      { rateVsMinimum: "above", rateContract: "B2B" },
    );
    expect(
      compareRateWithMinimum(inPln(pay("B2B", 110, 140)), b2bOnly).rateVsMinimum,
    ).toBe("within");
    expect(
      compareRateWithMinimum(inPln(pay("B2B", 90, 120)), b2bOnly).rateVsMinimum,
    ).toBe("below");
  });

  it("compares employment pay with the monthly minimum", () => {
    expect(
      compareRateWithMinimum(inPln(pay("UoP", 17000, 20000, "month")), uopOnly),
    ).toEqual({ rateVsMinimum: "above", rateContract: "UoP" });
    expect(
      compareRateWithMinimum(inPln(pay("UoP", 12000, 15000, "month")), uopOnly)
        .rateVsMinimum,
    ).toBe("below");
    expect(
      compareRateWithMinimum(inPln(pay("UoP", 180000, 210000, "year")), uopOnly)
        .rateVsMinimum,
    ).toBe("within");
  });

  it("converts weekly, daily and monthly B2B pay to an hourly rate", () => {
    expect(
      compareRateWithMinimum(inPln(pay("B2B", 5600, 6000, "week")), b2bOnly)
        .rateVsMinimum,
    ).toBe("above");
    expect(
      compareRateWithMinimum(inPln(pay("B2B", 1200, 1200, "day")), b2bOnly)
        .rateVsMinimum,
    ).toBe("above");
    expect(
      compareRateWithMinimum(inPln(pay("B2B", 14000, 17000, "month")), b2bOnly)
        .rateVsMinimum,
    ).toBe("below");
  });

  it("converts another currency to PLN with the given rate", () => {
    const euros = [
      { pay: pay("B2B", 5000, 6500, "month", "EUR"), plnPerCurrencyUnit: 4.4 },
    ];

    expect(compareRateWithMinimum(euros, b2bOnly).rateVsMinimum).toBe("above");
  });

  it("ignores pay for a contract type the candidate does not accept", () => {
    expect(
      compareRateWithMinimum(inPln(pay("UoP", 30000, 35000, "month")), b2bOnly),
    ).toEqual({ rateVsMinimum: "unknown" });
  });

  it("shows the better result when the offer pays well on one contract only", () => {
    const pays = inPln(
      pay("B2B", 100, 120),
      pay("UoP", 17000, 21000, "month"),
    );

    expect(compareRateWithMinimum(pays, both)).toEqual({
      rateVsMinimum: "above",
      rateContract: "UoP",
    });
  });

  it("treats pay without a contract type as the only accepted type", () => {
    expect(
      compareRateWithMinimum(inPln(pay("unknown", 17000, 20000, "month")), uopOnly),
    ).toEqual({ rateVsMinimum: "above", rateContract: "UoP" });
  });

  it("treats pay without a contract type as B2B when both are accepted", () => {
    expect(
      compareRateWithMinimum(inPln(pay("unknown", 150, 180)), both),
    ).toEqual({ rateVsMinimum: "above", rateContract: "B2B" });
  });
});

describe("describePayBelowMinimum", () => {
  it("says nothing when the pay reaches the minimum", () => {
    expect(
      describePayBelowMinimum(inPln(pay("B2B", 120, 140)), b2bOnly),
    ).toBeUndefined();
    expect(describePayBelowMinimum([], b2bOnly)).toBeUndefined();
  });

  it("puts monthly B2B pay next to the hourly minimum", () => {
    expect(
      describePayBelowMinimum(
        inPln(pay("B2B", 10000, 17000, "month")),
        b2bOnly,
      ),
    ).toBe(
      "The pay reaches about 106 PLN/h on B2B, below your minimum of 130 PLN/h.",
    );
  });

  it("puts hourly employment pay next to the monthly minimum", () => {
    expect(
      describePayBelowMinimum(inPln(pay("UoP", 60, 80)), uopOnly),
    ).toBe(
      "The pay reaches about 12 800 PLN/month on an employment contract, below your minimum of 16 000 PLN/month.",
    );
  });

  it("says nothing when another accepted contract type pays enough", () => {
    expect(
      describePayBelowMinimum(
        inPln(pay("B2B", 90, 100), pay("UoP", 17000, 19000, "month")),
        both,
      ),
    ).toBeUndefined();
  });
});
