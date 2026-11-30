import { ApiError, ApiErrorBody } from "@jm/shared";
import createClient, {
  type ClientPathsWithMethod,
  type MaybeOptionalInit,
  type MethodResponse,
} from "openapi-fetch";
import type { paths } from "./api-schema.ts";
import { endExpiredSession, getAccessToken } from "./auth.ts";
import { config } from "./config.ts";

const client = createClient<paths>({
  baseUrl: config.apiUrl,
});

client.use({
  async onRequest({ request }) {
    const accessToken = await getAccessToken();
    if (accessToken) {
      request.headers.set("Authorization", `Bearer ${accessToken}`);
    }
    return request;
  },
});

type Client = typeof client;
type Method = "get" | "post" | "put" | "patch" | "delete";
type OptionalWhenEmpty<Options> = undefined extends Options
  ? [options?: Options]
  : [options: Options];

interface RawResult {
  data?: unknown;
  error?: unknown;
  response: Response;
}

const send = client.request as (
  method: Method,
  path: string,
  options?: unknown,
) => Promise<RawResult>;

function requestWith<SelectedMethod extends Method>(method: SelectedMethod) {
  return async <Path extends ClientPathsWithMethod<Client, SelectedMethod>>(
    path: Path,
    ...[options]: OptionalWhenEmpty<
      MaybeOptionalInit<paths[Path], SelectedMethod>
    >
  ): Promise<MethodResponse<Client, SelectedMethod, Path>> => {
    const { data, error, response } = await send(method, path, options);

    if (response.status === 401) {
      await endExpiredSession();
    }
    if (!response.ok) {
      const body = ApiErrorBody.safeParse(error);
      throw new ApiError(
        response.status,
        body.success ? body.data.code : "UNKNOWN",
      );
    }

    return data as MethodResponse<Client, SelectedMethod, Path>;
  };
}

export const api = {
  get: requestWith("get"),
  post: requestWith("post"),
  put: requestWith("put"),
  patch: requestWith("patch"),
  delete: requestWith("delete"),
};
