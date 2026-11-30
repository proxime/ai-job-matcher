const ignoredKeys = ["logo", "image", "sameAs", "url", "identifier"];

export type JobPosting = Record<string, unknown>;

function isJobPosting(item: unknown): item is JobPosting {
  if (typeof item !== "object" || item === null) {
    return false;
  }
  const type = (item as JobPosting)["@type"];
  return [type].flat().includes("JobPosting");
}

export function findJobPosting(structuredData: string[]): JobPosting | undefined {
  const candidates = structuredData.flatMap((json) => {
    try {
      const items = [JSON.parse(json) as unknown].flat();
      const graphItems = items.flatMap((item) =>
        typeof item === "object" && item !== null && "@graph" in item
          ? [item["@graph"]].flat()
          : [],
      );
      return [...items, ...graphItems];
    } catch {
      return [];
    }
  });

  return candidates.find(isJobPosting);
}

export function describeJobPosting(
  posting: unknown,
  htmlToText: (html: string) => string,
  label = "",
): string[] {
  if (posting === null || posting === undefined) {
    return [];
  }
  if (typeof posting === "string") {
    const text = htmlToText(posting);
    return text ? [label ? `${label}: ${text}` : text] : [];
  }
  if (typeof posting !== "object") {
    return [`${label}: ${String(posting)}`];
  }
  if (Array.isArray(posting)) {
    return posting.flatMap((item) => describeJobPosting(item, htmlToText, label));
  }
  return Object.entries(posting)
    .filter(([key]) => !key.startsWith("@") && !ignoredKeys.includes(key))
    .flatMap(([key, child]) =>
      describeJobPosting(child, htmlToText, label ? `${label} ${key}` : key),
    );
}

export function composeOfferText(
  posting: JobPosting | undefined,
  pageText: string,
  htmlToText: (html: string) => string,
) {
  if (!posting) {
    return pageText;
  }
  return [
    "Structured data of the offer:",
    ...describeJobPosting(posting, htmlToText),
    "",
    "Text of the page:",
    pageText,
  ].join("\n");
}

export function tidyText(text: string) {
  return text
    .replace(/[^\S\n]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

const textOf = (value: unknown) =>
  typeof value === "string" && value.trim() ? value.trim() : undefined;

export function summarizeJobPosting(posting: JobPosting) {
  const organization = posting.hiringOrganization;
  const company =
    typeof organization === "object" && organization !== null
      ? textOf((organization as JobPosting).name)
      : textOf(organization);

  return { title: textOf(posting.title), company };
}
