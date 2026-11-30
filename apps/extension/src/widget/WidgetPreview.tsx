import { useId, useState } from "react";
import { sampleStates } from "./sample.ts";
import type { WidgetState } from "./types.ts";
import { Widget } from "./Widget.tsx";

const signedInStates = sampleStates.filter(
  (sample) => sample.name !== "signed-out",
);

interface WidgetPreviewProps {
  onClose: () => void;
  onDisconnect: () => void;
}

export function WidgetPreview({ onClose, onDisconnect }: WidgetPreviewProps) {
  const [stateName, setStateName] =
    useState<WidgetState["name"]>("offer-detected");
  const state = signedInStates.find((sample) => sample.name === stateName)!;
  const selectId = useId();

  return (
    <div className="flex min-h-dvh flex-col">
      <Widget
        state={state}
        onSignIn={() => {}}
        onAnalyze={() => setStateName("analyzing")}
        onClose={onClose}
      />
      <div className="flex items-center justify-between gap-2 bg-jc-bg-deep px-3 py-1 text-xs text-jc-text-muted">
        <button
          type="button"
          onClick={onDisconnect}
          className="cursor-pointer underline"
        >
          Disconnect
        </button>
        <span className="flex items-center gap-2">
          <label htmlFor={selectId}>Preview state</label>
          <select
            id={selectId}
            value={stateName}
            onChange={(event) =>
              setStateName(event.target.value as WidgetState["name"])
            }
            className="rounded-jc border border-jc-border bg-jc-surface px-1.5 py-0.5 text-jc-text"
          >
            {signedInStates.map((sample) => (
              <option key={sample.name} value={sample.name}>
                {sample.name}
              </option>
            ))}
          </select>
        </span>
      </div>
    </div>
  );
}
