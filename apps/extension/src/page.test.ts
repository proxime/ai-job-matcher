import { afterEach, describe, expect, it } from "vitest";
import { readPage } from "./page.ts";

const jobPosting = {
  "@context": "https://schema.org",
  "@type": "JobPosting",
  title: "Senior Front-end Engineer",
  hiringOrganization: { "@type": "Organization", name: "Harborline Systems" },
  description: "<p>You will build the booking app.</p><ul><li>React</li></ul>",
};

function showPage(body: string, structuredData?: unknown) {
  document.body.innerHTML = body;
  if (structuredData) {
    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.textContent = JSON.stringify(structuredData);
    document.head.append(script);
  }
}

afterEach(() => {
  document.head.innerHTML = "";
  document.body.innerHTML = "";
});

describe("readPage", () => {
  it("recognizes an offer from the page's structured data", () => {
    showPage("<main><h1>Senior Front-end Engineer</h1></main>", jobPosting);

    const page = readPage();

    expect(page.url).toBe(document.location.href);
    expect(page.offer).toEqual({
      company: "Harborline Systems",
      title: "Senior Front-end Engineer",
    });
    expect(page.text).toContain("You will build the booking app.");
    expect(page.text).toContain("React");
    expect(page.text).not.toContain("<p>");
  });

  it("sends the main content and leaves the navigation out", () => {
    showPage(
      "<nav>Sign in</nav><main><p>We are hiring a designer.</p></main>",
    );

    const page = readPage();

    expect(page.offer).toBeUndefined();
    expect(page.text).toContain("We are hiring a designer.");
    expect(page.text).not.toContain("Sign in");
  });

  it("falls back to the whole page when it has no main content", () => {
    showPage("<div><p>We are hiring a designer.</p></div>");

    expect(readPage().text).toContain("We are hiring a designer.");
  });
});
