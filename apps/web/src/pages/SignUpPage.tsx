import { zodResolver } from "@hookform/resolvers/zod";
import { passwordHint, signUpSchema } from "@jm/shared";
import { useId } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router";
import { AuthLayout } from "../features/auth/AuthLayout.tsx";
import { confirmEmailPath } from "../features/auth/paths.ts";
import { useSignUp } from "../features/auth/queries.ts";
import { Field } from "../ui/Field.tsx";
import { fieldAria } from "../ui/field-aria.ts";
import { button, input } from "../ui/styles.ts";

export function SignUpPage() {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(signUpSchema),
    defaultValues: { email: "", password: "" },
  });
  const signUp = useSignUp();
  const navigate = useNavigate();
  const emailId = useId();
  const passwordId = useId();

  const submit = handleSubmit((credentials) =>
    signUp.mutate(credentials, {
      onSuccess: () => navigate(confirmEmailPath(credentials.email)),
    }),
  );

  return (
    <AuthLayout
      title="Create an account"
      footer={
        <>
          Already have an account? <Link to="/sign-in">Sign in</Link>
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
          disabled={signUp.isPending}
          className={button.primary}
        >
          Create account
        </button>
      </form>
    </AuthLayout>
  );
}
