import { zodResolver } from "@hookform/resolvers/zod";
import { emailSchema, newPasswordSchema, passwordHint } from "@jm/shared";
import { useId, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router";
import { AuthLayout } from "../features/auth/AuthLayout.tsx";
import {
  useRequestPasswordReset,
  useSetNewPassword,
} from "../features/auth/queries.ts";
import { Field } from "../ui/Field.tsx";
import { fieldAria } from "../ui/field-aria.ts";
import { button, input } from "../ui/styles.ts";

const backToSignIn = <Link to="/sign-in">Back to sign in</Link>;

export function ForgotPasswordPage() {
  const [email, setEmail] = useState<string>();

  return email ? (
    <NewPasswordForm email={email} />
  ) : (
    <RequestCodeForm onCodeSent={setEmail} />
  );
}

interface RequestCodeFormProps {
  onCodeSent: (email: string) => void;
}

function RequestCodeForm({ onCodeSent }: RequestCodeFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: "" },
  });
  const requestPasswordReset = useRequestPasswordReset();
  const emailId = useId();

  const submit = handleSubmit(({ email }) =>
    requestPasswordReset.mutate(email, { onSuccess: () => onCodeSent(email) }),
  );

  return (
    <AuthLayout title="Reset your password" footer={backToSignIn}>
      <p className="text-jc-text-body">
        Enter your email and we will send you a code to set a new password.
      </p>

      <form noValidate onSubmit={submit} className="flex flex-col gap-4.5">
        <Field label="Email" htmlFor={emailId} error={errors.email?.message}>
          <input
            id={emailId}
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            className={input.onSurface}
            {...fieldAria(emailId, { error: !!errors.email })}
            {...register("email")}
          />
        </Field>

        <button
          type="submit"
          disabled={requestPasswordReset.isPending}
          className={button.primary}
        >
          Send the code
        </button>
      </form>
    </AuthLayout>
  );
}

function NewPasswordForm({ email }: { email: string }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { code: "", password: "" },
  });
  const setNewPassword = useSetNewPassword();
  const navigate = useNavigate();
  const codeId = useId();
  const passwordId = useId();

  const submit = handleSubmit(({ code, password }) =>
    setNewPassword.mutate(
      { email, code, password },
      { onSuccess: () => navigate("/sign-in") },
    ),
  );

  return (
    <AuthLayout title="Set a new password" footer={backToSignIn}>
      <p className="break-words text-jc-text-body">
        If an account exists for <strong>{email}</strong>, a 6-digit code is on
        its way.
      </p>

      <form noValidate onSubmit={submit} className="flex flex-col gap-4.5">
        <Field label="Code" htmlFor={codeId} error={errors.code?.message}>
          <input
            id={codeId}
            inputMode="numeric"
            autoComplete="one-time-code"
            className={input.onSurface}
            {...fieldAria(codeId, { error: !!errors.code })}
            {...register("code")}
          />
        </Field>

        <Field
          label="New password"
          htmlFor={passwordId}
          hint={passwordHint}
          error={errors.password?.message}
        >
          <input
            id={passwordId}
            type="password"
            autoComplete="new-password"
            className={input.onSurface}
            {...fieldAria(passwordId, {
              hint: true,
              error: !!errors.password,
            })}
            {...register("password")}
          />
        </Field>

        <button
          type="submit"
          disabled={setNewPassword.isPending}
          className={button.primary}
        >
          Change password
        </button>
      </form>
    </AuthLayout>
  );
}
