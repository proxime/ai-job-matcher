import { appLink } from "../config.ts";
import { clearSession } from "../session.ts";
import { useSession } from "./useSession.ts";
import { Widget } from "./Widget.tsx";
import { WidgetPreview } from "./WidgetPreview.tsx";

const openSignIn = () => {
  window.open(
    appLink("/connect-extension"),
    "job-coast-connect",
    "popup,width=480,height=760",
  );
};

export function WidgetApp({ onClose }: { onClose: () => void }) {
  const session = useSession();

  if (session === "loading") {
    return null;
  }

  if (session === "signed-out") {
    return (
      <div className="flex min-h-dvh flex-col">
        <Widget
          state={{ name: "signed-out" }}
          onSignIn={openSignIn}
          onAnalyze={() => {}}
          onClose={onClose}
        />
      </div>
    );
  }

  return <WidgetPreview onClose={onClose} onDisconnect={clearSession} />;
}
