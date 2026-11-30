import type { ModelAnalysis, PayPeriod, RateVsMinimum } from "@jm/shared";

const hoursIn: Record<PayPeriod, number> = {
  hour: 1,
  day: 8,
  week: 40,
  month: 168,
  year: 2016,
};

export function compareRateWithMinimum(
  pay: ModelAnalysis["pay"],
  plnPerCurrencyUnit: number | undefined,
  minRatePlnPerHour: number,
): RateVsMinimum {
  if (!pay || !plnPerCurrencyUnit) {
    return "unknown";
  }

  const toPlnPerHour = (amount: number) =>
    (amount * plnPerCurrencyUnit) / hoursIn[pay.period];
  const lowest = toPlnPerHour(Math.min(pay.min, pay.max));
  const highest = toPlnPerHour(Math.max(pay.min, pay.max));

  if (lowest >= minRatePlnPerHour) {
    return "above";
  }
  return highest < minRatePlnPerHour ? "below" : "within";
}
