import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getSignedInEmail } from "../../lib/auth.ts";
import {
  confirmEmail,
  requestPasswordReset,
  resendConfirmationCode,
  setNewPassword,
  signIn,
  signOut,
  signUp,
} from "./api.ts";
import { authErrorMessage } from "./error-message.ts";

const showError = (error: unknown) => toast.error(authErrorMessage(error));

export function useSignedInEmail() {
  return useQuery({ queryKey: ["signed-in-email"], queryFn: getSignedInEmail });
}

export function useSignIn() {
  return useMutation({ mutationFn: signIn, onError: showError });
}

export function useSignUp() {
  return useMutation({ mutationFn: signUp, onError: showError });
}

export function useConfirmEmail() {
  return useMutation({
    mutationFn: confirmEmail,
    onSuccess: (result) =>
      toast.success(
        result === "signed-in"
          ? "Email confirmed. Welcome to Job Coast."
          : "Email confirmed. You can sign in now.",
      ),
    onError: showError,
  });
}

export function useResendConfirmationCode() {
  return useMutation({
    mutationFn: resendConfirmationCode,
    onSuccess: () => toast.success("We sent you a new code."),
    onError: showError,
  });
}

export function useRequestPasswordReset() {
  return useMutation({ mutationFn: requestPasswordReset, onError: showError });
}

export function useSetNewPassword() {
  return useMutation({
    mutationFn: setNewPassword,
    onSuccess: () => toast.success("Password changed. You can sign in now."),
    onError: showError,
  });
}

export function useSignOut() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => signOut(),
    onSuccess: () => queryClient.clear(),
    onError: showError,
  });
}
