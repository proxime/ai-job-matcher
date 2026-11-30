import {
  BedrockRuntimeClient,
  ConverseCommand,
} from "@aws-sdk/client-bedrock-runtime";
import {
  DynamoDBDocumentClient,
  GetCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import { lookup } from "node:dns/promises";
import type { ModelAnalysis } from "@jm/shared";
import { mockClient } from "aws-sdk-client-mock";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../app.ts";
import { jsonRequest, sampleProfile, signedInAs } from "../test-fixtures.ts";

vi.mock("node:dns/promises");

const db = mockClient(DynamoDBDocumentClient);
const bedrock = mockClient(BedrockRuntimeClient);

const offerText = "Senior Front-end Engineer at Harborline Systems, remote.";

const modelAnswer: ModelAnalysis = {
  isJobOffer: true,
  company: "Harborline Systems",
  title: "Senior Front-end Engineer",
  rate: "150–180 PLN/h",
  workMode: "Remote",
  workModes: ["remote"],
  pay: [
    { contract: "B2B", min: 150, max: 180, period: "hour", currency: "PLN" },
  ],
  score: 91.4,
  recommendation: "apply",
  summary: "A strong match.",
  strengths: ["React and TypeScript"],
  gaps: ["No BPMN yet"],
  prep: ["Learn BPMN basics"],
  mustHave: ["React, 5+ years", "English B2"],
  niceToHave: ["BPMN editors"],
};

const notAnOffer: ModelAnalysis = {
  isJobOffer: false,
  company: "",
  title: "",
  rate: null,
  workMode: null,
  workModes: [],
  pay: [],
  score: 0,
  recommendation: "skip",
  summary: "",
  strengths: [],
  gaps: [],
  prep: [],
  mustHave: [],
  niceToHave: [],
};

const answerWith = (text: string) => ({
  output: { message: { role: "assistant" as const, content: [{ text }] } },
  stopReason: "end_turn" as const,
  usage: { inputTokens: 1200, outputTokens: 300, totalTokens: 1500 },
});

const fetchMock = vi.fn<(url: string | URL) => Promise<Response>>();
vi.stubGlobal("fetch", fetchMock);

const analyze = (body: unknown) =>
  app.request("/analyze", jsonRequest("POST", body), signedInAs("demo"));

interface UsageUpdate {
  Key: { userId: string };
  ExpressionAttributeNames: { "#minuteCounter": string };
}

const usedToday = (counts: {
  user: number;
  everyone: number;
  userThisMinute?: number;
}) =>
  db.on(UpdateCommand).callsFake((input: UsageUpdate) => ({
    Attributes: {
      analyses: input.Key.userId === "everyone" ? counts.everyone : counts.user,
      [input.ExpressionAttributeNames["#minuteCounter"]]:
        counts.userThisMinute ?? 1,
    },
  }));

beforeEach(() => {
  db.reset();
  bedrock.reset();
  fetchMock.mockReset();
  vi.mocked(lookup).mockResolvedValue([
    { address: "93.184.216.34", family: 4 },
  ] as never);
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
  db.on(GetCommand).resolves({ Item: { userId: "demo", ...sampleProfile } });
  usedToday({ user: 1, everyone: 1 });
  bedrock.on(ConverseCommand).resolves(answerWith(JSON.stringify(modelAnswer)));
});

describe("POST /analyze", () => {
  it("returns a draft offer built from the model's answer", async () => {
    const response = await analyze({
      source: "paste",
      text: offerText,
      url: "https://jobs.example.com/offer/1",
    });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      isJobOffer: true,
      draft: {
        company: "Harborline Systems",
        title: "Senior Front-end Engineer",
        rate: "150–180 PLN/h",
        workMode: "Remote",
        source: "paste",
        url: "https://jobs.example.com/offer/1",
        rawText: offerText,
        analysis: {
          score: 91,
          recommendation: "apply",
          rateVsMinimum: "above",
          rateContract: "B2B",
          prep: [{ text: "Learn BPMN basics", done: false }],
          mustHave: ["React, 5+ years", "English B2"],
          niceToHave: ["BPMN editors"],
        },
      },
    });
  });

  it("sends the profile and the offer to the configured model with a token cap", async () => {
    await analyze({ source: "paste", text: offerText });
    const input = bedrock.commandCalls(ConverseCommand)[0].args[0].input;
    const message = input.messages?.[0].content?.[0].text;

    expect(input.modelId).toBe("test-model");
    expect(input.inferenceConfig?.maxTokens).toBe(1500);
    expect(message).toContain(offerText);
    expect(message).toContain(sampleProfile.headline);
    expect(input.outputConfig?.textFormat?.type).toBe("json_schema");
  });

  it("compares pay in another currency using the NBP rate", async () => {
    fetchMock.mockResolvedValue(Response.json({ rates: [{ mid: 4.4 }] }));
    bedrock.on(ConverseCommand).resolves(
      answerWith(
        JSON.stringify({
          ...modelAnswer,
          rate: "3 000 – 4 000 EUR per month",
          pay: [
            {
              contract: "B2B",
              min: 3000,
              max: 4000,
              period: "month",
              currency: "EUR",
            },
          ],
        }),
      ),
    );

    const response = await analyze({ source: "paste", text: offerText });

    expect(await response.json()).toMatchObject({
      draft: {
        rate: "3 000 – 4 000 EUR per month",
        analysis: { rateVsMinimum: "below" },
      },
    });
    expect(fetchMock.mock.calls[0][0]).toContain("/EUR/");
  });

  it("writes the pay risk itself and keeps the recommendation when pay is below the minimum", async () => {
    bedrock.on(ConverseCommand).resolves(
      answerWith(
        JSON.stringify({
          ...modelAnswer,
          recommendation: "apply",
          gaps: ["No BPMN experience"],
          pay: [
            {
              contract: "B2B",
              min: 10000,
              max: 17000,
              period: "month",
              currency: "PLN",
            },
          ],
        }),
      ),
    );

    const response = await analyze({ source: "paste", text: offerText });

    expect(await response.json()).toMatchObject({
      draft: {
        analysis: {
          recommendation: "apply",
          rateVsMinimum: "below",
          gaps: [
            "The pay reaches about 106 PLN/h on B2B, below your minimum of 130 PLN/h.",
            "No BPMN experience",
          ],
        },
      },
    });
  });

  it("recommends skipping an office job for a candidate who wants remote only", async () => {
    bedrock.on(ConverseCommand).resolves(
      answerWith(
        JSON.stringify({
          ...modelAnswer,
          recommendation: "quick-shot",
          workMode: "Hybrid, Gdańsk",
          workModes: ["hybrid"],
          gaps: [],
        }),
      ),
    );

    const response = await analyze({ source: "paste", text: offerText });

    expect(await response.json()).toMatchObject({
      draft: {
        workMode: "Hybrid, Gdańsk",
        analysis: {
          recommendation: "skip",
          gaps: [
            "You want remote work only, and this offer requires an office: Hybrid, Gdańsk.",
          ],
        },
      },
    });
  });

  it("keeps the recommendation when remote work is one of the offered modes", async () => {
    bedrock.on(ConverseCommand).resolves(
      answerWith(
        JSON.stringify({
          ...modelAnswer,
          workMode: "Remote, Hybrid or On-site in Gdańsk",
          workModes: ["remote", "hybrid", "on-site"],
          gaps: [],
        }),
      ),
    );

    const response = await analyze({ source: "paste", text: offerText });

    expect(await response.json()).toMatchObject({
      draft: { analysis: { recommendation: "apply", gaps: [] } },
    });
  });

  it("keeps the minimum pay and the remote-only preference away from the model", async () => {
    await analyze({ source: "paste", text: offerText });
    const input = bedrock.commandCalls(ConverseCommand)[0].args[0].input;
    const message = input.messages?.[0].content?.[0].text;

    expect(message).toContain(sampleProfile.headline);
    expect(message).not.toContain("minRatePlnPerHour");
    expect(message).not.toContain("remoteOnly");
    expect(message).not.toContain("130");
  });

  it("leaves the pay comparison unknown when the rate can't be fetched", async () => {
    fetchMock.mockRejectedValue(new Error("offline"));
    bedrock.on(ConverseCommand).resolves(
      answerWith(
        JSON.stringify({
          ...modelAnswer,
          pay: [
            {
              contract: "B2B",
              min: 45,
              max: 55,
              period: "hour",
              currency: "CHF",
            },
          ],
        }),
      ),
    );

    const response = await analyze({ source: "paste", text: offerText });

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      draft: { analysis: { rateVsMinimum: "unknown" } },
    });
  });

  it("reads the offer behind a link and analyzes it", async () => {
    fetchMock.mockResolvedValue(
      new Response(
        `<html><body><main><h1>Senior Front-end Engineer</h1><p>${"Harborline Systems builds software for ports. ".repeat(10)}</p></main></body></html>`,
        { headers: { "content-type": "text/html" } },
      ),
    );

    const response = await analyze({
      source: "url",
      url: "https://jobs.example.com/offer/1",
    });
    const message = bedrock.commandCalls(ConverseCommand)[0].args[0].input
      .messages?.[0].content?.[0].text;

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      isJobOffer: true,
      draft: {
        source: "url",
        url: "https://jobs.example.com/offer/1",
        rawText: expect.stringContaining("Senior Front-end Engineer"),
      },
    });
    expect(message).toContain("Harborline Systems builds software for ports.");
  });

  it("answers at once for a site that never lets us in", async () => {
    const response = await analyze({
      source: "url",
      url: "https://www.linkedin.com/jobs/view/123",
    });

    expect(response.status).toBe(422);
    expect(await response.json()).toMatchObject({ code: "FETCH_BLOCKED" });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(db.commandCalls(UpdateCommand)).toHaveLength(0);
  });

  it("says when the site refuses the request", async () => {
    fetchMock.mockResolvedValue(new Response("Forbidden", { status: 403 }));

    const response = await analyze({
      source: "url",
      url: "https://jobs.example.com/offer/1",
    });

    expect(response.status).toBe(422);
    expect(await response.json()).toMatchObject({ code: "FETCH_BLOCKED" });
    expect(bedrock.commandCalls(ConverseCommand)).toHaveLength(0);
  });

  it("says when the page has no offer text to read", async () => {
    fetchMock.mockResolvedValue(
      new Response('<html><body><div id="root"></div></body></html>', {
        headers: { "content-type": "text/html" },
      }),
    );

    const response = await analyze({
      source: "url",
      url: "https://jobs.example.com/offer/1",
    });

    expect(response.status).toBe(422);
    expect(await response.json()).toMatchObject({ code: "NO_CONTENT" });
    expect(bedrock.commandCalls(ConverseCommand)).toHaveLength(0);
  });

  it("rejects a link that is not a web address", async () => {
    const response = await analyze({ source: "url", url: "file:///etc/passwd" });

    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("says when the text is not a job offer", async () => {
    bedrock
      .on(ConverseCommand)
      .resolves(answerWith(JSON.stringify(notAnOffer)));

    const response = await analyze({ source: "paste", text: "Coffee tips." });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ isJobOffer: false });
  });

  it("analyzes anyway when the user insists it is an offer", async () => {
    bedrock
      .on(ConverseCommand)
      .resolves(answerWith(JSON.stringify(notAnOffer)));

    const response = await analyze({
      source: "paste",
      text: "Coffee tips.",
      force: true,
    });
    const system = bedrock.commandCalls(ConverseCommand)[0].args[0].input
      .system?.[0].text;

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      isJobOffer: true,
      draft: { company: "Unknown company", title: "Unknown role" },
    });
    expect(system).toContain("confirmed that this text is a job offer");
  });

  it("asks the model again when the first answer is unusable", async () => {
    bedrock
      .on(ConverseCommand)
      .resolvesOnce(answerWith('{"isJobOffer": tr'))
      .resolves(answerWith(JSON.stringify(modelAnswer)));

    const response = await analyze({ source: "paste", text: offerText });

    expect(response.status).toBe(200);
    expect(bedrock.commandCalls(ConverseCommand)).toHaveLength(2);
  });

  it("answers 502 when the model keeps returning unusable answers", async () => {
    bedrock.on(ConverseCommand).resolves(answerWith("not json"));

    const response = await analyze({ source: "paste", text: offerText });

    expect(response.status).toBe(502);
    expect(await response.json()).toMatchObject({ code: "ANALYSIS_FAILED" });
    expect(bedrock.commandCalls(ConverseCommand)).toHaveLength(2);
  });

  it("answers 502 without a second try when Bedrock fails", async () => {
    bedrock.on(ConverseCommand).rejects(new Error("throttled"));

    const response = await analyze({ source: "paste", text: offerText });

    expect(response.status).toBe(502);
    expect(bedrock.commandCalls(ConverseCommand)).toHaveLength(1);
  });

  it("requires a saved profile", async () => {
    db.on(GetCommand).resolves({});

    const response = await analyze({ source: "paste", text: offerText });

    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ code: "PROFILE_REQUIRED" });
    expect(db.commandCalls(UpdateCommand)).toHaveLength(0);
    expect(bedrock.commandCalls(ConverseCommand)).toHaveLength(0);
  });

  it("stops a user who used up the daily limit before calling the model", async () => {
    usedToday({ user: 51, everyone: 60 });

    const response = await analyze({ source: "paste", text: offerText });

    expect(response.status).toBe(429);
    expect(await response.json()).toMatchObject({ code: "LIMIT_REACHED" });
    expect(bedrock.commandCalls(ConverseCommand)).toHaveLength(0);
  });

  it("stops a user who sends too many analyses in one minute", async () => {
    usedToday({ user: 6, everyone: 6, userThisMinute: 6 });

    const response = await analyze({ source: "paste", text: offerText });

    expect(response.status).toBe(429);
    expect(await response.json()).toMatchObject({ code: "RATE_LIMITED" });
    expect(bedrock.commandCalls(ConverseCommand)).toHaveLength(0);
  });

  it("lets the fifth analysis of a minute through", async () => {
    usedToday({ user: 5, everyone: 5, userThisMinute: 5 });

    const response = await analyze({ source: "paste", text: offerText });

    expect(response.status).toBe(200);
  });

  it("counts the minute in a field named after the current minute", async () => {
    await analyze({ source: "paste", text: offerText });
    const input = db.commandCalls(UpdateCommand)[0].args[0].input;

    expect(input.ExpressionAttributeNames?.["#minuteCounter"]).toMatch(
      /^minute-\d{2}:\d{2}$/,
    );
  });

  it("stops everyone when the shared daily limit is used up", async () => {
    usedToday({ user: 2, everyone: 401 });

    const response = await analyze({ source: "paste", text: offerText });

    expect(response.status).toBe(429);
    expect(bedrock.commandCalls(ConverseCommand)).toHaveLength(0);
  });

  it("counts the analysis for the signed-in user and the current day", async () => {
    await analyze({ source: "paste", text: offerText });
    const keys = db
      .commandCalls(UpdateCommand)
      .map((call) => call.args[0].input.Key);
    const today = new Date().toISOString().slice(0, 10);

    expect(keys).toEqual([
      { userId: "demo", day: today },
      { userId: "everyone", day: today },
    ]);
  });

  it("rejects an empty text", async () => {
    const response = await analyze({ source: "paste", text: "   " });

    expect(response.status).toBe(400);
    expect(bedrock.commandCalls(ConverseCommand)).toHaveLength(0);
  });
});
