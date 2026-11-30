import { lookup } from "node:dns/promises";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fetchPage, isKnownToBlock } from "./fetch-page.ts";

vi.mock("node:dns/promises");

const fetchMock = vi.fn<(url: URL, init: RequestInit) => Promise<Response>>();
vi.stubGlobal("fetch", fetchMock);

const resolveTo = (address: string) =>
  vi.mocked(lookup).mockResolvedValue([{ address, family: 4 }] as never);

const htmlPage = (html: string) =>
  new Response(html, { headers: { "content-type": "text/html; charset=utf-8" } });

const redirectTo = (location: string) =>
  new Response(null, { status: 302, headers: { location } });

beforeEach(() => {
  fetchMock.mockReset();
  vi.mocked(lookup).mockReset();
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "log").mockImplementation(() => {});
  resolveTo("93.184.216.34");
});

describe("fetchPage", () => {
  it("returns the HTML of a public page and says honestly who is asking", async () => {
    fetchMock.mockResolvedValue(htmlPage("<h1>Offer</h1>"));

    const result = await fetchPage("https://jobs.example.com/offer/1");
    const headers = new Headers(fetchMock.mock.calls[0][1].headers);

    expect(result).toEqual({ html: "<h1>Offer</h1>" });
    expect(headers.get("user-agent")).toContain("JobCoast");
  });

  it.each([
    ["a loopback address", "http://127.0.0.1/"],
    ["a private address", "http://10.0.0.5/admin"],
    ["the cloud metadata address", "http://169.254.169.254/latest/meta-data"],
    ["an IPv6 loopback address", "http://[::1]/"],
    ["a custom port", "https://jobs.example.com:8443/offer"],
  ])("refuses %s without sending a request", async (_name, url) => {
    await expect(fetchPage(url)).resolves.toEqual({ problem: "FETCH_BLOCKED" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("refuses a host name that points at a private address", async () => {
    resolveTo("192.168.1.10");

    await expect(fetchPage("https://intranet.example.com/")).resolves.toEqual({
      problem: "FETCH_BLOCKED",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("follows a redirect to another public page", async () => {
    fetchMock
      .mockResolvedValueOnce(redirectTo("/offer/1-senior"))
      .mockResolvedValue(htmlPage("<h1>Offer</h1>"));

    const result = await fetchPage("https://jobs.example.com/offer/1");

    expect(result).toEqual({ html: "<h1>Offer</h1>" });
    expect(fetchMock.mock.calls[1][0].href).toBe(
      "https://jobs.example.com/offer/1-senior",
    );
  });

  it("stops when a redirect leads to a private address", async () => {
    fetchMock.mockResolvedValue(redirectTo("http://127.0.0.1:9001/runtime"));

    await expect(
      fetchPage("https://jobs.example.com/offer/1"),
    ).resolves.toEqual({ problem: "FETCH_BLOCKED" });
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("gives up after too many redirects", async () => {
    fetchMock.mockImplementation(async () => redirectTo("/again"));

    await expect(
      fetchPage("https://jobs.example.com/offer/1"),
    ).resolves.toEqual({ problem: "FETCH_BLOCKED" });
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it.each([403, 429, 503])("treats status %i as blocked", async (status) => {
    fetchMock.mockResolvedValue(new Response("no", { status }));

    await expect(
      fetchPage("https://jobs.example.com/offer/1"),
    ).resolves.toEqual({ problem: "FETCH_BLOCKED" });
  });

  it("treats a missing page and a non-HTML file as no content", async () => {
    fetchMock.mockResolvedValueOnce(new Response("gone", { status: 404 }));
    await expect(
      fetchPage("https://jobs.example.com/offer/1"),
    ).resolves.toEqual({ problem: "NO_CONTENT" });

    fetchMock.mockResolvedValueOnce(
      new Response("%PDF", { headers: { "content-type": "application/pdf" } }),
    );
    await expect(
      fetchPage("https://jobs.example.com/offer.pdf"),
    ).resolves.toEqual({ problem: "NO_CONTENT" });
  });

  it("treats a timeout or network error as blocked", async () => {
    fetchMock.mockRejectedValue(new Error("timeout"));

    await expect(
      fetchPage("https://jobs.example.com/offer/1"),
    ).resolves.toEqual({ problem: "FETCH_BLOCKED" });
  });
});

describe("isKnownToBlock", () => {
  it("recognizes LinkedIn on any subdomain", () => {
    expect(isKnownToBlock("https://www.linkedin.com/jobs/view/1")).toBe(true);
    expect(isKnownToBlock("https://pl.linkedin.com/jobs/view/1")).toBe(true);
    expect(isKnownToBlock("https://notlinkedin.com/jobs")).toBe(false);
  });
});
