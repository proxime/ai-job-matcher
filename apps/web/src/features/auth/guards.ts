import { redirect } from "react-router";
import { isSignedIn } from "../../lib/auth.ts";

export async function requireUser() {
  return (await isSignedIn()) ? null : redirect("/sign-in");
}

export async function redirectSignedInUser() {
  return (await isSignedIn()) ? redirect("/contracts") : null;
}
