import type { OfferDraft } from "./types.ts";

interface OriginalAdProps {
  offer: Pick<OfferDraft, "source" | "url" | "rawText">;
}

export function OriginalAd({ offer }: OriginalAdProps) {
  const pastedText = offer.source === "paste" ? offer.rawText : undefined;

  return (
    <>
      {offer.url && (
        <a
          href={offer.url}
          target="_blank"
          rel="noreferrer"
          className="flex min-h-13 items-center gap-3 rounded-jc bg-jc-surface px-4.5 font-medium text-jc-text no-underline hover:bg-jc-surface-active hover:text-jc-text"
        >
          <span className="shrink-0">Job ad</span>
          <span className="min-w-0 flex-1 truncate text-[15px] font-normal text-jc-text-muted">
            {offer.url.replace(/^https?:\/\/(www\.)?/, "")}
          </span>
          <span aria-hidden="true">↗</span>
        </a>
      )}

      {pastedText && (
        <details className="rounded-jc bg-jc-surface px-4.5">
          <summary className="flex min-h-13 cursor-pointer items-center font-medium">
            Pasted job ad
          </summary>
          <p className="pb-4.5 leading-[1.55] whitespace-pre-line text-jc-text-body">
            {pastedText}
          </p>
        </details>
      )}
    </>
  );
}
