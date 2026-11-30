import { useNavigate } from "react-router";
import { useSignedInEmail, useSignOut } from "./queries.ts";

export function AccountCard() {
  const email = useSignedInEmail();
  const signOut = useSignOut();
  const navigate = useNavigate();

  return (
    <div className="glow-lavender flex flex-col gap-3 p-6.5">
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
        className="btn-secondary"
      >
        Sign out
      </button>
    </div>
  );
}
