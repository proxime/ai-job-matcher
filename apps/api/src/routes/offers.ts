import { createRoute, z } from "@hono/zod-openapi";
import {
  createOffer,
  deleteOffer,
  getOffer,
  listOffers,
  updateOffer,
} from "../db/offers.ts";
import {
  badRequestResponse,
  createRouter,
  idParam,
  jsonContent,
  notFound,
  notFoundResponse,
  schemas,
} from "../openapi.ts";
import { getUserId } from "../user.ts";

const listOffersRoute = createRoute({
  method: "get",
  path: "/",
  summary: "List the user's contracts without the text of the job ads",
  responses: {
    200: jsonContent(z.array(schemas.OfferSummary), "The contracts"),
  },
});

const createOfferRoute = createRoute({
  method: "post",
  path: "/",
  summary: "Save an analyzed offer as a contract",
  request: { body: jsonContent(schemas.OfferDraft, "The analyzed offer") },
  responses: {
    201: jsonContent(schemas.Offer, "The new contract"),
    400: badRequestResponse,
  },
});

const getOfferRoute = createRoute({
  method: "get",
  path: "/{id}",
  summary: "Read one contract",
  request: { params: idParam },
  responses: {
    200: jsonContent(schemas.Offer, "The contract"),
    404: notFoundResponse,
  },
});

const updateOfferRoute = createRoute({
  method: "patch",
  path: "/{id}",
  summary: "Change the status, applied-on date, notes or objectives",
  request: {
    params: idParam,
    body: jsonContent(schemas.OfferPatch, "The fields to change"),
  },
  responses: {
    200: jsonContent(schemas.Offer, "The updated contract"),
    400: badRequestResponse,
    404: notFoundResponse,
  },
});

const deleteOfferRoute = createRoute({
  method: "delete",
  path: "/{id}",
  summary: "Delete a contract",
  request: { params: idParam },
  responses: { 204: { description: "Deleted" } },
});

export const offers = createRouter()
  .openapi(listOffersRoute, async (context) =>
    context.json(await listOffers(getUserId(context)), 200),
  )
  .openapi(createOfferRoute, async (context) => {
    const offer = await createOffer(
      getUserId(context),
      context.req.valid("json"),
    );
    return context.json(offer, 201);
  })
  .openapi(getOfferRoute, async (context) => {
    const offer = await getOffer(
      getUserId(context),
      context.req.valid("param").id,
    );
    return offer ? context.json(offer, 200) : context.json(notFound, 404);
  })
  .openapi(updateOfferRoute, async (context) => {
    const offer = await updateOffer(
      getUserId(context),
      context.req.valid("param").id,
      context.req.valid("json"),
    );
    return offer ? context.json(offer, 200) : context.json(notFound, 404);
  })
  .openapi(deleteOfferRoute, async (context) => {
    await deleteOffer(getUserId(context), context.req.valid("param").id);
    return context.body(null, 204);
  });
