import clsx from "clsx";
import { useNavigate } from "react-router";
import { button, glow } from "../../ui/styles.ts";
import { useSignedInEmail, useSignOut } from "./queries.ts";

export function AccountCard() {
  const email = useSignedInEmail();
  const signOut = useSignOut();
  const navigate = useNavigate();

  return (
    <div className={clsx(glow.lavender, "flex flex-col gap-3 p-6.5")}>
      <h2 className="font-display text-2xl">Account</h2>
      {email.data && (
        <p className="leading-[1.55] break-all text-jc-text-body">
          Signed in as {email.data}
        </p>
      )}
      <button
        type="button"
        disabled={signOut.isPending}
        onClick={() =>
          signOut.mutate(undefined, { onSuccess: () => navigate("/sign-in") })
        }
        className={button.secondary}
      >
        Sign out
      </button>
    </div>
  );
}
