import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { PDFDocument } from "pdf-lib";
import { blankPerson, factsFromDocuments, findProblems, leftToDo, startingAnswers } from "./answers.js";
import { fillApplication, planApplication, printable } from "./fill.js";
import L from "./layout.json" with { type: "json" };

const QUIZ = { state: "TX", has_children: true, children_ages: [4, 8], employment_status: "employed", citizenship: "citizen", is_pregnant: false, has_disability: false };
const start = (ids = ["snap_federal", "childrens_medicaid_tx"]) => startingAnswers(QUIZ, ids, { name: "Maria Lopez" });
const form = () => readFile(new URL("../../../public/forms/h1010-2026-10.pdf", import.meta.url));
const has = (ops, spot) => ops.some((o) => (o.at ?? o.box) === spot);

test("quiz answers become starting answers, and unasked questions stay blank", () => {
  const app = start();
  assert.equal(app.people.length, 3);
  assert.deepEqual(app.people.map((p) => p.health), ["", "children", "children"]);
  assert.equal(app.people[0].citizen, "yes");
  assert.equal(app.people[1].citizen, "");
  assert.equal(app.disability.anyone, ""); // the quiz asked about one person, the form asks about everyone
});

test("only answered questions are marked", () => {
  const ops = planApplication(start());
  assert.ok(has(ops, L.anyone.snap) && has(ops, L.anyone.children));
  assert.ok(!has(ops, L.anyone.pregnant));
  assert.ok(!has(ops, L.urgent.cash.yes) && !has(ops, L.urgent.cash.no));
  assert.ok(!has(ops, L.people[1].citizen.yes) && !has(ops, L.people[1].citizen.no));
});

test("a birth date goes in month, day, year order", () => {
  const app = start();
  app.people[0].birthDate = "1992-03-02";
  const digits = planApplication(app).filter((o) => L.contact.birthDate.includes(o.box)).map((o) => o.value).join("");
  assert.equal(digits, "03021992");
});

test("housing and quick-food questions are skipped without SNAP", () => {
  const app = start(["childrens_medicaid_tx"]);
  app.urgent.migrant = "no";
  app.housing.costs.rent = "900";
  const ops = planApplication(app);
  assert.ok(!has(ops, L.urgent.migrant.no) && !has(ops, L.housing.anyone.yes));
});

test("names are kept printable", () => {
  assert.equal(printable("José Nuñez"), "José Nuñez");
  assert.equal(printable("Nguyễn Đức"), "Nguyen Duc");
  assert.equal(printable("王"), null);
});

test("the health pages are included only for health coverage", async () => {
  const bytes = await form();
  const food = await fillApplication(bytes, start(["snap_federal"]));
  const both = await fillApplication(bytes, start());
  assert.deepEqual([food.pages, both.pages], [21, 26]);
  assert.equal((await PDFDocument.load(both.bytes)).getPageCount(), 26);
  assert.ok(leftToDo(start()).some((l) => l.includes("5-A")) && !leftToDo(start(["snap_federal"])).some((l) => l.includes("5-A")));
});

test("text that can't be printed is reported, not cut off", async () => {
  const app = start(["snap_federal"]);
  app.people[1] = blankPerson({ first: "王", last: "Li", snap: true });
  app.email = `${"a".repeat(200)}@example.com`;
  const { unprinted } = await fillApplication(await form(), app);
  assert.equal(unprinted.length, 2);
});

test("a broken attachment is reported and doesn't stop the form", async () => {
  const r = await fillApplication(await form(), start(["snap_federal"]), [{ kind: "pdf", name: "bad.pdf", bytes: new Uint8Array([1, 2]) }]);
  assert.deepEqual(r.notAttached, ["bad.pdf"]);
});

test("facts come from an ID and the newest pay stub", () => {
  const stub = (d, g) => ({ status: "read", text: `Pay date ${d} Gross pay $${g} Net pay 700.00` });
  const facts = factsFromDocuments({
    identity: [{ status: "read", text: "DL 123 DOB 03/02/1992 EXP 03/02/2030" }],
    income: [stub("11/27/2026", "850.00"), stub("12/11/2026", "1,875.00")],
  });
  assert.deepEqual(facts, { birthDate: "1992-03-02", pay: { amount: "1875.00", lastPaid: "2026-12" } });
});

test("problems cover only what the form can't do without", () => {
  const ids = findProblems(start()).map((p) => p.id);
  assert.deepEqual(ids, ["p1-first", "p1-last", "p2-first", "p2-last", "home-street", "home-city", "home-zip"]);
});
