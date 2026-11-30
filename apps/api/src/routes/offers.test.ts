import {
  DeleteCommand,
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import type { Offer } from "@jm/shared";
import { mockClient } from "aws-sdk-client-mock";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../app.ts";
import { jsonRequest, sampleOffer, signedInAs } from "../test-fixtures.ts";

const db = mockClient(DynamoDBDocumentClient);

const request = (path: string, init?: RequestInit) =>
  app.request(path, init, signedInAs("demo"));
const stored = { userId: "demo", ...sampleOffer };
const { id, number: _number, status: _status, ...draft } = sampleOffer;

const savedItem = () => db.commandCalls(PutCommand)[0].args[0].input.Item;

beforeEach(() => {
  db.reset();
});

describe("GET /offers", () => {
  it("returns the user's offers without the storage key", async () => {
    db.on(QueryCommand).resolves({ Items: [stored] });

    const response = await request("/offers");

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([sampleOffer]);
    expect(db.commandCalls(QueryCommand)[0].args[0].input).toMatchObject({
      TableName: "offers-test",
      ExpressionAttributeValues: { ":userId": "demo" },
    });
  });

  it("leaves the text of the job ad out of the list but keeps it in the details", async () => {
    const withText = { ...stored, rawText: "The whole job ad." };
    db.on(QueryCommand).resolves({ Items: [withText] });
    db.on(GetCommand).resolves({ Item: withText });

    const list = await request("/offers");
    const details = await request("/offers/offer-1");

    expect(await list.json()).toEqual([sampleOffer]);
    expect(await details.json()).toMatchObject({
      rawText: "The whole job ad.",
    });
  });

  it("reads every page of results", async () => {
    db.on(QueryCommand)
      .resolvesOnce({
        Items: [stored],
        LastEvaluatedKey: { userId: "demo", id: "offer-1" },
      })
      .resolvesOnce({ Items: [{ ...stored, id: "offer-2" }] });

    const response = await request("/offers");

    expect(await response.json()).toHaveLength(2);
  });
});

describe("POST /offers", () => {
  it("saves a new offer with the next number and the first status", async () => {
    db.on(UpdateCommand).resolves({ Attributes: { lastOfferNumber: 15 } });
    db.on(PutCommand).resolves({});

    const response = await request("/offers", jsonRequest("POST", draft));
    const created = (await response.json()) as Offer;

    expect(response.status).toBe(201);
    expect(created).toMatchObject({
      company: "Harborline Systems",
      number: 15,
      status: "to-send",
    });
    expect(created.id).not.toBe(id);
    expect(savedItem()).toMatchObject({
      userId: "demo",
      id: created.id,
      number: 15,
    });
  });

  it("rejects a body that doesn't match the schema", async () => {
    const response = await request(
      "/offers",
      jsonRequest("POST", { ...draft, company: "" }),
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      code: "BAD_REQUEST",
      message: expect.stringContaining("company"),
    });
    expect(db.commandCalls(PutCommand)).toHaveLength(0);
  });

  it("rejects a body that isn't JSON", async () => {
    const response = await request("/offers", {
      ...jsonRequest("POST", {}),
      body: "not json",
    });

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ code: "BAD_REQUEST" });
  });
});

describe("GET /offers/:id", () => {
  it("returns one offer", async () => {
    db.on(GetCommand).resolves({ Item: stored });

    const response = await request(`/offers/${id}`);

    expect(await response.json()).toEqual(sampleOffer);
    expect(db.commandCalls(GetCommand)[0].args[0].input.Key).toEqual({
      userId: "demo",
      id,
    });
  });

  it("answers 404 when the offer doesn't exist", async () => {
    db.on(GetCommand).resolves({});

    const response = await request(`/offers/${id}`);

    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("PATCH /offers/:id", () => {
  it("changes only the fields that were sent", async () => {
    db.on(GetCommand).resolves({ Item: stored });
    db.on(PutCommand).resolves({});

    const response = await request(
      `/offers/${id}`,
      jsonRequest("PATCH", { status: "sent" }),
    );

    expect(await response.json()).toEqual({ ...sampleOffer, status: "sent" });
    expect(savedItem()).toEqual({ ...stored, status: "sent" });
  });

  it("removes the applied-on date when it is null", async () => {
    db.on(GetCommand).resolves({
      Item: { ...stored, appliedAt: "2026-11-20" },
    });
    db.on(PutCommand).resolves({});

    const response = await request(
      `/offers/${id}`,
      jsonRequest("PATCH", { appliedAt: null }),
    );

    expect(await response.json()).not.toHaveProperty("appliedAt");
    expect(savedItem()?.appliedAt).toBeUndefined();
  });

  it("updates the objectives and keeps the rest of the analysis", async () => {
    const prep = [{ text: "Learn BPMN basics", done: true }];
    db.on(GetCommand).resolves({ Item: stored });
    db.on(PutCommand).resolves({});

    const response = await request(
      `/offers/${id}`,
      jsonRequest("PATCH", { prep }),
    );

    const updated = (await response.json()) as Offer;

    expect(updated.analysis).toEqual({
      ...sampleOffer.analysis,
      prep,
    });
  });

  it("answers 404 and saves nothing when the offer doesn't exist", async () => {
    db.on(GetCommand).resolves({});

    const response = await request(
      `/offers/${id}`,
      jsonRequest("PATCH", { status: "sent" }),
    );

    expect(response.status).toBe(404);
    expect(db.commandCalls(PutCommand)).toHaveLength(0);
  });

  it("rejects an unknown status", async () => {
    const response = await request(
      `/offers/${id}`,
      jsonRequest("PATCH", { status: "done" }),
    );

    expect(response.status).toBe(400);
  });
});

describe("DELETE /offers/:id", () => {
  it("deletes the offer and answers with no content", async () => {
    db.on(DeleteCommand).resolves({});

    const response = await request(`/offers/${id}`, { method: "DELETE" });

    expect(response.status).toBe(204);
    expect(db.commandCalls(DeleteCommand)[0].args[0].input.Key).toEqual({
      userId: "demo",
      id,
    });
  });
});

describe("the app as a whole", () => {
  it("answers 401 when the request carries no verified user", async () => {
    const response = await app.request("/offers");

    expect(response.status).toBe(401);
    expect(await response.json()).toMatchObject({ code: "UNAUTHORIZED" });
    expect(db.commandCalls(QueryCommand)).toHaveLength(0);
  });

  it("reads and writes only the signed-in user's data", async () => {
    db.on(QueryCommand).resolves({ Items: [] });

    await app.request("/offers", undefined, signedInAs("another-user"));

    expect(
      db.commandCalls(QueryCommand)[0].args[0].input.ExpressionAttributeValues,
    ).toEqual({ ":userId": "another-user" });
  });

  it("answers 404 for unknown routes", async () => {
    const response = await request("/nope");

    expect(response.status).toBe(404);
  });

  it("answers 500 without leaking details when something breaks", async () => {
    db.on(QueryCommand).rejects(new Error("table is on fire"));

    const response = await request("/offers");

    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain("fire");
  });
});
