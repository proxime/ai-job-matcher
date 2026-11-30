import { execFileSync } from "node:child_process";
import * as fs from "node:fs";
import * as path from "node:path";
import * as cdk from "aws-cdk-lib/core";
import { InfraStack } from "../lib/infra-stack";

const apiDirectory = path.join(__dirname, "../../apps/api");
const bundleCopy = path.join(apiDirectory, ".bundle-under-test.mjs");
const startBundle = path.join(__dirname, "start-bundle.mjs");

afterAll(() => {
  fs.rmSync(bundleCopy, { force: true });
});

test("the bundled API function starts and answers a request", () => {
  const app = new cdk.App();
  new InfraStack(app, "BundleTestStack", {
    env: { region: "eu-north-1" },
    stage: "prod",
  });
  const outputDirectory = app.synth().directory;

  const bundle = fs
    .readdirSync(outputDirectory)
    .map((name) => path.join(outputDirectory, name, "index.mjs"))
    .find((file) => fs.existsSync(file));
  expect(bundle).toBeDefined();
  fs.copyFileSync(bundle!, bundleCopy);

  const output = execFileSync(process.execPath, [startBundle, bundleCopy], {
    encoding: "utf8",
  });

  expect(JSON.parse(output)).toMatchObject({
    statusCode: 401,
    body: expect.stringContaining("UNAUTHORIZED"),
  });
});
