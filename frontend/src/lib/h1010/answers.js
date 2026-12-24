// The answers for the Texas application. They hold names, birth dates and addresses, so
// like added files they live only in this tab's memory and are never saved or sent.
import { useSyncExternalStore } from "react";
import { findDates } from "../documentCheck.js";

export const blankPerson = (over = {}) => ({
  first: "", middle: "", last: "", birthDate: "", relationship: "", marital: "", school: "", fullTime: "", citizen: "", snap: false, health: "", ...over,
});
export const blankJob = (over = {}) => ({
  who: "", employer: "", hours: "", amount: "", howOften: "", startDate: "", lastPaid: "", current: "", selfEmployed: "", ...over,
});

// What anyone on the form is applying for decides which parts of it apply.
export const wantsHealth = (app) => app.people.some((p) => p.health);
export const wantsSnap = (app) => app.people.some((p) => p.snap);

const HEALTH_PROGRAMS = {
  children: ["childrens_medicaid_tx", "chip_tx"],
  pregnant: ["medicaid_pregnant_women_tx", "chip_perinatal_tx"],
  caretaker: ["medicaid_parents_caretakers_tx"],
};
const yn = (v) => (v == null ? "" : v ? "yes" : "no");
const pad = (n) => String(n).padStart(2, "0");
const isoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// Facts read from files added on the Documents page, offered as answers to check.
export function factsFromDocuments(files = {}) {
  const facts = {};
  const id = (files.identity ?? []).find((f) => f.status === "read");
  const dob = id && /\bDOB\b|date of birth/i.exec(id.text);
  const born = dob && findDates(id.text).find((d) => d.at > dob.index && d.at - dob.index < 30);
  if (born) facts.birthDate = isoDate(born.date);
  for (const f of files.income ?? []) {
    if (f.status !== "read" || !/net pay|pay (period|date)/i.test(f.text)) continue;
    const gross = /gross[^\d$]{0,20}\$?\s?(\d[\d,]*\.\d{2})/i.exec(f.text);
    const payDate = /(?:pay|check) date/i.exec(f.text);
    const paid = payDate && findDates(f.text).find((d) => d.at > payDate.index && d.at - payDate.index < 30);
    const month = paid ? isoDate(paid.date).slice(0, 7) : "";
    if (gross && (!facts.pay || month > facts.pay.lastPaid)) facts.pay = { amount: gross[1].replace(/,/g, ""), lastPaid: month };
  }
  return facts;
}

// Starting answers from the quiz. Anything the quiz didn't ask starts blank.
export function startingAnswers(quiz, programIds, { name = "", facts = {} } = {}) {
  const has = (kind) => HEALTH_PROGRAMS[kind].some((id) => programIds.includes(id));
  const snap = programIds.includes("snap_federal");
  const words = name.trim().split(/\s+/).filter(Boolean);
  const working = ["employed", "self_employed"].includes(quiz.employment_status);
  const kids = quiz.has_children ? quiz.children_ages ?? [] : [];
  return {
    people: [
      blankPerson({
        first: words[0] ?? "", last: words.length > 1 ? words.at(-1) : "", middle: words.slice(1, -1).join(" "),
        birthDate: facts.birthDate ?? "", snap,
        citizen: { citizen: "yes", not_citizen: "no" }[quiz.citizenship] ?? "",
        health: quiz.is_pregnant && has("pregnant") ? "pregnant" : has("caretaker") ? "caretaker" : "",
      }),
      ...kids.slice(0, 4).map((age) => blankPerson({ relationship: "Child", snap, health: has("children") && age != null && age < 19 ? "children" : "", quizAge: age })),
    ],
    home: { street: "", city: "", zip: "", county: "" },
    mailSame: true,
    mail: { street: "", city: "", state: "TX", zip: "" },
    homePhone: "", cellPhone: "", email: "",
    liveInTexas: quiz.state === "TX" ? "yes" : "", stayInTexas: "",
    urgent: { migrant: "", cash: "", cashAmount: "", income: "", incomeAmount: "", housing: "", housingAmount: "" },
    pregnancy: { anyone: quiz.is_pregnant ? "yes" : "", who: "", babies: "", dueDate: "" },
    interview: { language: "", interpreter: "" },
    disability: { anyone: yn(quiz.has_disability || null), who: "" },
    worked: working ? "yes" : "",
    jobs: [blankJob({ who: name.trim(), ...(facts.pay ?? {}), current: working ? "yes" : "", selfEmployed: working ? yn(quiz.employment_status === "self_employed") : "" })],
    housing: { costs: { rent: "", electricity: "", gas: "", water: "", phone: "", propertyTax: "", insurance: "", other: "" }, landlord: "", landlordPhone: "" },
  };
}

// Problems that would make the form wrong or unusable. Everything else may stay blank.
export function findProblems(app, today = new Date()) {
  const out = [];
  const add = (id, message) => out.push({ id, message });
  app.people.forEach((p, i) => {
    const who = i === 0 ? "your" : `person ${i + 1}'s`;
    if (!p.first.trim()) add(`p${i}-first`, `Enter ${who} first name`);
    if (!p.last.trim()) add(`p${i}-last`, `Enter ${who} last name`);
    if (p.birthDate && (p.birthDate > isoDate(today) || p.birthDate < "1900")) add(`p${i}-birthDate`, `Check ${who} birth date`);
  });
  if (!app.people.some((p) => p.snap || p.health)) add("p0-snap", "Choose food or health benefits for at least one person");
  const zip = (v) => /^\d{5}(-\d{4})?$/.test(v.trim());
  if (!app.home.street.trim()) add("home-street", "Enter your home address");
  if (!app.home.city.trim()) add("home-city", "Enter your city");
  if (!zip(app.home.zip)) add("home-zip", "Enter a 5-digit zip code");
  if (!app.mailSame) {
    if (!app.mail.street.trim()) add("mail-street", "Enter your mailing address");
    if (!app.mail.city.trim()) add("mail-city", "Enter the city for your mailing address");
    if (!zip(app.mail.zip)) add("mail-zip", "Enter a 5-digit zip code for your mailing address");
  }
  for (const k of ["homePhone", "cellPhone"]) {
    const digits = app[k].replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
    if (app[k].trim() && digits.length !== 10) add(k, "Enter a 10-digit phone number, or leave it blank");
  }
  return out;
}

// What the person still has to do by hand, in the order of the form.
export function leftToDo(app) {
  const health = wantsHealth(app);
  return [
    "Sign and date page 1 and page 21.",
    "Write Social Security numbers in the boxes on pages 1 to 5. Civis doesn't ask for them.",
    app.people.some((p) => p.citizen === "no") && "Fill in the immigration questions on pages 3 to 5 for anyone who isn't a U.S. citizen.",
    health && app.people.some((p) => p.health === "children") && "Fill in facts about each child's parents on pages 6 and 7.",
    health && "Answer the health insurance and medical bill questions on pages 9 and 10.",
    wantsSnap(app) && "List vehicles, bank accounts and other things you own on pages 11 and 12.",
    "Answer the other money questions on pages 12 and 14, and costs to take care of others on pages 15 and 16.",
    "Read pages 16 to 21 and answer any questions there that apply to you.",
    health && "Answer the tax and insurance questions on pages 1-A to 5-A, and sign page 5-A.",
  ].filter(Boolean);
}

let state = null; // { scope, app } once started
const listeners = new Set();
export const useApplication = (scope) => {
  const s = useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), () => state);
  return s?.scope === scope ? s.app : null;
};
export function saveApplication(scope, app) {
  state = app ? { scope, app } : null;
  listeners.forEach((l) => l());
}
