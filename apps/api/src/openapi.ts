import { OpenAPIHono, z } from "@hono/zod-openapi";
import type { Env } from "./user.ts";
import {
  AnalyzedPage,
  AnalyzeRequest,
  AnalyzeResult,
  ApiErrorBody,
  Offer,
  OfferDraft,
  OfferPatch,
  OfferSummary,
  Profile,
} from "@jm/shared";

export const schemas = {
  AnalyzedPage: AnalyzedPage.openapi("AnalyzedPage"),
  AnalyzeRequest: AnalyzeRequest.openapi("AnalyzeRequest"),
  AnalyzeResult: AnalyzeResult.openapi("AnalyzeResult"),
  Offer: Offer.openapi("Offer"),
  OfferDraft: OfferDraft.openapi("OfferDraft"),
  OfferPatch: OfferPatch.openapi("OfferPatch"),
  OfferSummary: OfferSummary.openapi("OfferSummary"),
  Profile: Profile.openapi("Profile"),
  Error: ApiErrorBody.openapi("Error"),
};

export const idParam = z.object({ id: z.string() });

export const jsonContent = <Schema extends z.ZodType>(
  schema: Schema,
  description: string,
) => ({
  content: { "application/json": { schema } },
  description,
});

export const notFoundResponse = jsonContent(schemas.Error, "Not found");

export const badRequestResponse = jsonContent(
  schemas.Error,
  "The request doesn't match the expected shape",
);

export const createRouter = () =>
  new OpenAPIHono<Env>({
    defaultHook: (result, context) => {
      if (result.success) {
        return;
      }
      const body: ApiErrorBody = {
        code: "BAD_REQUEST",
        message: result.error.issues
          .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
          .join("; "),
      };
      return context.json(body, 400);
    },
  });

export const notFound = {
  code: "NOT_FOUND",
  message: "Not found.",
} as const satisfies ApiErrorBody;
