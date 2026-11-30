import type { OfferStatus } from "@jm/shared";

export interface DetectedOffer {
  company?: string;
  title?: string;
  rate?: string;
  workMode?: string;
}

export interface SavedContract {
  number: number;
  status: OfferStatus;
}

export interface AppLinkTarget {
  label: string;
  appPath: string;
}

export type WidgetState =
  | { name: "signed-out" }
  | { name: "loading" }
  | { name: "offer-detected"; offer: DetectedOffer }
  | { name: "unknown-page" }
  | { name: "analyzing"; offer?: DetectedOffer }
  | { name: "ready"; offer: DetectedOffer; appPath: string }
  | {
      name: "already-analyzed";
      analyzedAt: string;
      contract?: SavedContract;
      appPath: string;
    }
  | { name: "not-an-offer" }
  | { name: "problem"; title: string; message: string; link?: AppLinkTarget };

export interface WidgetActions {
  onSignIn: () => void;
  onAnalyze: () => void;
  onRetry: () => void;
  onClose: () => void;
}
