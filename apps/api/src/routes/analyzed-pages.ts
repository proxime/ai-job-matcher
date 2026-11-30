import { createRoute, z } from "@hono/zod-openapi";
import { offerLink, type AnalyzedPage } from "@jm/shared";
import { draftIdFor, getDraft } from "../db/drafts.ts";
import { listOffers } from "../db/offers.ts";
import {
  badRequestResponse,
  createRouter,
  jsonContent,
  notFound,
  notFoundResponse,
  schemas,
} from "../openapi.ts";
import { getUserId } from "../user.ts";

const findAnalyzedPageRoute = createRoute({
  method: "get",
  path: "/",
  summary: "Tell whether the user has already analyzed the offer on a page",
  request: { query: z.object({ url: offerLink }) },
  responses: {
    200: jsonContent(schemas.AnalyzedPage, "When and how it was analyzed"),
    400: badRequestResponse,
    404: notFoundResponse,
  },
});

export const analyzedPages = createRouter().openapi(
  findAnalyzedPageRoute,
  async (context) => {
    const userId = getUserId(context);
    const draftId = draftIdFor(context.req.valid("query").url);

    const [draft, offers] = await Promise.all([
      getDraft(userId, draftId),
      listOffers(userId),
    ]);
    const contract = offers.find(
      (offer) => offer.url !== undefined && draftIdFor(offer.url) === draftId,
    );

    if (!draft && !contract) {
      return context.json(notFound, 404);
    }

    const page: AnalyzedPage = {
      analyzedAt: (contract ?? draft)!.createdAt,
      draftId: draft ? draftId : undefined,
      contract: contract && {
        id: contract.id,
        number: contract.number,
        status: contract.status,
      },
    };
    return context.json(page, 200);
  },
);
