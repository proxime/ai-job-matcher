import { buildOffer, sampleProfile } from "../src/test-fixtures.ts";
import { expect, signIn, test } from "./app.ts";

const { analysis } = buildOffer();
const bestMatch = buildOffer({ id: "best" });
const weakerMatch = buildOffer({
  id: "weaker",
  company: "Pierside Retail",
  title: "Fullstack Developer",
  analysis: { ...analysis, score: 55 },
});
const offerText = "Senior Front-end Engineer at Harborline Systems, remote.";

test.beforeEach(async ({ page, api }) => {
  api.on("GET /profile", { json: sampleProfile });
  await signIn(page);
});

test("contracts are listed and a new status is saved with the user's token", async ({
  page,
  api,
}) => {
  api.on("GET /offers", { json: [weakerMatch, bestMatch] });
  api.on("PATCH /offers/best", {
    json: { ...bestMatch, status: "sent" },
  });
  await page.goto("/");

  await expect(page.getByRole("button", { name: "Active · 2" })).toBeVisible();
  const listedContracts = page
    .getByRole("region", { name: "Contract list" })
    .getByRole("listitem");
  await expect(listedContracts.first()).toContainText("Harborline Systems");

  await page.getByLabel("Status", { exact: true }).selectOption("sent");

  await expect
    .poll(() => api.calls.find((call) => call.method === "PATCH"))
    .toMatchObject({
      path: "/offers/best",
      body: { status: "sent" },
      authorization: expect.stringMatching(/^Bearer .+/),
    });
});

test("a pasted offer is analyzed and saved as a contract", async ({
  page,
  api,
}) => {
  const { id: _id, number: _number, status: _status, ...draft } = bestMatch;
  const savedContract = { ...bestMatch, id: "saved", rawText: offerText };
  api.on("POST /analyze", {
    json: { isJobOffer: true, draft: { ...draft, rawText: offerText } },
  });
  api.on("POST /offers", { json: savedContract });
  api.on("GET /offers/saved", { json: savedContract });
  api.on("GET /offers", { json: [savedContract] });
  await page.goto("/analyze");

  await page.getByRole("tab", { name: "Paste text" }).click();
  await page.getByRole("textbox").fill(offerText);
  await page.getByRole("button", { name: /^Analyze/ }).click();
  await page.getByRole("button", { name: "Accept contract" }).click();

  await expect(page).toHaveURL(/\/contracts\/saved$/);
  await expect(
    page.getByRole("heading", { name: "Senior Front-end Engineer" }),
  ).toBeVisible();
  expect(api.calls.find((call) => call.path === "/offers")).toMatchObject({
    method: "POST",
    body: { company: "Harborline Systems", source: "paste" },
  });
});
