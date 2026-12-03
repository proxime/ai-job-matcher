import { readFileSync } from "node:fs";
import { test as base, expect, type Page } from "@playwright/test";

const apiUrl = "https://e2e.execute-api.eu-north-1.amazonaws.com";
const cognitoUrl = "https://cognito-idp.eu-north-1.amazonaws.com";
const userPoolClientId = "e2e-client";
const userId = "11111111-2222-3333-4444-555555555555";
const allowAnyOrigin = { "access-control-allow-origin": "*" };

export const signedInEmail = "ada@example.com";

interface Reply {
  status?: number;
  json?: unknown;
}

export interface ApiCall {
  method: string;
  path: string;
  body: unknown;
  authorization: string | null;
}

interface MockApi {
  calls: ApiCall[];
  on(route: string, reply: Reply): void;
}

interface CloudFormationTemplate {
  Resources: Record<
    string,
    {
      Type: string;
      Properties: {
        ResponseHeadersPolicyConfig: {
          SecurityHeadersConfig: {
            ContentSecurityPolicy: { ContentSecurityPolicy: string };
          };
        };
      };
    }
  >;
}

function deployedContentSecurityPolicy() {
  const template: CloudFormationTemplate = JSON.parse(
    readFileSync(
      new URL(
        "../../../infra/cdk.out/JobMatcherStack.template.json",
        import.meta.url,
      ),
      "utf8",
    ),
  );
  const headersPolicy = Object.values(template.Resources).find(
    (resource) => resource.Type === "AWS::CloudFront::ResponseHeadersPolicy",
  );
  if (!headersPolicy) {
    throw new Error("The synthesized stack has no response headers policy.");
  }
  return headersPolicy.Properties.ResponseHeadersPolicyConfig
    .SecurityHeadersConfig.ContentSecurityPolicy.ContentSecurityPolicy;
}

const contentSecurityPolicy = deployedContentSecurityPolicy();

function encodeTokenPart(value: object) {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

function buildToken(claims: object) {
  const expiresAt = Math.floor(Date.now() / 1000) + 3600;
  const header = encodeTokenPart({ alg: "RS256", kid: "e2e" });
  const payload = encodeTokenPart({
    sub: userId,
    exp: expiresAt,
    iat: expiresAt - 3600,
    ...claims,
  });
  return `${header}.${payload}.signature`;
}

export async function signIn(page: Page) {
  const prefix = `CognitoIdentityServiceProvider.${userPoolClientId}`;
  const session = {
    [`${prefix}.LastAuthUser`]: userId,
    [`${prefix}.${userId}.accessToken`]: buildToken({
      token_use: "access",
      client_id: userPoolClientId,
      username: userId,
    }),
    [`${prefix}.${userId}.idToken`]: buildToken({
      token_use: "id",
      aud: userPoolClientId,
      email: signedInEmail,
    }),
    [`${prefix}.${userId}.refreshToken`]: "e2e-refresh-token",
    [`${prefix}.${userId}.clockDrift`]: "0",
  };

  await page.addInitScript((entries) => {
    for (const [key, value] of Object.entries(entries)) {
      localStorage.setItem(key, value);
    }
  }, session);
}

export async function rejectSignIn(page: Page) {
  await page.route(`${cognitoUrl}/**`, (route) =>
    route.fulfill({
      status: 400,
      headers: {
        ...allowAnyOrigin,
        "content-type": "application/x-amz-json-1.1",
        "x-amzn-errortype": "NotAuthorizedException:",
      },
      body: JSON.stringify({
        __type: "NotAuthorizedException",
        message: "Incorrect username or password.",
      }),
    }),
  );
}

export const test = base.extend<{ api: MockApi }>({
  page: async ({ page }, runTest) => {
    const violations: string[] = [];
    page.on("console", (message) => {
      if (message.text().includes("Content Security Policy")) {
        violations.push(message.text());
      }
    });

    await page.route("**/*", async (route) => {
      if (!route.request().isNavigationRequest()) {
        await route.fallback();
        return;
      }
      const response = await route.fetch();
      await route.fulfill({
        response,
        headers: {
          ...response.headers(),
          "content-security-policy": contentSecurityPolicy,
        },
      });
    });
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) =>
      route.fulfill({ contentType: "text/css", body: "" }),
    );
    await page.route("**/config.json", (route) =>
      route.fulfill({
        json: { apiUrl, userPoolId: "eu-north-1_e2ePool", userPoolClientId },
      }),
    );

    await runTest(page);

    expect(violations).toEqual([]);
  },

  api: async ({ page }, runTest) => {
    const replies = new Map<string, Reply>();
    const calls: ApiCall[] = [];
    const unexpectedCalls: string[] = [];

    await page.route(`${apiUrl}/**`, async (route) => {
      const request = route.request();
      const path = new URL(request.url()).pathname;
      const key = `${request.method()} ${path}`;
      const reply = replies.get(key);

      calls.push({
        method: request.method(),
        path,
        body: request.postDataJSON(),
        authorization: await request.headerValue("authorization"),
      });
      if (!reply) {
        unexpectedCalls.push(key);
      }
      await route.fulfill({
        status: reply?.status ?? (reply ? 200 : 500),
        headers: allowAnyOrigin,
        json: reply?.json ?? { code: "UNKNOWN", message: "Not mocked." },
      });
    });

    await runTest({
      calls,
      on: (route, reply) => replies.set(route, reply),
    });

    expect(unexpectedCalls).toEqual([]);
  },
});

export { expect };
