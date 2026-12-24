import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { buildChecklist, kindsFor, readyPrograms } from "./documents.js";

const records = ["federal", "texas"].flatMap((f) =>
  JSON.parse(readFileSync(new URL(`../../../data/programs/${f}_programs.json`, import.meta.url), "utf8")));
const asMatch = (id) => {
  const r = records.find((x) => x.program_id === id);
  return { program_id: id, program: r.name, documents: r.documents_needed };
};

test("every document wording in the records has a kind", () => {
  const missing = records.flatMap((r) => r.documents_needed).filter((w) => !kindsFor(w).length);
  assert.deepEqual(missing, []);
});

test("one pay stub item covers every program that asks for income", () => {
  const list = buildChecklist(["snap_federal", "chip_tx", "wic_federal", "tanf_tx"].map(asMatch));
  const income = list.papers.find((k) => k.id === "income");
  assert.equal(income.asks.length, 4);
  assert.equal(list.papers.filter((k) => k.id === "income").length, 1);
});

test("programs without a published list are kept apart", () => {
  const list = buildChecklist([asMatch("snap_federal"), asMatch("summer_meals_federal")]);
  assert.deepEqual(list.withoutList.map((p) => p.program_id), ["summer_meals_federal"]);
  assert.deepEqual(list.withList.map((p) => p.program_id), ["snap_federal"]);
});

test("a program is ready once its always-needed papers are ticked", () => {
  const list = buildChecklist([asMatch("chip_perinatal_tx"), asMatch("snap_federal")]);
  assert.deepEqual(readyPrograms(list, {}), []);
  // Expense papers are only needed "if claimed".
  assert.deepEqual(readyPrograms(list, { income: true }).map((p) => p.program_id), ["chip_perinatal_tx"]);
});
