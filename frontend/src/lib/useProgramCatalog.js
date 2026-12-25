import { useEffect, useState } from "react";
import { listPrograms } from "../api/benefitsApi.js";

let cache = null; // { byId } once loaded
let loading = null; // the request in flight, shared by every caller

function loadCatalog() {
  loading ??= listPrograms()
    .then((programs) => {
      cache = { byId: Object.fromEntries(programs.map((p) => [p.program_id, p])) };
      return cache;
    })
    .finally(() => { loading = null; });
  return loading;
}

// Called when the quiz opens. The free server sleeps when idle and takes about a minute
// to wake, so this wakes it while the person answers and has the catalog ready for results.
export function preloadProgramCatalog() {
  if (!cache) loadCatalog().catch(() => {}); // the results page asks again if this fails
}

export function useProgramCatalog() {
  const [state, setState] = useState(cache ? { status: "ready", byId: cache.byId } : { status: "loading", byId: {} });

  useEffect(() => {
    if (cache) return undefined;
    let cancelled = false;
    loadCatalog()
      .then(() => {
        if (!cancelled) setState({ status: "ready", byId: cache.byId });
      })
      .catch(() => {
        if (!cancelled) setState({ status: "error", byId: {} });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
