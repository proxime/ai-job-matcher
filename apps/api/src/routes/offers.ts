import { zValidator } from "@hono/zod-validator";
import { OfferDraft, OfferPatch } from "@jm/shared";
import { Hono } from "hono";
import {
  createOffer,
  deleteOffer,
  getOffer,
  listOffers,
  updateOffer,
} from "../db/offers.ts";
import { getUserId } from "../user.ts";

export const offers = new Hono()
  .get("/", async (context) =>
    context.json(await listOffers(getUserId(context))),
  )
  .post("/", zValidator("json", OfferDraft), async (context) => {
    const offer = await createOffer(
      getUserId(context),
      context.req.valid("json"),
    );
    return context.json(offer, 201);
  })
  .get("/:id", async (context) => {
    const offer = await getOffer(
      getUserId(context),
      context.req.param("id"),
    );
    return offer ? context.json(offer) : context.notFound();
  })
  .patch("/:id", zValidator("json", OfferPatch), async (context) => {
    const offer = await updateOffer(
      getUserId(context),
      context.req.param("id"),
      context.req.valid("json"),
    );
    return offer ? context.json(offer) : context.notFound();
  })
  .delete("/:id", async (context) => {
    await deleteOffer(getUserId(context), context.req.param("id"));
    return context.body(null, 204);
  });
