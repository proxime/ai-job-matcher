import {
  composeOfferText,
  findJobPosting,
  MAX_OFFER_TEXT_LENGTH,
  summarizeJobPosting,
  tidyText,
} from "@jm/shared";

export interface PageSnapshot {
  url: string;
  text: string;
  offer?: { company?: string; title?: string };
}

const blockEnd = /<(br|\/p|\/li|\/div|\/h[1-6]|\/tr)[^>]*>/gi;

function htmlToText(html: string) {
  const withLineBreaks = html.replace(blockEnd, "$&\n");
  const parsed = new DOMParser().parseFromString(withLineBreaks, "text/html");
  return tidyText(parsed.body.textContent ?? "");
}

function visibleText(element: HTMLElement) {
  return tidyText(element.innerText ?? element.textContent ?? "");
}

export function readPage(page: Document = document): PageSnapshot {
  const structuredData = [
    ...page.querySelectorAll('script[type="application/ld+json"]'),
  ].map((script) => script.textContent ?? "");
  const posting = findJobPosting(structuredData);
  const mainContent =
    page.querySelector<HTMLElement>("main, article, [role=main]") ?? page.body;

  return {
    url: page.location.href,
    text: composeOfferText(
      posting,
      visibleText(mainContent),
      htmlToText,
    ).slice(0, MAX_OFFER_TEXT_LENGTH),
    offer: posting && summarizeJobPosting(posting),
  };
}
