import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { Link } from "react-router";
import { AuthLayout } from "../features/auth/AuthLayout.tsx";
import { connectExtension } from "../features/extension/connect.ts";

const CLOSE_DELAY_MS = 1500;

export function ConnectExtensionPage() {
  const connection = useQuery({
    queryKey: ["extension-connection"],
    queryFn: connectExtension,
    retry: false,
    gcTime: 0,
  });
  const connected = connection.data === true;

  useEffect(() => {
    if (!connected) {
      return;
    }
    const timer = setTimeout(() => window.close(), CLOSE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [connected]);

  return (
    <AuthLayout
      title="Browser extension"
      footer={<Link to="/contracts">Open your contracts</Link>}
    >
      {connection.isPending && (
        <p role="status" className="text-jc-text-body">
          Connecting the extension…
        </p>
      )}
      {connected && (
        <p role="status" className="text-jc-text-body">
          <strong className="text-jc-teal">Extension connected.</strong> You
          can close this window and go back to the offer.
        </p>
      )}
      {connection.isSuccess && !connected && (
        <>
          <p role="alert" className="text-jc-text-body">
            We couldn't reach the Job Coast extension in this browser. Check
            that it is installed and turned on, then try again.
          </p>
          <button
            type="button"
            onClick={() => connection.refetch()}
            className="btn-secondary"
          >
            Try again
          </button>
        </>
      )}
    </AuthLayout>
  );
}
