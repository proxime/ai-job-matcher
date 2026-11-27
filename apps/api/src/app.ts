import { OpenAPIHono } from "@hono/zod-openapi";
import type { ApiErrorBody } from "@jm/shared";
import { HTTPException } from "hono/http-exception";
import { notFound } from "./openapi.ts";
import { offers } from "./routes/offers.ts";
import { profile } from "./routes/profile.ts";

export const app = new OpenAPIHono()
  .route("/profile", profile)
  .route("/offers", offers)
  .notFound((context) => context.json(notFound, 404))
  .onError((error, context) => {
    if (error instanceof HTTPException && error.status === 400) {
      const body: ApiErrorBody = {
        code: "BAD_REQUEST",
        message: error.message,
      };
      return context.json(body, 400);
    }
    if (error instanceof HTTPException) {
      return error.getResponse();
    }
    console.error(error);
    const body: ApiErrorBody = {
      code: "INTERNAL_ERROR",
      message: "Something went wrong.",
    };
    return context.json(body, 500);
  });
