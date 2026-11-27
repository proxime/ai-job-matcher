import { createRoute } from "@hono/zod-openapi";
import { getProfile, saveProfile } from "../db/profiles.ts";
import {
  badRequestResponse,
  createRouter,
  jsonContent,
  notFound,
  notFoundResponse,
  schemas,
} from "../openapi.ts";
import { getUserId } from "../user.ts";

const getProfileRoute = createRoute({
  method: "get",
  path: "/",
  summary: "Read the user's profile",
  responses: {
    200: jsonContent(schemas.Profile, "The profile"),
    404: notFoundResponse,
  },
});

const saveProfileRoute = createRoute({
  method: "put",
  path: "/",
  summary: "Save the user's profile",
  request: { body: jsonContent(schemas.Profile, "The profile to save") },
  responses: {
    200: jsonContent(schemas.Profile, "The saved profile"),
    400: badRequestResponse,
  },
});

export const profile = createRouter()
  .openapi(getProfileRoute, async (context) => {
    const found = await getProfile(getUserId(context));
    return found ? context.json(found, 200) : context.json(notFound, 404);
  })
  .openapi(saveProfileRoute, async (context) => {
    const saved = await saveProfile(
      getUserId(context),
      context.req.valid("json"),
    );
    return context.json(saved, 200);
  });
