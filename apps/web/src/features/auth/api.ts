import type { Credentials } from "@jm/shared";
import {
  autoSignIn,
  confirmResetPassword,
  confirmSignUp,
  resendSignUpCode,
  resetPassword,
  signIn as startSignIn,
  signOut,
  signUp as startSignUp,
} from "aws-amplify/auth";

export type SignInResult = "signed-in" | "email-not-confirmed";

export async function signIn({
  email,
  password,
}: Credentials): Promise<SignInResult> {
  const { nextStep } = await startSignIn({ username: email, password });

  if (nextStep.signInStep === "DONE") {
    return "signed-in";
  }
  if (nextStep.signInStep === "CONFIRM_SIGN_UP") {
    await resendSignUpCode({ username: email });
    return "email-not-confirmed";
  }
  throw new Error(`Unsupported sign-in step: ${nextStep.signInStep}`);
}

export async function signUp({ email, password }: Credentials) {
  await startSignUp({
    username: email,
    password,
    options: { userAttributes: { email }, autoSignIn: true },
  });
}

export type ConfirmEmailResult = "signed-in" | "confirmed";

export async function confirmEmail(input: {
  email: string;
  code: string;
}): Promise<ConfirmEmailResult> {
  const { nextStep } = await confirmSignUp({
    username: input.email,
    confirmationCode: input.code,
  });

  if (nextStep.signUpStep !== "COMPLETE_AUTO_SIGN_IN") {
    return "confirmed";
  }
  try {
    const signInOutput = await autoSignIn();
    return signInOutput.nextStep.signInStep === "DONE"
      ? "signed-in"
      : "confirmed";
  } catch {
    return "confirmed";
  }
}

export async function resendConfirmationCode(email: string) {
  await resendSignUpCode({ username: email });
}

export async function requestPasswordReset(email: string) {
  await resetPassword({ username: email });
}

export async function setNewPassword(input: {
  email: string;
  code: string;
  password: string;
}) {
  await confirmResetPassword({
    username: input.email,
    confirmationCode: input.code,
    newPassword: input.password,
  });
}

export { signOut };
