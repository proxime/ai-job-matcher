import { MAX_OFFER_TEXT_LENGTH } from "@jm/shared";
import * as cheerio from "cheerio/slim";

const MIN_OFFER_TEXT_LENGTH = 300;

const blockElements =
  "p, div, li, section, article, tr, h1, h2, h3, h4, h5, h6, dt, dd";
const noise = "script, style, noscript, svg, nav, header, footer, form, iframe";
const ignoredPostingKeys = ["logo", "image", "sameAs", "url", "identifier"];

function tidy(text: string) {
  return text
    .replace(/[^\S\n]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

function readableText(html: string, rootSelector?: string) {
  const $ = cheerio.load(html);
  $(noise).remove();
  $("br").replaceWith("\n");
  $(blockElements).append("\n");

  const root = rootSelector ? $(rootSelector).first() : $.root();
  return tidy((root.length > 0 ? root : $.root()).text());
}

function isJobPosting(item: unknown): item is Record<string, unknown> {
  if (typeof item !== "object" || item === null) {
    return false;
  }
  const type = (item as Record<string, unknown>)["@type"];
  return [type].flat().includes("JobPosting");
}

function findJobPosting(html: string) {
  const $ = cheerio.load(html);
  const candidates: unknown[] = [];

  $('script[type="application/ld+json"]').each((_index, script) => {
    try {
      const data: unknown = JSON.parse($(script).text());
      const items = [data].flat();
      candidates.push(
        ...items,
        ...items.flatMap((item) =>
          typeof item === "object" && item !== null && "@graph" in item
            ? [item["@graph"]].flat()
            : [],
        ),
      );
    } catch {
      return;
    }
  });

  return candidates.find(isJobPosting);
}

function describe(value: unknown, label = ""): string[] {
  if (value === null || value === undefined) {
    return [];
  }
  if (typeof value === "string") {
    const text = readableText(value);
    return text ? [label ? `${label}: ${text}` : text] : [];
  }
  if (typeof value !== "object") {
    return [`${label}: ${String(value)}`];
  }
  if (Array.isArray(value)) {
    return value.flatMap((item) => describe(item, label));
  }
  return Object.entries(value)
    .filter(([key]) => !key.startsWith("@") && !ignoredPostingKeys.includes(key))
    .flatMap(([key, child]) => describe(child, label ? `${label} ${key}` : key));
}

export function extractOfferText(html: string): string | undefined {
  const posting = findJobPosting(html);
  const pageText = readableText(html, "main, article, [role=main]");
  const text = posting
    ? [
        "Structured data of the offer:",
        ...describe(posting),
        "",
        "Text of the page:",
        pageText,
      ].join("\n")
    : pageText;

  return text.length >= MIN_OFFER_TEXT_LENGTH
    ? text.slice(0, MAX_OFFER_TEXT_LENGTH)
    : undefined;
}
