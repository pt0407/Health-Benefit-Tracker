// The quiz shows rules-only matches at once. The AI health coverage check takes most
// of a minute, so those results are saved with `health_pending` (the profile they were
// made from) until the full results replace them.

// Only Texas has the AI health coverage check, so other states are complete right away.
export function withHealthPending(result, profile) {
  return profile.state === "TX" ? { ...result, health_pending: profile } : result;
}

// Whether `current` is still waiting on the check that was made for `profile`. False once
// the person retakes the quiz, so a late reply never replaces newer results.
export function isWaitingFor(current, profile) {
  return !!current?.health_pending && JSON.stringify(current.health_pending) === JSON.stringify(profile);
}

// Runs each profile's check once, however many times the page asks: leaving and coming
// back, or signing in, must not start (and pay for) a second AI call.
export function createHealthChecker(fetchFull) {
  const checks = new Map();
  return (profile) => {
    const key = JSON.stringify(profile);
    if (!checks.has(key)) {
      const check = Promise.resolve().then(() => fetchFull(profile));
      checks.set(key, check);
      check.catch(() => checks.delete(key)); // a failed check can be tried again
    }
    return checks.get(key);
  };
}
