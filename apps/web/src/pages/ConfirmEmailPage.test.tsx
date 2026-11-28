import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as authApi from "../features/auth/api.ts";
import { AppToaster } from "../ui/AppToaster.tsx";
import { ConfirmEmailPage } from "./ConfirmEmailPage.tsx";

vi.mock("../features/auth/api.ts");

function renderPage() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={["/confirm-email?email=ada%40example.com"]}>
        <Routes>
          <Route path="/confirm-email" element={<ConfirmEmailPage />} />
          <Route path="/profile" element={<h1>Your profile</h1>} />
          <Route path="/sign-in" element={<h1>Sign in</h1>} />
        </Routes>
      </MemoryRouter>
      <AppToaster />
    </QueryClientProvider>,
  );
}

async function confirmWith(code: string) {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Code"), code);
  await user.click(screen.getByRole("button", { name: "Confirm email" }));
}

beforeEach(() => {
  vi.mocked(authApi.confirmEmail).mockReset();
});

describe("ConfirmEmailPage", () => {
  it("opens the profile when the new user is signed in automatically", async () => {
    vi.mocked(authApi.confirmEmail).mockResolvedValue("signed-in");
    renderPage();

    await confirmWith("123456");

    expect(
      await screen.findByRole("heading", { name: "Your profile" }),
    ).toBeVisible();
    expect(vi.mocked(authApi.confirmEmail).mock.calls[0][0]).toEqual({
      email: "ada@example.com",
      code: "123456",
    });
  });

  it("sends the user to sign in when automatic sign-in is not possible", async () => {
    vi.mocked(authApi.confirmEmail).mockResolvedValue("confirmed");
    renderPage();

    await confirmWith("123456");

    expect(await screen.findByRole("heading", { name: "Sign in" })).toBeVisible();
    expect(
      await screen.findByText("Email confirmed. You can sign in now."),
    ).toBeVisible();
  });

  it("rejects a code that is not six digits", async () => {
    renderPage();

    await confirmWith("12ab");

    expect(
      await screen.findByText("Enter the 6-digit code from the email."),
    ).toBeVisible();
    expect(authApi.confirmEmail).not.toHaveBeenCalled();
  });
});
