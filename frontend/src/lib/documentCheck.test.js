import assert from "node:assert/strict";
import test from "node:test";
import { adviceForSet, canCheck, checkDocument, findDates } from "./documentCheck.js";
import { DOCUMENT_KINDS } from "./documents.js";

const today = new Date(2026, 11, 24);
const STUB = (date) => `ACME GROCERY LLC  Employee: Maria Lopez  Pay period 11/16/2026 to ${date} Pay date ${date}
  Gross pay 875.00  Federal withholding 60.10  Net pay 742.31  YTD 18,250.00`;
const ID = (exp) => `TEXAS DRIVER LICENSE  Department of Public Safety 4d DL 12345678 LOPEZ MARIA DOB 03/02/1992 4b Exp ${exp} Sex F Hgt 5-04`;

test("a recent pay stub passes", () => {
  const r = checkDocument("income", { text: STUB("12/11/2026") }, { today, name: "Maria López" });
  assert.equal(r.status, "good");
  assert.ok(r.facts.includes("Newest date: Dec 11, 2026"));
  assert.ok(r.facts.includes("Your last name is on it"));
});

test("an old pay stub is flagged with its date", () => {
  const r = checkDocument("income", { text: STUB("08/14/2026").replace("11/16/2026", "08/01/2026") }, { today });
  assert.equal(r.status, "look");
  assert.match(r.problems[0], /Aug 14, 2026/);
});

test("an expired ID is flagged, a current one passes", () => {
  assert.match(checkDocument("identity", { text: ID("03/02/2025") }, { today }).problems[0], /expired on Mar 2, 2025/);
  assert.equal(checkDocument("identity", { text: ID("03/02/2030") }, { today }).status, "good");
  assert.equal(checkDocument("identity", { text: ID("12/24/2026") }, { today }).status, "good"); // still valid today
});

test("the wrong paper is named", () => {
  const bill = "Lone Star Electric  Service address 12 Oak St  Meter 4471  kWh used 812  Amount due 143.20  Due date 01/05/2027 for Lopez";
  assert.match(checkDocument("income", { text: bill }, { today }).problems[0], /utility bill/);
  assert.equal(checkDocument("utility", { text: bill }, { today }).status, "good");
  assert.equal(checkDocument("residence", { text: bill }, { today }).status, "good");
});

test("blurry photos and missing names are flagged", () => {
  assert.equal(checkDocument("income", { text: "~ l" }, { today }).status, "unreadable");
  assert.equal(checkDocument("income", { text: STUB("12/11/2026"), confidence: 20 }, { today }).status, "unreadable");
  assert.match(checkDocument("income", { text: STUB("12/11/2026") }, { today, name: "Sam Reed" }).problems[0], /last name/);
});

test("dates in several formats", () => {
  const got = findDates("Dec 1, 2026 and 2026-11-30 and 11/29/26 and 13/45/2026").map((d) => d.date.toDateString());
  assert.deepEqual(got, ["Tue Dec 01 2026", "Mon Nov 30 2026", "Sun Nov 29 2026"]);
});

test("one pay stub asks for a second", () => {
  const r = checkDocument("income", { text: STUB("12/11/2026") }, { today });
  assert.match(adviceForSet("income", [r]), /one more pay stub/);
  assert.equal(adviceForSet("income", [r, r]), null);
});

test("every kind with rules is a real checklist kind", () => {
  const checkable = DOCUMENT_KINDS.filter((k) => canCheck(k.id));
  assert.equal(checkable.length, 16);
  assert.ok(checkable.every((k) => !k.info));
});
