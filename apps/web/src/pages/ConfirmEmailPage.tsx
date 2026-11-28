import { zodResolver } from "@hookform/resolvers/zod";
import { confirmEmailSchema } from "@jm/shared";
import { useId } from "react";
import { useForm } from "react-hook-form";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router";
import { AuthLayout } from "../features/auth/AuthLayout.tsx";
import {
  useConfirmEmail,
  useResendConfirmationCode,
} from "../features/auth/queries.ts";
import { Field } from "../ui/Field.tsx";
import { fieldAria } from "../ui/field-aria.ts";
import { button, input } from "../ui/styles.ts";

export function ConfirmEmailPage() {
  const [searchParams] = useSearchParams();
  const email = searchParams.get("email");
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(confirmEmailSchema),
    defaultValues: { code: "" },
  });
  const confirmEmail = useConfirmEmail();
  const resendCode = useResendConfirmationCode();
  const navigate = useNavigate();
  const codeId = useId();

  if (!email) {
    return <Navigate to="/sign-up" replace />;
  }

  const submit = handleSubmit(({ code }) =>
    confirmEmail.mutate(
      { email, code },
      {
        onSuccess: (result) =>
          navigate(result === "signed-in" ? "/profile" : "/sign-in"),
      },
    ),
  );

  return (
    <AuthLayout
      title="Confirm your email"
      footer={<Link to="/sign-in">Back to sign in</Link>}
    >
      <p className="break-words text-jc-text-body">
        We sent a 6-digit code to <strong>{email}</strong>. Enter it to finish
        creating your account.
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

        <button
          type="submit"
          disabled={confirmEmail.isPending}
          className={button.primary}
        >
          Confirm email
        </button>
        <button
          type="button"
          disabled={resendCode.isPending}
          onClick={() => resendCode.mutate(email)}
          className={button.secondary}
        >
          Send a new code
        </button>
      </form>
    </AuthLayout>
  );
}
