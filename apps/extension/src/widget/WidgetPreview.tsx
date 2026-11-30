import { useId, useState } from "react";
import { sampleStates } from "./sample.ts";
import type { WidgetState } from "./types.ts";
import { Widget } from "./Widget.tsx";

export function WidgetPreview({ onClose }: { onClose: () => void }) {
  const [stateName, setStateName] = useState<WidgetState["name"]>("signed-out");
  const state = sampleStates.find((sample) => sample.name === stateName)!;
  const selectId = useId();

  return (
    <div className="flex min-h-dvh flex-col">
      <Widget
        state={state}
        onSignIn={() => setStateName("offer-detected")}
        onAnalyze={() => setStateName("analyzing")}
        onClose={onClose}
      />
      <div className="flex items-center justify-end gap-2 bg-jc-bg-deep px-3 py-1 text-xs text-jc-text-muted">
        <label htmlFor={selectId}>Preview state</label>
        <select
          id={selectId}
          value={stateName}
          onChange={(event) =>
            setStateName(event.target.value as WidgetState["name"])
          }
          className="rounded-jc border border-jc-border bg-jc-surface px-1.5 py-0.5 text-jc-text"
        >
          {sampleStates.map((sample) => (
            <option key={sample.name} value={sample.name}>
              {sample.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
