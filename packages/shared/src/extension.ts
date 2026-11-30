import { z } from "zod";

export const EXTENSION_ID = "dolbgednhonaemnjpbclpmbpoiikbkjb";

export const ExtensionSession = z.object({
  type: z.literal("job-coast-session"),
  accessToken: z.string().min(1),
  expiresAt: z.number(),
});
export type ExtensionSession = z.infer<typeof ExtensionSession>;

export const ExtensionSessionReply = z.object({ connected: z.literal(true) });
