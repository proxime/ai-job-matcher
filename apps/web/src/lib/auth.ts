import { Amplify } from "aws-amplify";
import { fetchAuthSession, signOut } from "aws-amplify/auth";
import { config } from "./config.ts";

Amplify.configure({
  Auth: {
    Cognito: {
      userPoolId: config.userPoolId,
      userPoolClientId: config.userPoolClientId,
    },
  },
});

async function getTokens() {
  try {
    const session = await fetchAuthSession();
    return session.tokens;
  } catch {
    return undefined;
  }
}

export async function getAccessToken() {
  const tokens = await getTokens();
  return tokens?.accessToken.toString();
}

export async function getAccessTokenWithExpiry() {
  const tokens = await getTokens();
  const expiresAtSeconds = tokens?.accessToken.payload.exp;

  return tokens && expiresAtSeconds
    ? {
        accessToken: tokens.accessToken.toString(),
        expiresAt: expiresAtSeconds * 1000,
      }
    : undefined;
}

export async function isSignedIn() {
  return (await getTokens()) !== undefined;
}

export async function getSignedInEmail() {
  const tokens = await getTokens();
  const email = tokens?.idToken?.payload.email;
  return typeof email === "string" ? email : null;
}

export async function endExpiredSession() {
  await signOut();
  window.location.assign("/sign-in");
}
