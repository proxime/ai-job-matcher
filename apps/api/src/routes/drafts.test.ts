import {
  BedrockRuntimeClient,
  ConverseCommand,
} from "@aws-sdk/client-bedrock-runtime";
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import type { OfferDraft } from "@jm/shared";
import { mockClient } from "aws-sdk-client-mock";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../app.ts";
import { draftIdFor } from "../db/drafts.ts";
import {
  jsonRequest,
  sampleOffer,
  sampleProfile,
  signedInAs,
} from "../test-fixtures.ts";

const db = mockClient(DynamoDBDocumentClient);
const bedrock = mockClient(BedrockRuntimeClient);

const pageUrl = "https://jobs.example.com/offer/1?ref=list";
const draftId = draftIdFor(pageUrl);
const inAnHour = () => Math.floor(Date.now() / 1000) + 3600;

const draft: OfferDraft = {
  company: sampleOffer.company,
  title: sampleOffer.title,
  url: pageUrl,
  source: "extension",
  createdAt: "2026-11-25T10:00:00.000Z",
  analysis: sampleOffer.analysis,
};

const request = (path: string, init?: RequestInit) =>
  app.request(path, init, signedInAs("demo"));

const draftsTable = (key: Record<string, unknown>) => ({
  TableName: "drafts-test",
  Key: key,
});

beforeEach(() => {
  db.reset();
  bedrock.reset();
  vi.spyOn(console, "log").mockImplementation(() => {});
});

describe("draftIdFor", () => {
  it("ignores the part of the address after #", () => {
    expect(draftIdFor(`${pageUrl}#apply`)).toBe(draftId);
  });

  it("tells apart offers that differ only in the query", () => {
    expect(draftIdFor("https://jobs.example.com/?currentJobId=1")).not.toBe(
      draftIdFor("https://jobs.example.com/?currentJobId=2"),
    );
  });
});

describe("GET /drafts/:id", () => {
  it("returns the user's draft without storage fields", async () => {
    db.on(GetCommand, draftsTable({ userId: "demo", id: draftId })).resolves({
      Item: { userId: "demo", id: draftId, expiresAt: inAnHour(), ...draft },
    });

    const response = await request(`/drafts/${draftId}`);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(draft);
  });

  it("answers 404 for a draft that does not exist or has expired", async () => {
    db.on(GetCommand).resolves({});
    expect((await request(`/drafts/${draftId}`)).status).toBe(404);

    db.on(GetCommand).resolves({
      Item: { userId: "demo", id: draftId, expiresAt: 1, ...draft },
    });
    expect((await request(`/drafts/${draftId}`)).status).toBe(404);
  });
});

describe("GET /analyzed-pages", () => {
  const find = () =>
    request(`/analyzed-pages?url=${encodeURIComponent(pageUrl)}`);

  it("answers 404 for a page the user has not analyzed", async () => {
    db.on(GetCommand).resolves({});
    db.on(QueryCommand).resolves({ Items: [] });

    expect((await find()).status).toBe(404);
  });

  it("points to the draft while the offer is not accepted", async () => {
    db.on(GetCommand).resolves({
      Item: { userId: "demo", id: draftId, expiresAt: inAnHour(), ...draft },
    });
    db.on(QueryCommand).resolves({ Items: [] });

    const response = await find();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      analyzedAt: draft.createdAt,
      draftId,
    });
  });

  it("points to the contract once the offer was accepted", async () => {
    db.on(GetCommand).resolves({});
    db.on(QueryCommand).resolves({
      Items: [{ userId: "demo", ...sampleOffer, url: `${pageUrl}#top` }],
    });

    const response = await find();

    expect(await response.json()).toEqual({
      analyzedAt: sampleOffer.createdAt,
      contract: {
        id: sampleOffer.id,
        number: sampleOffer.number,
        status: sampleOffer.status,
      },
    });
  });

  it("rejects something that is not a web address", async () => {
    const response = await request("/analyzed-pages?url=not-a-link");

    expect(response.status).toBe(400);
  });
});

describe("POST /analyze from the extension", () => {
  const modelAnswer = {
    isJobOffer: true,
    company: "Harborline Systems",
    title: "Senior Front-end Engineer",
    rate: null,
    workMode: "Remote",
    workModes: ["remote"],
    pay: [],
    score: 80,
    recommendation: "apply",
    summary: "A good match.",
    strengths: ["React"],
    gaps: [],
    prep: [],
    mustHave: ["React"],
    niceToHave: [],
  };

  const answerWith = (answer: unknown) => ({
    output: {
      message: {
        role: "assistant" as const,
        content: [{ text: JSON.stringify(answer) }],
      },
    },
    stopReason: "end_turn" as const,
  });

  const analyzePage = () =>
    request(
      "/analyze",
      jsonRequest("POST", {
        source: "extension",
        url: pageUrl,
        text: "Senior Front-end Engineer at Harborline Systems.",
      }),
    );

  beforeEach(() => {
    db.on(GetCommand).resolves({ Item: { userId: "demo", ...sampleProfile } });
    db.on(UpdateCommand).callsFake(
      (input: { ExpressionAttributeNames: Record<string, string> }) => ({
        Attributes: {
          analyses: 1,
          [input.ExpressionAttributeNames["#minuteCounter"]]: 1,
        },
      }),
    );
    db.on(PutCommand).resolves({});
  });

  it("saves the analysis as a draft and returns its id", async () => {
    bedrock.on(ConverseCommand).resolves(answerWith(modelAnswer));

    const response = await analyzePage();
    const saved = db.commandCalls(PutCommand)[0].args[0].input;

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      isJobOffer: true,
      draftId,
      draft: { source: "extension", url: pageUrl },
    });
    expect(saved.TableName).toBe("drafts-test");
    expect(saved.Item).toMatchObject({
      userId: "demo",
      id: draftId,
      company: "Harborline Systems",
    });
    expect(saved.Item?.expiresAt).toBeGreaterThan(Date.now() / 1000);
  });

  it("saves nothing when the page is not a job offer", async () => {
    bedrock
      .on(ConverseCommand)
      .resolves(answerWith({ ...modelAnswer, isJobOffer: false }));

    const response = await analyzePage();

    expect(await response.json()).toEqual({ isJobOffer: false });
    expect(db.commandCalls(PutCommand)).toHaveLength(0);
  });
});
