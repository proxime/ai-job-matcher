import { ApiError } from "@jm/shared";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildOffer } from "../test-fixtures.ts";

const fetchMock = vi.fn<(request: Request) => Promise<Response>>();
vi.stubGlobal("fetch", fetchMock);

const { api } = await import("./api-client.ts");

const jsonResponse = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

const lastRequest = () => fetchMock.mock.calls.at(-1)![0];

beforeEach(() => {
  fetchMock.mockReset();
});

describe("api", () => {
  it("returns the data of a successful response", async () => {
    const offers = [buildOffer()];
    fetchMock.mockResolvedValue(jsonResponse(200, offers));

    await expect(api.get("/offers")).resolves.toEqual(offers);
    expect(lastRequest().url).toBe("https://api.test/offers");
    expect(lastRequest().method).toBe("GET");
  });

  it("fills in path parameters and sends the body as JSON", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, buildOffer()));

    await api.patch("/offers/{id}", {
      params: { path: { id: "offer-1" } },
      body: { status: "sent" },
    });
    const request = lastRequest();

    expect(request.url).toBe("https://api.test/offers/offer-1");
    expect(request.method).toBe("PATCH");
    expect(await request.json()).toEqual({ status: "sent" });
  });

  it("throws an ApiError with the code sent by the API", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(404, { code: "NOT_FOUND", message: "Not found." }),
    );

    const error = await api
      .get("/offers/{id}", { params: { path: { id: "missing" } } })
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 404, code: "NOT_FOUND" });
  });

  it("uses the UNKNOWN code when the error has another shape", async () => {
    fetchMock.mockResolvedValue(jsonResponse(502, { message: "Bad gateway" }));

    await expect(api.get("/offers")).rejects.toMatchObject({
      status: 502,
      code: "UNKNOWN",
    });
  });

  it("resolves without data for an empty response", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await expect(
      api.delete("/offers/{id}", { params: { path: { id: "offer-1" } } }),
    ).resolves.toBeUndefined();
  });
});
