import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";

interface AuthorizedEvent {
  requestContext?: {
    authorizer?: { jwt?: { claims?: Record<string, unknown> } };
  };
}

export interface Env {
  Bindings: { event?: AuthorizedEvent };
}

export function getUserId(context: Context<Env>): string {
  const bindings: Env["Bindings"] | undefined = context.env;
  const userId =
    bindings?.event?.requestContext?.authorizer?.jwt?.claims?.sub;

  if (typeof userId !== "string" || userId === "") {
    throw new HTTPException(401, { message: "Sign in to continue." });
  }
  return userId;
}
