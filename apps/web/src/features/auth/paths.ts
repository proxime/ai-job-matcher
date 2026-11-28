export function confirmEmailPath(email: string) {
  return `/confirm-email?${new URLSearchParams({ email })}`;
}
