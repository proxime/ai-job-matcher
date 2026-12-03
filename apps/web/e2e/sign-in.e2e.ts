import { expect, rejectSignIn, signIn, test } from "./app.ts";

test("a signed-out visitor is asked to sign in first", async ({ page }) => {
  await page.goto("/contracts");

  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await expect(page).toHaveURL(/\/sign-in/);
});

test("a wrong password is reported without leaving the form", async ({
  page,
}) => {
  await rejectSignIn(page);
  await page.goto("/sign-in");

  await page.getByLabel("Email").fill("ada@example.com");
  await page.getByLabel("Password", { exact: true }).fill("wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page.getByText("Incorrect email or password.")).toBeVisible();
  await expect(page).toHaveURL(/\/sign-in/);
});

test("a new user is asked for a profile before anything else", async ({
  page,
  api,
}) => {
  api.on("GET /profile", {
    status: 404,
    json: { code: "NOT_FOUND", message: "No profile yet." },
  });
  await signIn(page);
  await page.goto("/contracts");

  await expect(
    page.getByRole("heading", { name: "Your profile" }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/profile$/);
  await expect(
    page.getByText("Fill in your profile first.", { exact: false }),
  ).toBeVisible();
});
