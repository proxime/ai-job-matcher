import {
  BedrockRuntimeClient,
  ConverseCommand,
} from "@aws-sdk/client-bedrock-runtime";
import {
  ModelAnalysis,
  OfferDraft,
  type AnalyzeResult,
  type OfferSource,
  type Profile,
} from "@jm/shared";
import { z } from "zod";
import { getPlnRate } from "./exchange-rate.ts";
import { buildSystemPrompt, buildUserMessage } from "./prompt.ts";
import { compareRateWithMinimum, describePayBelowMinimum } from "./rate.ts";
import { describeOfficeRequirement } from "./work-mode.ts";

export interface OfferInput {
  source: OfferSource;
  text: string;
  url?: string;
  force?: boolean;
}

const MAX_OUTPUT_TOKENS = 1500;
const ATTEMPTS = 2;

const bedrock = new BedrockRuntimeClient({ maxAttempts: 3 });

const analysisJsonSchema = JSON.stringify(z.toJSONSchema(ModelAnalysis));

function modelId() {
  const id = process.env.ANALYSIS_MODEL_ID;
  if (!id) {
    throw new Error("Missing environment variable: ANALYSIS_MODEL_ID");
  }
  return id;
}

async function askModel(
  profile: Profile,
  offer: OfferInput,
): Promise<ModelAnalysis | undefined> {
  const startedAt = Date.now();
  const response = await bedrock.send(
    new ConverseCommand({
      modelId: modelId(),
      system: [{ text: buildSystemPrompt(offer) }],
      messages: [
        {
          role: "user",
          content: [{ text: buildUserMessage(profile, offer) }],
        },
      ],
      inferenceConfig: { maxTokens: MAX_OUTPUT_TOKENS, temperature: 0.2 },
      outputConfig: {
        textFormat: {
          type: "json_schema",
          structure: {
            jsonSchema: { name: "offer_analysis", schema: analysisJsonSchema },
          },
        },
      },
    }),
  );

  console.log(
    JSON.stringify({
      event: "analysis",
      stopReason: response.stopReason,
      inputTokens: response.usage?.inputTokens,
      outputTokens: response.usage?.outputTokens,
      durationMs: Date.now() - startedAt,
    }),
  );

  const text = response.output?.message?.content?.find(
    (block) => block.text !== undefined,
  )?.text;

  try {
    const parsed = ModelAnalysis.safeParse(JSON.parse(text ?? ""));
    return parsed.success ? parsed.data : undefined;
  } catch {
    return undefined;
  }
}

async function toResult(
  analysis: ModelAnalysis,
  profile: Profile,
  offer: OfferInput,
): Promise<AnalyzeResult | undefined> {
  if (!analysis.isJobOffer && !offer.force) {
    return { isJobOffer: false };
  }

  const pays = await Promise.all(
    analysis.pay.map(async (pay) => ({
      pay,
      plnPerCurrencyUnit: await getPlnRate(pay.currency),
    })),
  );

  const officeRequired = describeOfficeRequirement(
    analysis.workModes,
    analysis.workMode,
    profile,
  );
  const preferenceRisks = [
    officeRequired,
    describePayBelowMinimum(pays, profile),
  ].filter((risk) => risk !== undefined);

  const draft = OfferDraft.safeParse({
    company: analysis.company || "Unknown company",
    title: analysis.title || "Unknown role",
    url: offer.url,
    rate: analysis.rate ?? undefined,
    workMode: analysis.workMode ?? undefined,
    source: offer.source,
    rawText: offer.text,
    createdAt: new Date().toISOString(),
    analysis: {
      score: Math.min(100, Math.max(0, Math.round(analysis.score))),
      recommendation: officeRequired ? "skip" : analysis.recommendation,
      ...compareRateWithMinimum(pays, profile),
      summary: analysis.summary,
      strengths: analysis.strengths,
      gaps: [...preferenceRisks, ...analysis.gaps],
      prep: analysis.prep.map((text) => ({ text, done: false })),
      mustHave: analysis.mustHave,
      niceToHave: analysis.niceToHave,
    },
  });

  return draft.success ? { isJobOffer: true, draft: draft.data } : undefined;
}

export async function analyzeOffer(
  profile: Profile,
  offer: OfferInput,
): Promise<AnalyzeResult | undefined> {
  for (let attempt = 1; attempt <= ATTEMPTS; attempt += 1) {
    try {
      const analysis = await askModel(profile, offer);
      const result =
        analysis && (await toResult(analysis, profile, offer));
      if (result) {
        return result;
      }
      console.warn(JSON.stringify({ event: "analysis-unusable", attempt }));
    } catch (error) {
      console.error(error);
      return undefined;
    }
  }
  return undefined;
}
