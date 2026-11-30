import type { Profile } from "@jm/shared";
import { rateVsMinimumInfo } from "./status.ts";
import type { Analysis } from "./types.ts";

const withThousands = (amount: number) =>
  amount.toLocaleString("en-US").replaceAll(",", " ");

export function describeRate(analysis: Analysis, profile?: Profile | null) {
  const accepted = profile?.preferences.contract ?? [];
  const contract = analysis.rateContract ?? accepted[0] ?? "B2B";
  const minimum =
    contract === "B2B"
      ? profile?.minRatePlnPerHour
      : profile?.minSalaryPlnPerMonth;
  const unit = contract === "B2B" ? "PLN/h" : "PLN/month";
  const { label, className } = rateVsMinimumInfo[analysis.rateVsMinimum];
  const showContract = analysis.rateContract && accepted.length > 1;

  return {
    term:
      minimum === undefined
        ? "vs your minimum"
        : `vs your ${withThousands(minimum)} ${unit}`,
    value: showContract ? `${label} (${analysis.rateContract})` : label,
    className,
  };
}
