import type { Context } from "hono";

const DEMO_USER_ID = "demo";

export function getUserId(_context: Context) {
  return DEMO_USER_ID;
}
