import { WebConfig } from "@jm/shared";

async function loadConfig(): Promise<unknown> {
  if (import.meta.env.DEV) {
    return {
      apiUrl: import.meta.env.VITE_API_URL,
      userPoolId: import.meta.env.VITE_USER_POOL_ID,
      userPoolClientId: import.meta.env.VITE_USER_POOL_CLIENT_ID,
    };
  }
  const response = await fetch("/config.json");
  return response.json();
}

export const config = WebConfig.parse(await loadConfig());
