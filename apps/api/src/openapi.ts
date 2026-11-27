import { z } from "@hono/zod-openapi";
import {
  ApiErrorBody,
  Offer,
  OfferDraft,
  OfferPatch,
  Profile,
} from "@jm/shared";

export const schemas = {
  Offer: Offer.openapi("Offer"),
  OfferDraft: OfferDraft.openapi("OfferDraft"),
  OfferPatch: OfferPatch.openapi("OfferPatch"),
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

export const notFound = {
  code: "NOT_FOUND",
  message: "Not found.",
} as const satisfies ApiErrorBody;
