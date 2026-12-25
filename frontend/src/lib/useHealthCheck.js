import { useCallback, useEffect, useState } from "react";
import { matchBenefits } from "../api/benefitsApi.js";
import { createHealthChecker, isWaitingFor } from "./healthCheck.js";
import { getResults, saveResults } from "./userData.js";

const checkHealth = createHealthChecker((profile) => matchBenefits(profile));

const load = (scope) => {
  const result = getResults(scope)?.result;
  return { scope, result, health: result?.health_pending ? "checking" : "idle" };
};

// Saved results for this person, upgraded in place when the health coverage check is done.
// health: "idle" (nothing pending) | "checking" | "done" | "error"
export function useHealthCheck(scope) {
  const [state, setState] = useState(() => load(scope));
  const [attempt, setAttempt] = useState(0);
  if (state.scope !== scope) setState(load(scope)); // signed in or out

  useEffect(() => {
    const profile = getResults(scope)?.result?.health_pending;
    if (!profile) return undefined;
    let cancelled = false;
    checkHealth(profile)
      .then((full) => {
        if (cancelled || !isWaitingFor(getResults(scope)?.result, profile)) return;
        saveResults(scope, full);
        setState({ scope, result: full, health: "done" });
      })
      .catch(() => {
        if (!cancelled) setState((s) => ({ ...s, health: "error" }));
      });
    return () => {
      cancelled = true;
    };
  }, [scope, attempt]);

  const retryHealth = useCallback(() => {
    setState((s) => ({ ...s, health: "checking" }));
    setAttempt((n) => n + 1);
  }, []);

  return { result: state.result, health: state.health, retryHealth };
}
