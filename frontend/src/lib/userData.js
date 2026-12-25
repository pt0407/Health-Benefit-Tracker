// Everything Civis keeps in this browser: saved quiz answers, the latest results,
// and the application tracker.
// Pure functions over storage.js, so they can be tested without a browser.
import { listKeys, readEntry, readJSON, writeJSON, removeKey } from "./storage.js";

export const STATUSES = ["Not started", "Preparing", "Submitted", "Under review", "Approved", "Denied"];

// Whose data to use. There are no accounts, so each browser has one set, under the name
// it has always had for people who never signed in.
export const SCOPE = "guest";

export function todayISO(now = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

// ---- Quiz answers and results ----

export function getAnswers(scope) {
  const e = readEntry(`answers:${scope}`);
  return e ? { answers: e.data.answers, complete: !!e.data.complete, savedAt: e.savedAt } : null;
}
export function saveAnswers(scope, answers, { complete = false } = {}) {
  return writeJSON(`answers:${scope}`, { answers, complete });
}
export function clearAnswers(scope) {
  removeKey(`answers:${scope}`);
}
// Results saved before the backend stopped sending these two notices still hold
// them, and Matches shows saved results without asking the backend again.
const RETIRED_WARNINGS = new Set([
  "Health coverage programs couldn't be checked automatically. See HealthCare.gov for a full review.",
  "Health coverage programs weren't checked automatically. See HealthCare.gov for a full review.",
]);

export function getResults(scope) {
  const e = readEntry(`results:${scope}`);
  if (!e) return null;
  const warnings = Array.isArray(e.data?.warnings)
    ? e.data.warnings.filter((w) => !RETIRED_WARNINGS.has(w))
    : e.data?.warnings;
  return { result: { ...e.data, warnings }, savedAt: e.savedAt };
}
export function saveResults(scope, result) {
  return writeJSON(`results:${scope}`, result);
}

// ---- Combined document checklist: { [kind id]: true } ----

export function getDocumentsReady(scope) {
  return readJSON(`documents:${scope}`, {}) ?? {};
}
export function saveDocumentsReady(scope, ready) {
  return writeJSON(`documents:${scope}`, ready);
}

// ---- Tracker ----

const trackerKey = (scope) => `tracker:${scope}`;
const slug = (s) => String(s ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function entryKeyFor(program) {
  return program.program_id || slug(program.program);
}

export function getTracker(scope) {
  const data = readJSON(trackerKey(scope), []);
  return Array.isArray(data) ? data : [];
}
export function saveTracker(scope, entries) {
  return writeJSON(trackerKey(scope), entries);
}

function documentsFor(program) {
  const raw = program.documents?.length
    ? program.documents
    : (program.next_steps || []).flatMap((s) => s.documents || []);
  return [...new Set(raw)].map((label) => ({ label, done: false }));
}

// Adds one entry per program. Applying twice never duplicates.
export function addTrackerEntry(scope, program, now = new Date()) {
  const entries = getTracker(scope);
  const id = entryKeyFor(program);
  const existing = entries.find((e) => e.id === id);
  if (existing) return { entries, entry: existing, added: false };
  const entry = {
    id,
    name: program.program,
    category: program.category ?? "other",
    level: program.level ?? "unknown",
    monthlyValue: program.monthly_value_usd ?? 0,
    applicationUrl: program.application_url ?? null,
    status: "Submitted",
    dateApplied: todayISO(now),
    confirmationNumber: "",
    notes: "",
    documents: documentsFor(program),
    addedAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };
  const next = [...entries, entry];
  saveTracker(scope, next);
  return { entries: next, entry, added: true };
}

export function updateTrackerEntry(scope, id, patch, now = new Date()) {
  const next = getTracker(scope).map((e) => (e.id === id ? { ...e, ...patch, updatedAt: now.toISOString() } : e));
  saveTracker(scope, next);
  return next;
}

export function removeTrackerEntry(scope, id) {
  const next = getTracker(scope).filter((e) => e.id !== id);
  saveTracker(scope, next);
  return next;
}

// ---- Data from the old demo sign in ----

// Civis used to have a demo sign in that saved under an email instead of SCOPE. Moves
// anything found there into SCOPE, so nobody loses a tracker. Runs once at startup, and
// does nothing when there is no such data.
export function adoptAccountData() {
  for (const key of listKeys()) {
    const [, kind, owner] = /^(answers|results|documents|tracker):(.+)$/.exec(key) ?? [];
    if (!kind || owner === SCOPE) continue;
    const old = readEntry(key);
    if (!old) continue;
    const target = `${kind}:${SCOPE}`;
    const mine = readEntry(target);
    let moved = true;
    if (kind === "tracker") moved = saveTracker(SCOPE, mergeTrackers(getTracker(SCOPE), getTracker(owner)));
    else if (!mine || old.savedAt > mine.savedAt) moved = writeJSON(target, old.data);
    if (moved) removeKey(key); // when storage is full the old copy stays for next time
  }
  removeKey("session");
  removeKey("pending-apply");
}

// One entry per program: the copy changed last wins.
function mergeTrackers(a, b) {
  const byId = new Map(a.map((e) => [e.id, e]));
  for (const e of b) {
    const other = byId.get(e.id);
    if (!other || e.updatedAt > other.updatedAt) byId.set(e.id, e);
  }
  return [...byId.values()];
}
