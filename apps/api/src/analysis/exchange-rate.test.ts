import { beforeEach, describe, expect, it, vi } from "vitest";
import { getPlnRate } from "./exchange-rate.ts";

const fetchMock = vi.fn<(url: string) => Promise<Response>>();
vi.stubGlobal("fetch", fetchMock);

const nbpAnswer = (mid: number) =>
  Response.json({ table: "A", code: "EUR", rates: [{ mid }] });

beforeEach(() => {
  fetchMock.mockReset();
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

describe("getPlnRate", () => {
  it("is 1 for PLN without asking anyone", async () => {
    await expect(getPlnRate("pln")).resolves.toBe(1);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reads the average rate from the NBP table", async () => {
    fetchMock.mockResolvedValue(nbpAnswer(4.4673));

    const rate = await getPlnRate("EUR", new Date("2026-01-05T10:00:00Z"));

    expect(rate).toBe(4.4673);
    expect(fetchMock.mock.calls[0][0]).toBe(
      "https://api.nbp.pl/api/exchangerates/rates/a/EUR/?format=json",
    );
  });

  it("asks only once per currency and day", async () => {
    fetchMock.mockImplementation(async () => nbpAnswer(4.1));
    const day = new Date("2026-01-06T10:00:00Z");

    await getPlnRate("USD", day);
    await getPlnRate("usd", day);

    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("gives no rate for a currency NBP does not list", async () => {
    fetchMock.mockResolvedValue(new Response("Not Found", { status: 404 }));

    await expect(
      getPlnRate("XXX", new Date("2026-01-07T10:00:00Z")),
    ).resolves.toBeUndefined();
  });

  it("gives no rate when NBP cannot be reached", async () => {
    fetchMock.mockRejectedValue(new Error("timeout"));

    await expect(
      getPlnRate("GBP", new Date("2026-01-08T10:00:00Z")),
    ).resolves.toBeUndefined();
  });

  it("never puts anything but a three-letter code in the address", async () => {
    await expect(getPlnRate("../../secret")).resolves.toBeUndefined();
    await expect(getPlnRate("euro")).resolves.toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
