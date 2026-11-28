import { zodResolver } from "@hookform/resolvers/zod";
import { signInSchema } from "@jm/shared";
import { useId } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router";
import { AuthLayout } from "../features/auth/AuthLayout.tsx";
import { confirmEmailPath } from "../features/auth/paths.ts";
import { useSignIn } from "../features/auth/queries.ts";
import { Field } from "../ui/Field.tsx";
import { fieldAria } from "../ui/field-aria.ts";
import { button, input } from "../ui/styles.ts";

export function SignInPage() {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  });
  const signIn = useSignIn();
  const navigate = useNavigate();
  const emailId = useId();
  const passwordId = useId();

  const submit = handleSubmit((credentials) =>
    signIn.mutate(credentials, {
      onSuccess: (result) =>
        navigate(
          result === "signed-in"
            ? "/contracts"
            : confirmEmailPath(credentials.email),
        ),
    }),
  );

  return (
    <AuthLayout
      title="Sign in"
      footer={
        <>
          No account yet? <Link to="/sign-up">Create one</Link>
        </>
      }
    >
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

        <Field
          label="Password"
          htmlFor={passwordId}
          action={
            <Link to="/forgot-password" className="text-[15px]">
              Forgot?
            </Link>
          }
          error={errors.password?.message}
        >
          <input
            id={passwordId}
            type="password"
            autoComplete="current-password"
            className={input.onSurface}
            {...fieldAria(passwordId, { error: !!errors.password })}
            {...register("password")}
          />
        </Field>

        <button
          type="submit"
          disabled={signIn.isPending}
          className={button.primary}
        >
          Sign in
        </button>
      </form>
    </AuthLayout>
  );
}
