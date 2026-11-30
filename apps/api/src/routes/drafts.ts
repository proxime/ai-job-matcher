import { createRoute } from "@hono/zod-openapi";
import { getDraft } from "../db/drafts.ts";
import {
  createRouter,
  idParam,
  jsonContent,
  notFound,
  notFoundResponse,
  schemas,
} from "../openapi.ts";
import { getUserId } from "../user.ts";

const getDraftRoute = createRoute({
  method: "get",
  path: "/{id}",
  summary: "Read an analyzed offer that is waiting to be accepted",
  request: { params: idParam },
  responses: {
    200: jsonContent(schemas.OfferDraft, "The analyzed offer"),
    404: notFoundResponse,
  },
});

export const drafts = createRouter().openapi(getDraftRoute, async (context) => {
  const draft = await getDraft(
    getUserId(context),
    context.req.valid("param").id,
  );
  return draft ? context.json(draft, 200) : context.json(notFound, 404);
});
