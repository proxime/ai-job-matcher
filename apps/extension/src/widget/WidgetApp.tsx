import {
  QueryClient,
  QueryClientProvider,
  useMutation,
  useQuery,
} from "@tanstack/react-query";
import { browser } from "wxt/browser";
import { analyzePage, findAnalyzedPage } from "../api.ts";
import { appLink } from "../config.ts";
import {
  READ_PAGE,
  type ReadPageMessage,
  type ReadPageReply,
} from "../messages.ts";
import type { Session } from "../session.ts";
import { useSession } from "./useSession.ts";
import { Widget } from "./Widget.tsx";
import {
  widgetStateFrom,
  type PageAnalysis,
  type PageStatus,
} from "./widget-state.ts";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
});

const openSignIn = () => {
  window.open(
    appLink("/connect-extension"),
    "job-coast-connect",
    "popup,width=480,height=760",
  );
};

async function requestPage(): Promise<ReadPageReply> {
  const request: ReadPageMessage = { type: READ_PAGE };
  return browser.runtime.sendMessage(request);
}

interface WidgetAppProps {
  onClose: () => void;
}

export function WidgetApp({ onClose }: WidgetAppProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <div className="flex min-h-dvh flex-col">
        <WidgetForSession onClose={onClose} />
      </div>
    </QueryClientProvider>
  );
}

function WidgetForSession({ onClose }: WidgetAppProps) {
  const session = useSession();

  if (session === "loading") {
    return null;
  }
  if (session === "signed-out") {
    return (
      <Widget
        state={{ name: "signed-out" }}
        onSignIn={openSignIn}
        onAnalyze={openSignIn}
        onRetry={openSignIn}
        onClose={onClose}
      />
    );
  }
  return <SignedInWidget session={session} onClose={onClose} />;
}

interface SignedInWidgetProps extends WidgetAppProps {
  session: Session;
}

function SignedInWidget({ session, onClose }: SignedInWidgetProps) {
  const pageStatus = useQuery({
    queryKey: ["page-status"],
    queryFn: async (): Promise<PageStatus> => {
      const page = await requestPage();
      return {
        page,
        analyzed: page ? await findAnalyzedPage(session, page.url) : null,
      };
    },
  });

  const analysis = useMutation({
    mutationFn: async (): Promise<PageAnalysis> => {
      const page = await requestPage();
      if (!page) {
        throw new Error("The page could not be read.");
      }
      return { page, result: await analyzePage(session, page) };
    },
  });

  return (
    <Widget
      state={widgetStateFrom(pageStatus, analysis)}
      onSignIn={openSignIn}
      onAnalyze={() => analysis.mutate()}
      onRetry={() => {
        analysis.reset();
        void pageStatus.refetch();
      }}
      onClose={onClose}
    />
  );
}
