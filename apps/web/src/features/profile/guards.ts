import { redirect } from "react-router";
import { toast } from "sonner";
import { queryClient } from "../../app/query-client.ts";
import { isSignedIn } from "../../lib/auth.ts";
import { profileQuery } from "./queries.ts";

export async function requireProfile() {
  if (!(await isSignedIn())) {
    return null;
  }

  const profile = await queryClient
    .ensureQueryData(profileQuery)
    .catch(() => undefined);

  if (profile === null) {
    toast.info("Fill in your profile first. Every offer is compared with it.");
    return redirect("/profile");
  }
  return null;
}
