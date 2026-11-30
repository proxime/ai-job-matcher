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
  month: 160,
  year: 1920,
};

const minimumUnit: Record<
  ContractType,
  { hours: number; unit: string; contractName: string }
> = {
  B2B: { hours: hoursIn.hour, unit: "PLN/h", contractName: "B2B" },
  UoP: {
    hours: hoursIn.month,
    unit: "PLN/month",
    contractName: "an employment contract",
  },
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

interface ComparedPay {
  rateVsMinimum: RateVsMinimum;
  rateContract: ContractType;
  highestPlnPerHour: number;
}

function contractOf(pay: PayRange, accepted: ContractType[]): ContractType {
  if (pay.contract !== "unknown") {
    return pay.contract;
  }
  return accepted.length === 1 ? accepted[0] : "B2B";
}

function minimumOf(profile: Profile, contract: ContractType) {
  return contract === "B2B"
    ? profile.minRatePlnPerHour
    : profile.minSalaryPlnPerMonth;
}

function compare(
  { pay, plnPerCurrencyUnit }: PayWithRate,
  rateContract: ContractType,
  profile: Profile,
): ComparedPay | undefined {
  const minimum = minimumOf(profile, rateContract);
  if (!plnPerCurrencyUnit || minimum === undefined) {
    return undefined;
  }

  const minimumPlnPerHour = minimum / minimumUnit[rateContract].hours;
  const toPlnPerHour = (amount: number) =>
    (amount * plnPerCurrencyUnit) / hoursIn[pay.period];
  const lowest = toPlnPerHour(Math.min(pay.min, pay.max));
  const highest = toPlnPerHour(Math.max(pay.min, pay.max));

  const rateVsMinimum =
    lowest >= minimumPlnPerHour
      ? "above"
      : highest < minimumPlnPerHour
        ? "below"
        : "within";
  return { rateVsMinimum, rateContract, highestPlnPerHour: highest };
}

function bestComparison(
  pays: PayWithRate[],
  profile: Profile,
): ComparedPay | undefined {
  const accepted = profile.preferences.contract;

  const comparisons = pays.flatMap((entry) => {
    const rateContract = contractOf(entry.pay, accepted);
    if (!accepted.includes(rateContract)) {
      return [];
    }
    return compare(entry, rateContract, profile) ?? [];
  });

  for (const outcome of bestFirst) {
    const match = comparisons.find(
      (comparison) => comparison.rateVsMinimum === outcome,
    );
    if (match) {
      return match;
    }
  }
  return undefined;
}

export function compareRateWithMinimum(
  pays: PayWithRate[],
  profile: Profile,
): RateComparison {
  const best = bestComparison(pays, profile);

  return best
    ? { rateVsMinimum: best.rateVsMinimum, rateContract: best.rateContract }
    : { rateVsMinimum: "unknown" };
}

const withThousands = (amount: number) =>
  Math.round(amount).toLocaleString("en-US").replaceAll(",", " ");

export function describePayBelowMinimum(
  pays: PayWithRate[],
  profile: Profile,
): string | undefined {
  const best = bestComparison(pays, profile);
  const minimum = best && minimumOf(profile, best.rateContract);
  if (best?.rateVsMinimum !== "below" || minimum === undefined) {
    return undefined;
  }

  const { hours, unit, contractName } = minimumUnit[best.rateContract];
  const highest = withThousands(best.highestPlnPerHour * hours);

  return `The pay reaches about ${highest} ${unit} on ${contractName}, below your minimum of ${withThousands(minimum)} ${unit}.`;
}
