import { z } from "zod";

export const ApiErrorCode = z.enum([
  "BAD_REQUEST",
  "UNAUTHORIZED",
  "NOT_FOUND",
  "INTERNAL_ERROR",
  "FETCH_BLOCKED",
  "NO_CONTENT",
  "PROFILE_REQUIRED",
  "LIMIT_REACHED",
  "RATE_LIMITED",
  "ANALYSIS_FAILED",
]);
export type ApiErrorCode = z.infer<typeof ApiErrorCode>;

export const ApiErrorBody = z.object({
  code: ApiErrorCode,
  message: z.string(),
});
export type ApiErrorBody = z.infer<typeof ApiErrorBody>;

export class ApiError extends Error {
  status: number;
  code: ApiErrorCode | "UNKNOWN";

  constructor(status: number, code: ApiErrorCode | "UNKNOWN") {
    super(`${status} ${code}`);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}
