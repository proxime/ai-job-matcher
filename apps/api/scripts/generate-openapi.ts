import { writeFileSync } from "node:fs";
import { app } from "../src/app.ts";

const document = app.getOpenAPI31Document({
  openapi: "3.1.0",
  info: {
    title: "Job Coast API",
    version: "1.0.0",
    description: "Profile and contract tracker for the Job Coast web app.",
  },
  security: [{ bearerAuth: [] }],
});

writeFileSync(
  new URL("../openapi.json", import.meta.url),
  `${JSON.stringify(document, null, 2)}\n`,
);
