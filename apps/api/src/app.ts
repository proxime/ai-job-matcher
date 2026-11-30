import { OpenAPIHono } from "@hono/zod-openapi";
import type { ApiErrorBody } from "@jm/shared";
import { HTTPException } from "hono/http-exception";
import { notFound } from "./openapi.ts";
import { analyze } from "./routes/analyze.ts";
import { analyzedPages } from "./routes/analyzed-pages.ts";
import { drafts } from "./routes/drafts.ts";
import { offers } from "./routes/offers.ts";
import { profile } from "./routes/profile.ts";
import type { Env } from "./user.ts";

export const app = new OpenAPIHono<Env>()
  .route("/profile", profile)
  .route("/offers", offers)
  .route("/analyze", analyze)
  .route("/drafts", drafts)
  .route("/analyzed-pages", analyzedPages)
  .notFound((context) => context.json(notFound, 404))
  .onError((error, context) => {
    if (error instanceof HTTPException && error.status === 401) {
      const body: ApiErrorBody = {
        code: "UNAUTHORIZED",
        message: error.message,
      };
      return context.json(body, 401);
    }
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

app.openAPIRegistry.registerComponent("securitySchemes", "bearerAuth", {
  type: "http",
  scheme: "bearer",
  bearerFormat: "JWT",
});
