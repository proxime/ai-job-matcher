const tooManyAttempts = "Too many attempts. Wait a while and try again.";

const messages: Record<string, string> = {
  NotAuthorizedException: "Incorrect email or password.",
  UserNotFoundException: "Incorrect email or password.",
  UsernameExistsException: "An account with this email already exists.",
  CodeMismatchException: "That code isn't right. Check the email and try again.",
  ExpiredCodeException: "That code has expired. Ask for a new one.",
  InvalidPasswordException: "That password doesn't meet the requirements.",
  LimitExceededException: tooManyAttempts,
  TooManyRequestsException: tooManyAttempts,
  TooManyFailedAttemptsException: tooManyAttempts,
  NetworkError: "We couldn't reach the server. Check your connection.",
};

export function authErrorMessage(error: unknown) {
  const name = error instanceof Error ? error.name : "";
  return messages[name] ?? "Something went wrong. Try again in a moment.";
}
