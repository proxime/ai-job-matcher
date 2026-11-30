import clsx from "clsx";
import { useEffect, useState, type ReactNode } from "react";
import { appLink } from "../config.ts";
import { formatContractNumber, formatDate, statusLabel } from "./labels.ts";
import type { DetectedOffer, WidgetActions, WidgetState } from "./types.ts";

const analysisSteps = [
  "Reading the offer",
  "Comparing with your profile",
  "Writing objectives",
];
const STEP_INTERVAL_MS = 1200;

interface WidgetProps extends WidgetActions {
  state: WidgetState;
}

export function Widget({ state, onClose, ...actions }: WidgetProps) {
  return (
    <main className="flex flex-1 flex-col gap-4 p-5">
      <div className="flex items-center justify-between">
        <p className="font-display text-xl italic">
          <span className="text-jc-pink">JOB</span>{" "}
          <span className="text-jc-teal">COAST</span>
        </p>
        <button
          type="button"
          aria-label="Close Job Coast"
          onClick={onClose}
          className="-mr-2 size-9 cursor-pointer rounded-full text-xl text-jc-text-muted hover:text-jc-text"
        >
          ×
        </button>
      </div>
      <WidgetBody state={state} {...actions} />
    </main>
  );
}

type WidgetBodyProps = Omit<WidgetProps, "onClose">;

function WidgetBody({ state, onSignIn, onAnalyze, onRetry }: WidgetBodyProps) {
  switch (state.name) {
    case "signed-out":
      return (
        <>
          <Message title="Sign in to analyze offers">
            The extension uses your profile to score every offer and saves
            contracts to your account.
          </Message>
          <Actions>
            <button type="button" onClick={onSignIn} className="btn-primary">
              Sign in
            </button>
            <p className="text-center text-[15px] text-jc-text-muted">
              No account?{" "}
              <a href={appLink("/sign-up")} target="_blank" rel="noreferrer">
                Create one
              </a>
            </p>
          </Actions>
        </>
      );

    case "loading":
      return (
        <p role="status" className="text-jc-text-muted">
          Checking this page…
        </p>
      );

    case "offer-detected":
      return (
        <>
          <p className="self-start rounded-full bg-jc-surface px-3 py-1.5 text-sm font-medium text-jc-teal">
            ● Job offer detected
          </p>
          <OfferSummary offer={state.offer} />
          <Actions>
            <button type="button" onClick={onAnalyze} className="btn-primary">
              Analyze this offer
            </button>
          </Actions>
        </>
      );

    case "unknown-page":
      return (
        <>
          <Message title="Is this a job offer?">
            We found no offer data on this page. Analyze it and we'll check
            whether it is an offer.
          </Message>
          <p className="text-[15px] text-jc-text-muted">
            Only this page's text is sent, and only when you click.
          </p>
          <Actions>
            <button type="button" onClick={onAnalyze} className="btn-primary">
              Analyze this page
            </button>
          </Actions>
        </>
      );

    case "analyzing":
      return <Analyzing offer={state.offer} />;

    case "ready":
      return (
        <>
          <Badge className="border-jc-teal text-jc-teal">✓</Badge>
          <Message title="Briefing ready">
            {[state.offer.company, state.offer.title]
              .filter(Boolean)
              .join(" · ") || "Your briefing is waiting in the app."}
          </Message>
          <Actions>
            <a
              href={appLink(state.appPath)}
              target="_blank"
              rel="noreferrer"
              className="btn-primary"
            >
              Open the briefing ↗
            </a>
          </Actions>
        </>
      );

    case "already-analyzed":
      return (
        <>
          <Message title="You analyzed this offer">
            On {formatDate(state.analyzedAt)}
            {state.contract &&
              `, saved as ${formatContractNumber(state.contract.number)} · ${statusLabel[state.contract.status]}`}
            .
          </Message>
          <Actions>
            <a
              href={appLink(state.appPath)}
              target="_blank"
              rel="noreferrer"
              className="btn-primary"
            >
              Open in the app ↗
            </a>
            <button type="button" onClick={onAnalyze} className="btn-secondary">
              Analyze again
            </button>
          </Actions>
        </>
      );

    case "not-an-offer":
      return (
        <>
          <Badge className="border-jc-lavender text-jc-lavender">?</Badge>
          <Message title="This page doesn't look like a job offer">
            Open a single offer on the job board, not the search results, and
            try again.
          </Message>
          <Actions>
            <a
              href={appLink("/analyze")}
              target="_blank"
              rel="noreferrer"
              className="btn-secondary"
            >
              Paste the text in the app
            </a>
          </Actions>
        </>
      );

    case "problem":
      return (
        <>
          <Message title={state.title}>{state.message}</Message>
          <Actions>
            {state.link && (
              <a
                href={appLink(state.link.appPath)}
                target="_blank"
                rel="noreferrer"
                className="btn-primary"
              >
                {state.link.label}
              </a>
            )}
            <button type="button" onClick={onRetry} className="btn-secondary">
              Try again
            </button>
          </Actions>
        </>
      );
  }
}

