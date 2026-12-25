import assert from "node:assert/strict";
import { test } from "node:test";
import { groupByCategory, sortPrograms, topPicks } from "./groupMatches.js";

const p = (program, category, confidence, monthly_value_usd = 0) => ({ program, category, confidence, monthly_value_usd });
const LIST = [
  p("Unemployment", "employment", "low", 2236),
  p("SNAP", "nutrition", "medium", 349),
  p("Medicaid", "health", "high"),
  p("TANF", "cash", "high", 338),
  p("WIC", "nutrition", "high", 50),
  p("Mystery", "unlisted", "medium"),
];
const names = (list) => list.map((x) => x.program);

test("top picks are the strongest valued matches, never a weak one or health coverage", () => {
  assert.deepEqual(names(topPicks(LIST)), ["TANF", "WIC", "SNAP"]);
  assert.deepEqual(names(topPicks(LIST, 1)), ["TANF"]);
});

test("every match is in exactly one group, strongest first", () => {
  const groups = groupByCategory(LIST);
  assert.deepEqual(groups.map((g) => g.category), ["nutrition", "health", "cash", "employment", "other"]);
  assert.deepEqual(names(groups[0].programs), ["WIC", "SNAP"]);
  assert.deepEqual(names(groups.flatMap((g) => g.programs)).sort(), names(LIST).sort());
});

test("late health matches change neither the picks nor the order of the groups", () => {
  const early = LIST.filter((x) => x.category !== "health");
  const order = (list) => groupByCategory(list, { keepHealth: true }).map((g) => g.category);
  assert.deepEqual(order(early), order(LIST));
  assert.deepEqual(topPicks(early), topPicks(LIST));
});

test("programs without a dollar value sort last in both value orders", () => {
  assert.deepEqual(names(sortPrograms(LIST, "value-desc")).slice(0, 2), ["Unemployment", "SNAP"]);
  assert.deepEqual(names(sortPrograms(LIST, "value-asc")).slice(0, 2), ["WIC", "TANF"]);
});
