import { describe, expect, it } from "vitest";
import { extractOfferText } from "./extract-offer.ts";

const longDescription =
  "We build logistics software used by ports across Europe. ".repeat(8);

const page = (body: string, head = "") =>
  `<!doctype html><html><head>${head}</head><body>${body}</body></html>`;

const jsonLd = (data: unknown) =>
  `<script type="application/ld+json">${JSON.stringify(data)}</script>`;

const posting = {
  "@context": "https://schema.org",
  "@type": "JobPosting",
  title: "Senior Front-end Engineer",
  url: "https://jobs.example.com/offer/1",
  hiringOrganization: {
    "@type": "Organization",
    name: "Harborline Systems",
    logo: "https://jobs.example.com/logo.png",
  },
  baseSalary: {
    "@type": "MonetaryAmount",
    currency: "PLN",
    value: { minValue: 150, maxValue: 180, unitText: "HOUR" },
  },
  description: `<p>${longDescription}</p><ul><li>React</li><li>TypeScript</li></ul>`,
};

describe("extractOfferText", () => {
  it("puts the structured job posting first and the page text after it", () => {
    const text = extractOfferText(
      page("<main><p>At least 8 years of experience.</p></main>", jsonLd(posting)),
    );

    expect(text).toContain("title: Senior Front-end Engineer");
    expect(text).toContain("hiringOrganization name: Harborline Systems");
    expect(text).toContain("baseSalary value minValue: 150");
    expect(text).toContain("baseSalary currency: PLN");
    expect(text).toMatch(
      /^Structured data of the offer:\ntitle: Senior Front-end Engineer/,
    );
    expect(text).toMatch(/Text of the page:\nAt least 8 years of experience\.$/);
    expect(text).not.toContain("logo.png");
    expect(text).not.toContain("<p>");
  });

  it("keeps list items of the description on separate lines", () => {
    const text = extractOfferText(page("", jsonLd(posting)));

    expect(text).toMatch(/React\nTypeScript/);
  });

  it("finds a posting inside an @graph and next to other items", () => {
    const text = extractOfferText(
      page(
        "",
        jsonLd({
          "@context": "https://schema.org",
          "@graph": [{ "@type": "WebSite", name: "Jobs" }, posting],
        }),
      ),
    );

    expect(text).toContain("title: Senior Front-end Engineer");
  });

  it("falls back to the main content without navigation and scripts", () => {
    const text = extractOfferText(
      page(`
        <nav>Home Jobs Companies</nav>
        <main>
          <h1>Senior Front-end Engineer</h1>
          <p>${longDescription}</p>
          <script>window.tracking = true;</script>
        </main>
        <footer>Cookie settings</footer>`),
    );

    expect(text).toMatch(/^Senior Front-end Engineer\nWe build logistics/);
    expect(text).not.toContain("Home Jobs");
    expect(text).not.toContain("tracking");
    expect(text).not.toContain("Cookie settings");
  });

  it("ignores broken structured data and still reads the page", () => {
    const text = extractOfferText(
      page(
        `<article><p>${longDescription}</p></article>`,
        '<script type="application/ld+json">{ not json</script>',
      ),
    );

    expect(text).toContain("We build logistics software");
  });

  it("gives nothing for a page that is only an application shell", () => {
    expect(
      extractOfferText(page('<div id="root"></div><script src="/app.js"></script>')),
    ).toBeUndefined();
  });

  it("cuts very long pages to the size the analysis accepts", () => {
    const text = extractOfferText(
      page(`<main><p>${"word ".repeat(10_000)}</p></main>`),
    );

    expect(text).toHaveLength(20_000);
  });
});
