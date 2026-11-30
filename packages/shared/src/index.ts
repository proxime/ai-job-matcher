import { z } from "zod";
import { MAX_OFFER_TEXT_LENGTH } from "./analyze-form.ts";

export {
  MAX_OFFER_TEXT_LENGTH,
  analyzeFormSchema,
  offerLink,
  type AnalyzeFormValues,
  type AnalyzeMode,
} from "./analyze-form.ts";
export { ApiError, ApiErrorBody, ApiErrorCode } from "./api-error.ts";
export {
  composeOfferText,
  describeJobPosting,
  findJobPosting,
  summarizeJobPosting,
  tidyText,
  type JobPosting,
} from "./job-posting.ts";
export {
  EXTENSION_ID,
  ExtensionSession,
  ExtensionSessionReply,
} from "./extension.ts";
export {
  confirmEmailSchema,
  emailSchema,
  newPasswordSchema,
  passwordHint,
  signInSchema,
  signUpSchema,
  type Credentials,
} from "./auth-forms.ts";

export const WebConfig = z.object({
  apiUrl: z.url(),
  userPoolId: z.string().min(1),
  userPoolClientId: z.string().min(1),
});
export type WebConfig = z.infer<typeof WebConfig>;

export const ContractType = z.enum(["B2B", "UoP"]);
export type ContractType = z.infer<typeof ContractType>;

export const skillLevelNames = [
  "Basics",
  "Junior",
  "Regular",
  "Advanced",
  "Expert",
] as const;

export const Skill = z.object({
  name: z.string().trim().min(1),
  level: z.int().min(1).max(skillLevelNames.length),
});
export type Skill = z.infer<typeof Skill>;

export const LanguageLevel = z.enum([
  "A1",
  "A2",
  "B1",
  "B2",
  "C1",
  "C2",
  "Native",
]);
export type LanguageLevel = z.infer<typeof LanguageLevel>;

export const Language = z.object({
  name: z.string().trim().min(1),
  level: LanguageLevel,
});
export type Language = z.infer<typeof Language>;

const minimumPay = z
  .number({ error: "Enter an amount." })
  .min(1, "Enter an amount above zero.")
  .optional();

export const Profile = z
  .object({
    headline: z.string().trim().min(1, "Describe yourself in a few words."),
    yearsOfExperience: z
      .number({ error: "Enter your years of experience." })
      .min(0, "This can't be negative.")
      .max(60, "Enter 60 or fewer."),
    skills: z.array(Skill).min(1, "Add at least one skill."),
    languages: z.array(Language),
    minRatePlnPerHour: minimumPay,
    minSalaryPlnPerMonth: minimumPay,
    preferences: z.object({
      remoteOnly: z.boolean(),
      contract: z
        .array(ContractType)
        .min(1, "Choose at least one contract type."),
    }),
  })
  .superRefine((profile, context) => {
    const accepts = (contract: ContractType) =>
      profile.preferences.contract.includes(contract);

    if (accepts("B2B") && profile.minRatePlnPerHour === undefined) {
      context.addIssue({
        code: "custom",
        path: ["minRatePlnPerHour"],
        message: "Enter your minimum B2B rate.",
      });
    }
    if (accepts("UoP") && profile.minSalaryPlnPerMonth === undefined) {
      context.addIssue({
        code: "custom",
        path: ["minSalaryPlnPerMonth"],
        message: "Enter your minimum salary.",
      });
    }
  });
export type Profile = z.infer<typeof Profile>;

export const OfferStatus = z.enum([
  "to-send",
  "sent",
  "contact",
  "hr",
  "task",
  "tech",
  "offer",
  "rejected",
  "no-reply",
]);
export type OfferStatus = z.infer<typeof OfferStatus>;

export const Recommendation = z.enum(["apply", "quick-shot", "skip"]);
export type Recommendation = z.infer<typeof Recommendation>;

export const RateVsMinimum = z.enum(["above", "within", "below", "unknown"]);
export type RateVsMinimum = z.infer<typeof RateVsMinimum>;

export const OfferSource = z.enum(["extension", "url", "paste"]);
export type OfferSource = z.infer<typeof OfferSource>;

export const Objective = z.object({
  text: z.string().min(1),
  done: z.boolean(),
});
export type Objective = z.infer<typeof Objective>;

export const Analysis = z.object({
  score: z.int().min(0).max(100),
  recommendation: Recommendation,
  strengths: z.array(z.string()),
  gaps: z.array(z.string()),
  rateVsMinimum: RateVsMinimum,
  rateContract: ContractType.optional(),
  prep: z.array(Objective),
  summary: z.string(),
  mustHave: z.array(z.string()).optional(),
  niceToHave: z.array(z.string()).optional(),
});
export type Analysis = z.infer<typeof Analysis>;

export const Offer = z.object({
  id: z.string().min(1),
  number: z.int().positive(),
  company: z.string().min(1),
  title: z.string().min(1),
  url: z.url().optional(),
  rate: z.string().optional(),
  workMode: z.string().optional(),
  source: OfferSource,
  rawText: z.string().max(MAX_OFFER_TEXT_LENGTH).optional(),
  status: OfferStatus,
  appliedAt: z.iso.date().optional(),
  notes: z.string().optional(),
  analysis: Analysis,
  createdAt: z.iso.datetime(),
});
export type Offer = z.infer<typeof Offer>;

