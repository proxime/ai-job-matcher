import { useSyncExternalStore } from "react";
import { onSessionChange, readSession, type Session } from "../session.ts";

type SessionState = Session | "signed-out" | "loading";

let current: SessionState = "loading";
const listeners = new Set<() => void>();

async function refresh() {
  current = (await readSession()) ?? "signed-out";
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const stopWatching = onSessionChange(() => void refresh());
  void refresh();

  return () => {
    listeners.delete(listener);
    stopWatching();
  };
}

export function useSession() {
  return useSyncExternalStore(subscribe, () => current);
}
