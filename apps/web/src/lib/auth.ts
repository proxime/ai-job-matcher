import { Amplify } from "aws-amplify";
import { fetchAuthSession, signOut } from "aws-amplify/auth";

Amplify.configure({
  Auth: {
    Cognito: {
      userPoolId: import.meta.env.VITE_USER_POOL_ID,
      userPoolClientId: import.meta.env.VITE_USER_POOL_CLIENT_ID,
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
