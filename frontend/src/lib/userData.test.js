import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { SCOPE, addTrackerEntry, adoptAccountData, getAnswers, getTracker } from "./userData.js";

const OLD = "someone@example.com";
let data;
let full;
beforeEach(() => {
  data = new Map();
  full = false;
  globalThis.localStorage = {
    get length() { return data.size; },
    key: (i) => [...data.keys()][i] ?? null,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => { if (full) throw new Error("QuotaExceededError"); data.set(k, v); },
    removeItem: (k) => data.delete(k),
  };
});
const put = (key, value, savedAt) => data.set(`civis:${key}`, JSON.stringify({ v: 1, savedAt, data: value }));
const entry = (id, updatedAt, notes = "") => ({ id, name: id, documents: [], notes, updatedAt });

test("tracks a program without an account, once", () => {
  assert.equal(addTrackerEntry(SCOPE, { program_id: "snap_federal", program: "SNAP" }).added, true);
  assert.equal(addTrackerEntry(SCOPE, { program_id: "snap_federal", program: "SNAP" }).added, false);
  assert.deepEqual(getTracker(SCOPE).map((e) => e.id), ["snap_federal"]);
});

test("moves a tracker saved under the old demo sign in", () => {
  put(`tracker:${OLD}`, [entry("snap", "2026-12-01", "called"), entry("wic", "2026-12-01")], "2026-12-01");
  put("session", { email: OLD }, "2026-12-01");
  adoptAccountData();
  assert.deepEqual(getTracker(SCOPE).map((e) => e.id), ["snap", "wic"]);
  assert.equal(getTracker(SCOPE)[0].notes, "called");
  assert.deepEqual([...data.keys()], [`civis:tracker:${SCOPE}`]);
  adoptAccountData();
  assert.equal(getTracker(SCOPE).length, 2);
});

test("merges trackers, keeping the copy changed last", () => {
  put(`tracker:${SCOPE}`, [entry("snap", "2026-12-20", "new")], "2026-12-20");
  put(`tracker:${OLD}`, [entry("snap", "2026-12-01", "old"), entry("wic", "2026-12-01")], "2026-12-21");
  adoptAccountData();
  assert.deepEqual(getTracker(SCOPE).map((e) => [e.id, e.notes]), [["snap", "new"], ["wic", ""]]);
});

test("keeps whichever quiz answers are newer", () => {
  put(`answers:${OLD}`, { answers: { age: 30 }, complete: true }, "2026-12-01");
  put(`answers:${SCOPE}`, { answers: { age: 40 }, complete: true }, "2026-12-20");
  adoptAccountData();
  assert.equal(getAnswers(SCOPE).answers.age, 40);
  put(`answers:${OLD}`, { answers: { age: 50 }, complete: true }, "2099-01-01");
  adoptAccountData();
  assert.equal(getAnswers(SCOPE).answers.age, 50);
});

test("keeps the old copy when storage is full", () => {
  put(`tracker:${OLD}`, [entry("snap", "2026-12-01")], "2026-12-01");
  full = true;
  adoptAccountData();
  assert.ok(data.has(`civis:tracker:${OLD}`));
});
