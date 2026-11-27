import { zValidator } from "@hono/zod-validator";
import { Profile } from "@jm/shared";
import { Hono } from "hono";
import { getProfile, saveProfile } from "../db/profiles.ts";
import { getUserId } from "../user.ts";

export const profile = new Hono()
  .get("/", async (context) => {
    const found = await getProfile(getUserId(context));
    return found ? context.json(found) : context.notFound();
  })
  .put("/", zValidator("json", Profile), async (context) => {
    const saved = await saveProfile(
      getUserId(context),
      context.req.valid("json"),
    );
    return context.json(saved);
  });
