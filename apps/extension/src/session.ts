import { ExtensionSession } from "@jm/shared";
import { browser } from "wxt/browser";
import { appUrl } from "./config.ts";

const SESSION_KEY = "session";
const EXPIRY_MARGIN_MS = 60_000;

export interface Session {
  accessToken: string;
  expiresAt: number;
}

export async function acceptSession(
  message: unknown,
  senderOrigin: string | undefined,
): Promise<boolean> {
  const parsed = ExtensionSession.safeParse(message);
  if (!parsed.success || senderOrigin !== new URL(appUrl).origin) {
    return false;
  }

  const session: Session = {
    accessToken: parsed.data.accessToken,
    expiresAt: parsed.data.expiresAt,
  };
  await browser.storage.session.set({ [SESSION_KEY]: session });
  return true;
}

export async function readSession(
  now = Date.now(),
): Promise<Session | undefined> {
  const stored = await browser.storage.session.get(SESSION_KEY);
  const session = stored[SESSION_KEY] as Session | undefined;

  return session && session.expiresAt - EXPIRY_MARGIN_MS > now
    ? session
    : undefined;
}

export async function clearSession() {
  await browser.storage.session.remove(SESSION_KEY);
}

export function onSessionChange(listener: () => void) {
  browser.storage.session.onChanged.addListener(listener);
  return () => browser.storage.session.onChanged.removeListener(listener);
}
