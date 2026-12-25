import assert from "node:assert/strict";
import { test } from "node:test";
import { createHealthChecker, isWaitingFor, withHealthPending } from "./healthCheck.js";

const TX = { state: "TX", household_size: 4 };
const quick = { matched_programs: [], program_count: 0 };

test("Texas results wait for the health coverage check, other states are complete", () => {
  assert.deepEqual(withHealthPending(quick, TX), { ...quick, health_pending: TX });
  assert.deepEqual(withHealthPending(quick, { ...TX, state: "CA" }), quick);
});

test("a late check never replaces results from a newer quiz", () => {
  assert.equal(isWaitingFor(withHealthPending(quick, TX), { ...TX }), true);
  assert.equal(isWaitingFor(withHealthPending(quick, { ...TX, household_size: 2 }), TX), false);
  assert.equal(isWaitingFor(quick, TX), false);
  assert.equal(isWaitingFor(undefined, TX), false);
});

test("the same profile is checked once, and again only after a failure", async () => {
  let calls = 0;
  let fail = true;
  const check = createHealthChecker(async () => {
    calls += 1;
    if (fail) throw new Error("offline");
    return "full";
  });
  await assert.rejects(Promise.all([check(TX), check({ ...TX })]));
  assert.equal(calls, 1);
  fail = false;
  assert.equal(await check(TX), "full");
  assert.equal(await check(TX), "full");
  assert.equal(calls, 2);
  await check({ ...TX, household_size: 2 });
  assert.equal(calls, 3);
});
