import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
} from "@aws-sdk/lib-dynamodb";
import { mockClient } from "aws-sdk-client-mock";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../app.ts";
import { jsonRequest, sampleProfile, signedInAs } from "../test-fixtures.ts";

const db = mockClient(DynamoDBDocumentClient);

const request = (path: string, init?: RequestInit) =>
  app.request(path, init, signedInAs("demo"));

beforeEach(() => {
  db.reset();
});

describe("GET /profile", () => {
  it("returns the profile without storage fields", async () => {
    db.on(GetCommand).resolves({
      Item: { userId: "demo", lastOfferNumber: 3, ...sampleProfile },
    });

    const response = await request("/profile");

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(sampleProfile);
  });

  it("answers 404 when only the offer counter exists", async () => {
    db.on(GetCommand).resolves({
      Item: { userId: "demo", lastOfferNumber: 3 },
    });

    const response = await request("/profile");

    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("PUT /profile", () => {
  it("saves the profile and keeps the offer counter", async () => {
    db.on(GetCommand).resolves({
      Item: { userId: "demo", lastOfferNumber: 3, headline: "Old headline" },
    });
    db.on(PutCommand).resolves({});

    const response = await request(
      "/profile",
      jsonRequest("PUT", sampleProfile),
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(sampleProfile);
    expect(db.commandCalls(PutCommand)[0].args[0].input.Item).toEqual({
      userId: "demo",
      lastOfferNumber: 3,
      ...sampleProfile,
    });
  });

  it("drops a minimum the user removed with its contract type", async () => {
    db.on(GetCommand).resolves({
      Item: { userId: "demo", ...sampleProfile, minSalaryPlnPerMonth: 16000 },
    });
    db.on(PutCommand).resolves({});

    await request("/profile", jsonRequest("PUT", sampleProfile));

    expect(db.commandCalls(PutCommand)[0].args[0].input.Item).not.toHaveProperty(
      "minSalaryPlnPerMonth",
    );
  });

  it("asks for a minimum for every accepted contract type", async () => {
    const response = await request(
      "/profile",
      jsonRequest("PUT", {
        ...sampleProfile,
        preferences: { remoteOnly: true, contract: ["B2B", "UoP"] },
      }),
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      code: "BAD_REQUEST",
      message: "minSalaryPlnPerMonth: Enter your minimum salary.",
    });
  });

  it("rejects an invalid profile", async () => {
    const response = await request(
      "/profile",
      jsonRequest("PUT", { ...sampleProfile, skills: [] }),
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      code: "BAD_REQUEST",
      message: "skills: Add at least one skill.",
    });
    expect(db.commandCalls(PutCommand)).toHaveLength(0);
  });
});
