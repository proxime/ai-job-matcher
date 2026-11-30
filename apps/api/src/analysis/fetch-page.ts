import { lookup } from "node:dns/promises";
import ipaddr from "ipaddr.js";

const TIMEOUT_MS = 8000;
const MAX_REDIRECTS = 3;
const MAX_PAGE_BYTES = 2_000_000;
const USER_AGENT = "JobCoast/1.0 (reads one job offer at a user's request)";

const sitesThatAlwaysBlock = /(^|\.)linkedin\.com$/;

export type PageProblem = "FETCH_BLOCKED" | "NO_CONTENT";
export type PageResult = { html: string } | { problem: PageProblem };

export function isKnownToBlock(url: string) {
  return sitesThatAlwaysBlock.test(new URL(url).hostname);
}

async function isPublicAddress(url: URL) {
  if (!["http:", "https:"].includes(url.protocol) || url.port !== "") {
    return false;
  }

  const host = url.hostname.replace(/^\[|\]$/g, "");
  const addresses = ipaddr.isValid(host)
    ? [host]
    : (await lookup(host, { all: true })).map((entry) => entry.address);

  return (
    addresses.length > 0 &&
    addresses.every((address) => ipaddr.process(address).range() === "unicast")
  );
}

async function readLimitedText(response: Response) {
  const reader = response.body?.getReader();
  if (!reader) {
    return "";
  }

  const chunks: Uint8Array[] = [];
  let receivedBytes = 0;

  while (receivedBytes < MAX_PAGE_BYTES) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    chunks.push(value);
    receivedBytes += value.byteLength;
  }
  await reader.cancel();

  return new TextDecoder().decode(Buffer.concat(chunks));
}

async function fetchFollowingSafeRedirects(startUrl: string) {
  let url = new URL(startUrl);

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    if (isKnownToBlock(url.href) || !(await isPublicAddress(url))) {
      return undefined;
    }

    const response = await fetch(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { "user-agent": USER_AGENT, accept: "text/html" },
    });
    const location = response.headers.get("location");

    if (response.status < 300 || response.status >= 400 || !location) {
      return response;
    }
    url = new URL(location, url);
  }
  return undefined;
}

export async function fetchPage(url: string): Promise<PageResult> {
  try {
    const response = await fetchFollowingSafeRedirects(url);

    console.log(
      JSON.stringify({
        event: "page-fetch",
        host: new URL(url).hostname,
        status: response?.status ?? "refused before sending",
        contentType: response?.headers.get("content-type"),
      }),
    );

    if (!response) {
      return { problem: "FETCH_BLOCKED" };
    }
    if (response.status === 404 || response.status === 410) {
      return { problem: "NO_CONTENT" };
    }
    if (!response.ok) {
      return { problem: "FETCH_BLOCKED" };
    }
    if (!response.headers.get("content-type")?.includes("html")) {
      return { problem: "NO_CONTENT" };
    }
    return { html: await readLimitedText(response) };
  } catch (error) {
    console.warn(JSON.stringify({ event: "page-fetch-failed" }), error);
    return { problem: "FETCH_BLOCKED" };
  }
}
