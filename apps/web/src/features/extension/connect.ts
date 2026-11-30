import {
  EXTENSION_ID,
  ExtensionSessionReply,
  type ExtensionSession,
} from "@jm/shared";
import { getAccessTokenWithExpiry } from "../../lib/auth.ts";

export async function connectExtension(): Promise<boolean> {
  const session = await getAccessTokenWithExpiry();
  if (!session || typeof chrome === "undefined" || !chrome.runtime) {
    return false;
  }

  const message: ExtensionSession = { type: "job-coast-session", ...session };
  try {
    const reply = await chrome.runtime.sendMessage(EXTENSION_ID, message);
    return ExtensionSessionReply.safeParse(reply).success;
  } catch {
    return false;
  }
}
