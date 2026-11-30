import { createRoute } from "@hono/zod-openapi";
import type { AnalyzeRequest, ApiErrorBody } from "@jm/shared";
import { analyzeOffer, type OfferInput } from "../analysis/analyze-offer.ts";
import { extractOfferText } from "../analysis/extract-offer.ts";
import {
  fetchPage,
  isKnownToBlock,
  type PageProblem,
} from "../analysis/fetch-page.ts";
import { saveDraft } from "../db/drafts.ts";
import { getProfile } from "../db/profiles.ts";
import { claimAnalysis } from "../db/usage.ts";
import {
  badRequestResponse,
  createRouter,
  jsonContent,
  schemas,
} from "../openapi.ts";
import { getUserId } from "../user.ts";

const analyzeRoute = createRoute({
  method: "post",
  path: "/",
  summary:
    "Compare a job offer, pasted, behind a link or read by the extension, with the profile",
  request: {
    body: jsonContent(schemas.AnalyzeRequest, "The offer to analyze"),
  },
  responses: {
    200: jsonContent(
      schemas.AnalyzeResult,
      "A draft offer with the analysis, or a note that the text is not a job offer",
    ),
    400: badRequestResponse,
    409: jsonContent(schemas.Error, "The user has no profile yet"),
    422: jsonContent(schemas.Error, "The page behind the link can't be read"),
    429: jsonContent(
      schemas.Error,
      "Too many analyses this minute, or the daily limit is used up",
    ),
    502: jsonContent(schemas.Error, "The model returned no usable analysis"),
  },
});

const profileRequired = {
  code: "PROFILE_REQUIRED",
  message: "Save your profile before analyzing offers.",
} as const satisfies ApiErrorBody;

const limitReached = {
  code: "LIMIT_REACHED",
  message: "The daily analysis limit is used up. Try again tomorrow.",
} as const satisfies ApiErrorBody;

const rateLimited = {
  code: "RATE_LIMITED",
  message: "Too many analyses in one minute. Wait a moment and try again.",
} as const satisfies ApiErrorBody;

const analysisFailed = {
  code: "ANALYSIS_FAILED",
  message: "The analysis didn't finish. Try again in a moment.",
} as const satisfies ApiErrorBody;

const pageProblems = {
  FETCH_BLOCKED: {
    code: "FETCH_BLOCKED",
    message: "The site doesn't let us read this page.",
  },
  NO_CONTENT: {
    code: "NO_CONTENT",
    message: "We found no offer text on this page.",
  },
} as const satisfies Record<PageProblem, ApiErrorBody>;

async function readOffer(
  request: AnalyzeRequest,
): Promise<OfferInput | PageProblem> {
  if (request.source !== "url") {
    return request;
  }

  const page = await fetchPage(request.url);
  if ("problem" in page) {
    return page.problem;
  }

  const text = extractOfferText(page.html);
  return text ? { ...request, text } : "NO_CONTENT";
}

export const analyze = createRouter().openapi(analyzeRoute, async (context) => {
  const userId = getUserId(context);
  const request = context.req.valid("json");

  const profile = await getProfile(userId);
  if (!profile) {
    return context.json(profileRequired, 409);
  }
  if (request.source === "url" && isKnownToBlock(request.url)) {
    return context.json(pageProblems.FETCH_BLOCKED, 422);
  }
  const claim = await claimAnalysis(userId);
  if (claim === "minute-limit") {
    return context.json(rateLimited, 429);
  }
  if (claim === "daily-limit") {
    return context.json(limitReached, 429);
  }

  const offer = await readOffer(request);
  if (typeof offer === "string") {
    return context.json(pageProblems[offer], 422);
  }

  const result = await analyzeOffer(profile, offer);
  if (!result) {
    return context.json(analysisFailed, 502);
  }
  if (request.source === "extension" && result.isJobOffer) {
    const draftId = await saveDraft(userId, request.url, result.draft);
    return context.json({ ...result, draftId }, 200);
  }
  return context.json(result, 200);
});
