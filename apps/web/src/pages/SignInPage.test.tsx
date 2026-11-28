import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as authApi from "../features/auth/api.ts";
import { AppToaster } from "../ui/AppToaster.tsx";
import { ConfirmEmailPage } from "./ConfirmEmailPage.tsx";
import { SignInPage } from "./SignInPage.tsx";

vi.mock("../features/auth/api.ts");

function renderPage() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={["/sign-in"]}>
        <Routes>
          <Route path="/sign-in" element={<SignInPage />} />
          <Route path="/confirm-email" element={<ConfirmEmailPage />} />
          <Route path="/contracts" element={<h1>Contracts</h1>} />
        </Routes>
      </MemoryRouter>
      <AppToaster />
    </QueryClientProvider>,
  );
}

async function signInWith(email: string, password: string) {
  const user = userEvent.setup();
  if (email) {
    await user.type(screen.getByLabelText("Email"), email);
  }
  if (password) {
    await user.type(screen.getByLabelText("Password"), password);
  }
  await user.click(screen.getByRole("button", { name: "Sign in" }));
}

beforeEach(() => {
  vi.mocked(authApi.signIn).mockReset();
});

describe("SignInPage", () => {
  it("asks for the email and the password before signing in", async () => {
    renderPage();

    await signInWith("", "");

    expect(await screen.findByText("Enter your email.")).toBeVisible();
    expect(screen.getByText("Enter your password.")).toBeVisible();
    expect(authApi.signIn).not.toHaveBeenCalled();
  });

  it("opens the contracts after signing in", async () => {
    vi.mocked(authApi.signIn).mockResolvedValue("signed-in");
    renderPage();

    await signInWith("ada@example.com", "Correct-horse-1");

    expect(
      await screen.findByRole("heading", { name: "Contracts" }),
    ).toBeVisible();
    expect(vi.mocked(authApi.signIn).mock.calls[0][0]).toEqual({
      email: "ada@example.com",
      password: "Correct-horse-1",
    });
  });

  it("asks an unconfirmed user for the code from the email", async () => {
    vi.mocked(authApi.signIn).mockResolvedValue("email-not-confirmed");
    renderPage();

    await signInWith("ada@example.com", "Correct-horse-1");

    expect(
      await screen.findByRole("heading", { name: "Confirm your email" }),
    ).toBeVisible();
    expect(screen.getByText("ada@example.com")).toBeVisible();
  });

  it("says when the email or the password is wrong", async () => {
    const rejection = new Error("Incorrect username or password.");
    rejection.name = "NotAuthorizedException";
    vi.mocked(authApi.signIn).mockRejectedValue(rejection);
    renderPage();

    await signInWith("ada@example.com", "wrong-password");

    expect(
      await screen.findByText("Incorrect email or password."),
    ).toBeVisible();
    expect(screen.getByRole("heading", { name: "Sign in" })).toBeVisible();
  });
});
