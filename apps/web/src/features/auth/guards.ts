import { redirect, type LoaderFunctionArgs } from "react-router";
import { isSignedIn } from "../../lib/auth.ts";
import { pathAfterSignIn, signInPath } from "./paths.ts";

export async function requireUser({ request }: LoaderFunctionArgs) {
  if (await isSignedIn()) {
    return null;
  }
  const { pathname, search } = new URL(request.url);
  return redirect(signInPath(pathname + search));
}

export async function redirectSignedInUser({ request }: LoaderFunctionArgs) {
  if (!(await isSignedIn())) {
    return null;
  }
  return redirect(pathAfterSignIn(new URL(request.url).searchParams));
}
