import { ApiError, type Profile } from "@jm/shared";
import { api } from "../../lib/api-client.ts";

export async function getProfile(): Promise<Profile | null> {
  try {
    return await api.get("/profile");
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

export const saveProfile = (profile: Profile): Promise<Profile> =>
  api.put("/profile", { body: profile });
