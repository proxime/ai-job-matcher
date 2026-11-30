import type { AnalyzeRequest, AnalyzeResult } from "@jm/shared";
import { api } from "../../lib/api-client.ts";

export const analyzeOffer = (
  request: AnalyzeRequest,
): Promise<AnalyzeResult> => api.post("/analyze", { body: request });
