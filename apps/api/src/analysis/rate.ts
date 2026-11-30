import type {
  ContractType,
  PayPeriod,
  PayRange,
  Profile,
  RateVsMinimum,
} from "@jm/shared";

const hoursIn: Record<PayPeriod, number> = {
  hour: 1,
  day: 8,
  week: 40,
  month: 168,
  year: 2016,
};

const bestFirst: RateVsMinimum[] = ["above", "within", "below"];

export interface PayWithRate {
  pay: PayRange;
  plnPerCurrencyUnit: number | undefined;
}

export interface RateComparison {
  rateVsMinimum: RateVsMinimum;
  rateContract?: ContractType;
}

function contractOf(pay: PayRange, accepted: ContractType[]): ContractType {
  if (pay.contract !== "unknown") {
    return pay.contract;
  }
  return accepted.length === 1 ? accepted[0] : "B2B";
}

function minimumPlnPerHour(profile: Profile, contract: ContractType) {
  if (contract === "B2B") {
    return profile.minRatePlnPerHour;
  }
  return profile.minSalaryPlnPerMonth === undefined
    ? undefined
    : profile.minSalaryPlnPerMonth / hoursIn.month;
}

function compare(
  { pay, plnPerCurrencyUnit }: PayWithRate,
  minimum: number | undefined,
): RateVsMinimum | undefined {
  if (!plnPerCurrencyUnit || minimum === undefined) {
    return undefined;
  }

  const toPlnPerHour = (amount: number) =>
    (amount * plnPerCurrencyUnit) / hoursIn[pay.period];
  const lowest = toPlnPerHour(Math.min(pay.min, pay.max));
  const highest = toPlnPerHour(Math.max(pay.min, pay.max));

  if (lowest >= minimum) {
    return "above";
  }
  return highest < minimum ? "below" : "within";
}

export function compareRateWithMinimum(
  pays: PayWithRate[],
  profile: Profile,
): RateComparison {
  const accepted = profile.preferences.contract;

  const comparisons = pays.flatMap((entry) => {
    const rateContract = contractOf(entry.pay, accepted);
    if (!accepted.includes(rateContract)) {
      return [];
    }
    const rateVsMinimum = compare(
      entry,
      minimumPlnPerHour(profile, rateContract),
    );
    return rateVsMinimum ? [{ rateVsMinimum, rateContract }] : [];
  });

  for (const outcome of bestFirst) {
    const match = comparisons.find(
      (comparison) => comparison.rateVsMinimum === outcome,
    );
    if (match) {
      return match;
    }
  }
  return { rateVsMinimum: "unknown" };
}
