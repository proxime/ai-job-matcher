import {
  AnalyzedPage,
  AnalyzeResult,
  ApiError,
  ApiErrorBody,
  type AnalyzeRequest,
} from "@jm/shared";
import { apiUrl } from "./config.ts";
import type { PageSnapshot } from "./page.ts";
import { clearSession, type Session } from "./session.ts";

async function call(session: Session, path: string, init?: RequestInit) {
  const response = await fetch(new URL(path, apiUrl), {
    ...init,
    headers: {
      authorization: `Bearer ${session.accessToken}`,
      "content-type": "application/json",
    },
  });

  if (response.status === 401) {
    await clearSession();
  }
  if (!response.ok) {
    const body = ApiErrorBody.safeParse(await response.json().catch(() => null));
    throw new ApiError(
      response.status,
      body.success ? body.data.code : "UNKNOWN",
    );
  }
  return response.json() as Promise<unknown>;
}

export async function findAnalyzedPage(
  session: Session,
  pageUrl: string,
): Promise<AnalyzedPage | null> {
  try {
    const query = new URLSearchParams({ url: pageUrl });
    return AnalyzedPage.parse(await call(session, `/analyzed-pages?${query}`));
  } catch (error) {
    if (error instanceof ApiError && [400, 404].includes(error.status)) {
      return null;
    }
    throw error;
  }
}

export async function analyzePage(
  session: Session,
  page: PageSnapshot,
): Promise<AnalyzeResult> {
  const request: AnalyzeRequest = {
    source: "extension",
    url: page.url,
    text: page.text,
  };
  return AnalyzeResult.parse(
    await call(session, "/analyze", {
      method: "POST",
      body: JSON.stringify(request),
    }),
  );
}
