import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { offers } from "./routes/offers.ts";
import { profile } from "./routes/profile.ts";

export const app = new Hono()
  .route("/profile", profile)
  .route("/offers", offers)
  .notFound((context) =>
    context.json({ code: "NOT_FOUND", message: "Not found." }, 404),
  )
  .onError((error, context) => {
    if (error instanceof HTTPException) {
      return error.getResponse();
    }
    console.error(error);
    return context.json(
      { code: "INTERNAL_ERROR", message: "Something went wrong." },
      500,
    );
  });
