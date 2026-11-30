const DEFAULT_PATH = "/contracts";

export function confirmEmailPath(email: string) {
  return `/confirm-email?${new URLSearchParams({ email })}`;
}

export function signInPath(nextPath: string) {
  return nextPath === "/" || nextPath === DEFAULT_PATH
    ? "/sign-in"
    : `/sign-in?${new URLSearchParams({ next: nextPath })}`;
}

export function pathAfterSignIn(searchParams: URLSearchParams) {
  const nextPath = searchParams.get("next");
  const staysInApp = nextPath?.startsWith("/") && !nextPath.startsWith("//");

  return nextPath && staysInApp ? nextPath : DEFAULT_PATH;
}
