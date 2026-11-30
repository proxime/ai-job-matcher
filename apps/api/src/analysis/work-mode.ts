import type { Profile, WorkMode } from "@jm/shared";

export function describeOfficeRequirement(
  allowedModes: WorkMode[],
  workMode: string | null,
  profile: Profile,
): string | undefined {
  const requiresOffice =
    profile.preferences.remoteOnly &&
    allowedModes.length > 0 &&
    !allowedModes.includes("remote");
  if (!requiresOffice) {
    return undefined;
  }

  const offered = workMode ? `: ${workMode}` : "";
  return `You want remote work only, and this offer requires an office${offered}.`;
}