export const OfferSummary = Offer.omit({ rawText: true });
export type OfferSummary = z.infer<typeof OfferSummary>;

export const OfferDraft = Offer.omit({
  id: true,
  number: true,
  status: true,
  appliedAt: true,
  notes: true,
});
export type OfferDraft = z.infer<typeof OfferDraft>;

const offerUrl = z.url({ protocol: /^https?$/ });

export const AnalyzeRequest = z.discriminatedUnion("source", [
  z.object({
    source: z.literal("paste"),
    text: z.string().trim().min(1).max(MAX_OFFER_TEXT_LENGTH),
    url: offerUrl.optional(),
    force: z.boolean().optional(),
  }),
  z.object({
    source: z.literal("url"),
    url: offerUrl,
    force: z.boolean().optional(),
  }),
  z.object({
    source: z.literal("extension"),
    url: offerUrl,
    text: z.string().trim().min(1).max(MAX_OFFER_TEXT_LENGTH),
    force: z.boolean().optional(),
  }),
]);
export type AnalyzeRequest = z.infer<typeof AnalyzeRequest>;

export const AnalyzeResult = z.discriminatedUnion("isJobOffer", [
  z.object({ isJobOffer: z.literal(false) }),
  z.object({
    isJobOffer: z.literal(true),
    draft: OfferDraft,
    draftId: z.string().optional(),
  }),
]);
export type AnalyzeResult = z.infer<typeof AnalyzeResult>;

export const AnalyzedPage = z.object({
  analyzedAt: z.iso.datetime(),
  draftId: z.string().optional(),
  contract: Offer.pick({ id: true, number: true, status: true }).optional(),
});
export type AnalyzedPage = z.infer<typeof AnalyzedPage>;

export const PayPeriod = z.enum(["hour", "day", "week", "month", "year"]);
export type PayPeriod = z.infer<typeof PayPeriod>;

export const PayRange = z.object({
  contract: z
    .enum(["B2B", "UoP", "unknown"])
    .describe(
      "B2B for business-to-business or invoice-based work, UoP for an employment contract, unknown when the offer does not say.",
    ),
  min: z.number(),
  max: z.number().describe("Equal to min when the offer gives one amount."),
  period: PayPeriod,
  currency: z.string().describe("ISO 4217 code such as PLN, EUR or USD."),
});
export type PayRange = z.infer<typeof PayRange>;

export const WorkMode = z.enum(["remote", "hybrid", "on-site"]);
export type WorkMode = z.infer<typeof WorkMode>;

export const ModelAnalysis = z.object({
  isJobOffer: z
    .boolean()
    .describe("Whether the text is a job offer for a specific role."),
  company: z.string().describe("The hiring company, or an empty string."),
  title: z.string().describe("The job title, or an empty string."),
  rate: z
    .string()
    .nullable()
    .describe("The pay exactly as the offer states it, or null."),
  workMode: z
    .string()
    .nullable()
    .describe(
      "Every work mode the offer allows (Remote, Hybrid, On-site), with the city if given, or null.",
    ),
  workModes: z
    .array(WorkMode)
    .describe(
      "Every work mode the offer allows. Empty when the offer does not say.",
    ),
  pay: z
    .array(PayRange)
    .describe(
      "Every pay range the offer states, one entry per contract type, as plain numbers in the offer's own currency. Empty when the offer gives no pay or only a price for a whole project.",
    ),
  score: z.number().describe("Match with the profile, a whole number 0-100."),
  recommendation: Recommendation,
  summary: z.string().describe("Two sentences addressed to the candidate."),
  strengths: z
    .array(z.string())
    .describe("Up to five short reasons the candidate fits."),
  gaps: z
    .array(z.string())
    .describe("Up to five short risks or missing requirements."),
  prep: z
    .array(z.string())
    .describe("Up to five concrete things to prepare before an interview."),
  mustHave: z
    .array(z.string())
    .describe(
      "Up to eight things the employer requires: skills with the expected level or years, languages, availability, location or contract rules.",
    ),
  niceToHave: z
    .array(z.string())
    .describe("Up to five things the offer lists as optional or a plus."),
});
export type ModelAnalysis = z.infer<typeof ModelAnalysis>;

export const OfferPatch = Offer.pick({ status: true, notes: true })
  .partial()
  .extend({
    appliedAt: z.iso.date().nullable().optional(),
    prep: z.array(Objective).optional(),
  });
export type OfferPatch = z.infer<typeof OfferPatch>;

export function applyOfferPatch<Contract extends OfferSummary>(
  offer: Contract,
  { prep, appliedAt, ...fields }: OfferPatch,
): Contract {
  return {
    ...offer,
    ...fields,
    appliedAt: appliedAt === undefined ? offer.appliedAt : (appliedAt ?? undefined),
    analysis: prep ? { ...offer.analysis, prep } : offer.analysis,
  };
}
