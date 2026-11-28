import { z } from "zod";

const email = z
  .string()
  .min(1, "Enter your email.")
  .pipe(z.email("Enter a valid email address."));

const newPassword = z
  .string()
  .min(10, "Use at least 10 characters.")
  .regex(/[a-z]/, "Add a lower-case letter.")
  .regex(/[A-Z]/, "Add an upper-case letter.")
  .regex(/[0-9]/, "Add a digit.");

const code = z
  .string()
  .trim()
  .regex(/^[0-9]{6}$/, "Enter the 6-digit code from the email.");

export const passwordHint =
  "At least 10 characters, with upper-case and lower-case letters and a digit.";

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password."),
});

export const signUpSchema = z.object({ email, password: newPassword });

export const emailSchema = z.object({ email });

export const confirmEmailSchema = z.object({ code });

export const newPasswordSchema = z.object({ code, password: newPassword });

export type Credentials = z.infer<typeof signInSchema>;