function Message({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2.5">
      <h1 className="font-display text-[26px] leading-[1.1]">{title}</h1>
      <p className="leading-normal text-jc-text-body">{children}</p>
    </div>
  );
}

function Actions({ children }: { children: ReactNode }) {
  return <div className="mt-auto flex flex-col gap-2">{children}</div>;
}

function Badge({ className, children }: { className: string; children: string }) {
  return (
    <p
      aria-hidden="true"
      className={clsx(
        "flex size-12 items-center justify-center rounded-full border-2 bg-jc-surface text-2xl",
        className,
      )}
    >
      {children}
    </p>
  );
}

function OfferSummary({ offer }: { offer: DetectedOffer }) {
  const facts = [
    { term: "Payout", value: offer.rate },
    { term: "Mode", value: offer.workMode },
  ].filter((fact) => fact.value);

  return (
    <>
      <div>
        {offer.company && <p className="text-jc-text-muted">{offer.company}</p>}
        <h1 className="mt-1 font-display text-[26px] leading-[1.1]">
          {offer.title ?? "A job offer on this page"}
        </h1>
      </div>
      {facts.length > 0 && (
        <dl className="grid grid-cols-2 gap-3">
          {facts.map(({ term, value }) => (
            <div key={term}>
              <dt className="text-sm text-jc-text-muted">{term}</dt>
              <dd className="mt-1 font-bold">{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </>
  );
}

function Analyzing({ offer }: { offer?: DetectedOffer }) {
  const [activeStep, setActiveStep] = useState(0);
  const lastStep = analysisSteps.length - 1;
  const caption = [offer?.company, offer?.title].filter(Boolean).join(" · ");

  useEffect(() => {
    const timer = setInterval(
      () => setActiveStep((current) => Math.min(current + 1, lastStep)),
      STEP_INTERVAL_MS,
    );
    return () => clearInterval(timer);
  }, [lastStep]);

  return (
    <>
      <div role="status" className="flex flex-col gap-4">
        <h1 className="font-display text-[26px] leading-[1.1]">
          Compiling the briefing…
        </h1>
        <div
          aria-hidden="true"
          className="h-2 overflow-hidden rounded-full bg-jc-line"
        >
          <div
            className="h-full bg-jc-pink transition-[width] duration-500 motion-reduce:transition-none"
            style={{
              width: `${((activeStep + 0.5) / analysisSteps.length) * 100}%`,
            }}
          />
        </div>
        <ol className="flex flex-col gap-2.5 leading-normal">
          {analysisSteps.map((step, index) => (
            <li
              key={step}
              aria-current={index === activeStep ? "step" : undefined}
              className={clsx({
                "text-jc-teal": index < activeStep,
                "text-jc-text-muted": index > activeStep,
              })}
            >
              <span aria-hidden="true">
                {index < activeStep ? "✓ " : index === activeStep ? "● " : "○ "}
              </span>
              {step}
            </li>
          ))}
        </ol>
      </div>
      {caption && (
        <p className="mt-auto text-[15px] text-jc-text-muted">{caption}</p>
      )}
    </>
  );
}
