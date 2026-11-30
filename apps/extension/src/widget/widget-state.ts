import { ApiError, type AnalyzedPage, type AnalyzeResult } from "@jm/shared";
import type { PageSnapshot } from "../page.ts";
import type { WidgetState } from "./types.ts";

export interface PageStatus {
  page: PageSnapshot | undefined;
  analyzed: AnalyzedPage | null;
}

export interface PageAnalysis {
  page: PageSnapshot;
  result: AnalyzeResult;
}

interface Loadable<Data> {
  isPending: boolean;
  error: unknown;
  data: Data | undefined;
}

const unreadablePage: WidgetState = {
  name: "problem",
  title: "We can't read this page",
  message: "Reload the page and click the extension icon again.",
};

function problemFrom(error: unknown): WidgetState {
  const code = error instanceof ApiError ? error.code : "UNKNOWN";

  if (code === "PROFILE_REQUIRED") {
    return {
      name: "problem",
      title: "Complete your profile first",
      message: "Every offer is compared with your profile.",
      link: { label: "Open your profile ↗", appPath: "/profile" },
    };
  }
  if (code === "RATE_LIMITED") {
    return {
      name: "problem",
      title: "A bit too fast",
      message: "You can run five analyses a minute. Wait a moment.",
    };
  }
  if (code === "LIMIT_REACHED") {
    return {
      name: "problem",
      title: "Daily limit reached",
      message:
        "You have used all of today's analyses. The limit resets at midnight UTC.",
    };
  }
  return {
    name: "problem",
    title: "Something went wrong",
    message: "The analysis didn't finish. Try again in a moment.",
  };
}

export function widgetStateFrom(
  pageStatus: Loadable<PageStatus>,
  analysis: Loadable<PageAnalysis>,
): WidgetState {
  if (analysis.isPending) {
    return { name: "analyzing", offer: pageStatus.data?.page?.offer };
  }
  if (analysis.error) {
    return problemFrom(analysis.error);
  }
  if (analysis.data) {
    const { result } = analysis.data;
    return result.isJobOffer
      ? {
          name: "ready",
          offer: { company: result.draft.company, title: result.draft.title },
          appPath: result.draftId
            ? `/analyze/drafts/${result.draftId}`
            : "/analyze",
        }
      : { name: "not-an-offer" };
  }

  if (pageStatus.isPending) {
    return { name: "loading" };
  }
  if (pageStatus.error) {
    return problemFrom(pageStatus.error);
  }

  const { page, analyzed } = pageStatus.data ?? { page: undefined, analyzed: null };
  if (!page) {
    return unreadablePage;
  }
  if (analyzed) {
    return {
      name: "already-analyzed",
      analyzedAt: analyzed.analyzedAt,
      contract: analyzed.contract,
      appPath: analyzed.contract
        ? `/contracts/${analyzed.contract.id}`
        : `/analyze/drafts/${analyzed.draftId}`,
    };
  }
  return page.offer
    ? { name: "offer-detected", offer: page.offer }
    : { name: "unknown-page" };
}
