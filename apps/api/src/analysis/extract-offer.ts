import {
  composeOfferText,
  findJobPosting,
  MAX_OFFER_TEXT_LENGTH,
  tidyText,
} from "@jm/shared";
import * as cheerio from "cheerio/slim";

const MIN_OFFER_TEXT_LENGTH = 300;

const blockElements =
  "p, div, li, section, article, tr, h1, h2, h3, h4, h5, h6, dt, dd";
const noise = "script, style, noscript, svg, nav, header, footer, form, iframe";

function readableText(html: string, rootSelector?: string) {
  const $ = cheerio.load(html);
  $(noise).remove();
  $("br").replaceWith("\n");
  $(blockElements).append("\n");

  const root = rootSelector ? $(rootSelector).first() : $.root();
  return tidyText((root.length > 0 ? root : $.root()).text());
}

function structuredDataOf(html: string) {
  const $ = cheerio.load(html);
  return $('script[type="application/ld+json"]')
    .map((_index, script) => $(script).text())
    .get();
}

export function extractOfferText(html: string): string | undefined {
  const text = composeOfferText(
    findJobPosting(structuredDataOf(html)),
    readableText(html, "main, article, [role=main]"),
    readableText,
  );

  return text.length >= MIN_OFFER_TEXT_LENGTH
    ? text.slice(0, MAX_OFFER_TEXT_LENGTH)
    : undefined;
}
