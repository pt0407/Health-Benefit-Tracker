// Checks the text read from a document photo or PDF: is it the right kind of paper,
// is it recent enough, has it expired, and is the person's name on it.
// Plain rules, no network. It can be wrong, so every problem is worded as something to look at.

const DAY = 24 * 60 * 60 * 1000;
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MIN_TEXT = 25; // fewer letters and digits than this means the photo wasn't readable
const MIN_CONFIDENCE = 50; // tesseract's 0 to 100 score for a photo

// Words that show up on each kind of paper. `need` is how many different ones must appear.
const SIGNS = {
  paystub: { name: "a pay stub", need: 2, words: [/gross/i, /net pay/i, /pay (period|date|rate)|period end/i, /earnings/i, /\bytd\b|year.to.date/i, /withh(e|o)ld|fica|medicare tax/i, /deductions/i, /check date|direct deposit/i] },
  award: { name: "a benefit letter", need: 2, words: [/award|benefit/i, /social security administration|veterans affairs|health and human services|workforce commission/i, /monthly (amount|benefit|payment)/i, /\bsnap\b|medicaid|\btanf\b|\bssi\b|pension|unemployment/i, /notice|eligib/i] },
  employer: { name: "an employer letter", need: 2, words: [/employ(ed|ee|er|ment)/i, /salary|wage|per hour|hourly/i, /to whom it may concern|verif/i] },
  id: { name: "a photo ID", need: 2, words: [/driver'?s? licen[sc]e|\bDL\b/i, /identification/i, /passport/i, /\bDOB\b|date of birth/i, /\bexp(ires|iration)?\b/i, /public safety|department of state|military/i, /\b(sex|hgt|height|eyes)\b/i] },
  utility: { name: "a utility bill", need: 2, words: [/\bkwh\b|electric/i, /natural gas|gas service|water|sewer|internet/i, /service address|service period/i, /meter/i, /amount due|total due|due date/i, /\bbill(ing)?\b/i] },
  housing: { name: "a lease or rent receipt", need: 2, words: [/lease/i, /landlord|lessor|property manager/i, /tenant|lessee|resident/i, /\brent\b/i, /mortgage/i] },
  bank: { name: "a bank statement", need: 2, words: [/(beginning|opening|ending|closing) balance/i, /statement (period|date)|account statement/i, /checking|savings/i, /deposits?/i, /withdrawals?/i, /account (number|summary)/i] },
  citizenship: { name: "a citizenship or immigration paper", need: 1, words: [/passport/i, /naturalization/i, /certificat(e|ion) of (live )?birth|birth certificate/i, /permanent resident/i, /I-?551|I-?94\b|uscis/i] },
  birth: { name: "a birth certificate", need: 1, words: [/certificat(e|ion) of (live )?birth|birth certificate/i, /place of birth/i, /baptis/i] },
  ssn: { name: "a Social Security card", need: 1, words: [/social security/i] },
  medical: { name: "a medical bill", need: 2, words: [/patient/i, /date of service|service date/i, /hospital|clinic|physician|medical|health/i, /amount due|balance|total charges|you owe/i, /insurance/i] },
  tax: { name: "a tax form", need: 1, words: [/form\s*1040|\b1040\b/i, /\bw-?2\b|wage and tax statement/i, /\b1099\b|1095-?a/i, /tax return/i] },
  vaccine: { name: "a vaccine record", need: 1, words: [/immuni[sz]ation|vaccin/i, /\bdtap\b|\bmmr\b|varicella|polio/i] },
  care: { name: "a child care receipt", need: 1, words: [/child ?care|day ?care|preschool|after.?school|caregiver/i] },
  support: { name: "child support papers", need: 1, words: [/child support/i, /decree|court order|district clerk/i] },
  insurance: { name: "a health insurance card", need: 2, words: [/member|subscriber/i, /group/i, /\brx/i, /plan|insurance|health/i, /copay|deductible/i] },
};

// Which papers count for each checklist item, and how recent they must be.
// maxAge is in days. `why` says where the limit comes from.
const RULES = {
  identity: { accepts: ["id"], expires: true },
  income: { accepts: ["paystub", "award", "employer", "tax"], maxAge: 60, why: "Some programs only take pay stubs from the last 60 days.", pair: "paystub" },
  residence: { accepts: ["utility", "housing", "id"], maxAge: 60, why: "Agencies want a recent one, often from last month." },
  utility: { accepts: ["utility"], maxAge: 60, why: "Energy programs ask for your current bill." },
  bank: { accepts: ["bank"], maxAge: 60, why: "Agencies ask for the newest statement." },
  "medical-bills": { accepts: ["medical"], maxAge: 92, why: "Programs ask for bills from the past three months." },
  citizenship: { accepts: ["citizenship", "birth"] },
  birth: { accepts: ["birth"] },
  ssn: { accepts: ["ssn"] },
  benefits: { accepts: ["award"], maxAge: 365, why: "A letter from the last year is safest." },
  housing: { accepts: ["housing"] },
  taxes: { accepts: ["tax"] },
  vaccines: { accepts: ["vaccine"] },
  "child-care": { accepts: ["care"] },
  "child-support": { accepts: ["support"] },
  insurance: { accepts: ["insurance"] },
};

export const canCheck = (kindId) => kindId in RULES;

const valid = (y, m, d) => {
  const t = new Date(y, m - 1, d);
  return y >= 1900 && y <= 2100 && t.getMonth() === m - 1 && t.getDate() === d ? t : null;
};

// Every date in the text with its position: 11/28/2026, 11-28-26, 2026-11-28, Nov 28, 2026, 28 Nov 2026.
export function findDates(text) {
  const out = [];
  const add = (m, y, mo, d) => {
    let year = Number(y);
    if (String(y).length === 2) year += year > 50 ? 1900 : 2000;
    const date = valid(year, Number(mo), Number(d));
    if (date) out.push({ date, at: m.index });
  };
  for (const m of text.matchAll(/\b(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4}|\d{2})\b/g)) add(m, m[3], m[1], m[2]);
  for (const m of text.matchAll(/\b(\d{4})-(\d{2})-(\d{2})\b/g)) add(m, m[1], m[2], m[3]);
  const mon = "(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?";
  for (const m of text.matchAll(new RegExp(`\\b${mon}\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})\\b`, "gi")))
    add(m, m[3], MONTHS.indexOf(m[1].toLowerCase()) + 1, m[2]);
  for (const m of text.matchAll(new RegExp(`\\b(\\d{1,2})\\s+${mon},?\\s+(\\d{4})\\b`, "gi")))
    add(m, m[3], MONTHS.indexOf(m[2].toLowerCase()) + 1, m[1]);
  return out.sort((a, b) => a.at - b.at);
}

// The date printed just after "EXP" or "Expiration date".
function findExpiry(text, dates) {
  for (const m of text.matchAll(/\bexp(?:ires|iration(?: date)?)?\b/gi)) {
    const next = dates.find((d) => d.at > m.index && d.at - m.index < 40);
    if (next) return next.date;
  }
  return null;
}

export function detectPapers(text) {
  return Object.entries(SIGNS)
    .map(([id, s]) => ({ id, hits: s.words.filter((w) => w.test(text)).length, need: s.need }))
    .filter((r) => r.hits >= r.need)
    .sort((a, b) => b.hits / b.need - a.hits / a.need || b.hits - a.hits)
    .map((r) => r.id);
}

export const formatDate = (d) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

const plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// Returns { status: "good" | "look" | "unreadable", problems: [...], facts: [...], paper }.
export function checkDocument(kindId, { text = "", confidence = 100 }, { today = new Date(), name = "" } = {}) {
  const rule = RULES[kindId];
  const letters = text.replace(/[^a-z0-9]/gi, "").length;
  if (letters < MIN_TEXT || confidence < MIN_CONFIDENCE) {
    return { status: "unreadable", problems: ["We couldn't read this. Try a sharper photo: flat, in good light, with all four corners showing."], facts: [], paper: null };
  }
  const problems = [];
  const facts = [];
  const found = detectPapers(text);
  const paper = found.find((p) => rule.accepts.includes(p)) ?? null;
  if (paper) facts.push(`Looks like ${SIGNS[paper].name}`);
  else if (found.length) problems.push(`This looks like ${SIGNS[found[0]].name}, which may not count here.`);
  else problems.push("We couldn't tell what kind of document this is. Check that it's the right one.");

  const dates = findDates(text);
  if (rule.expires || paper === "id") {
    const expiry = findExpiry(text, dates);
    if (!expiry) problems.push("We couldn't find an expiration date. Check that it hasn't expired.");
    else if (expiry < startOfDay(today)) problems.push(`It expired on ${formatDate(expiry)}.`);
    else facts.push(`Good until ${formatDate(expiry)}`);
  } else if (rule.maxAge && paper && paper !== "tax" && paper !== "housing") {
    // Bills can carry a due date a few weeks ahead, so a near-future date still counts as recent.
    const seen = dates.map((d) => d.date).filter((d) => d - today < 45 * DAY);
    if (!seen.length) problems.push("We couldn't find a date on it. Agencies need to see one.");
    else {
      const newest = new Date(Math.max(...seen));
      if (today - newest > rule.maxAge * DAY) problems.push(`The newest date on it is ${formatDate(newest)}, so it may be too old. ${rule.why}`);
      else facts.push(`Newest date: ${formatDate(newest)}`);
    }
  }

  const last = plain(name).trim().split(/\s+/).pop();
  if (last && last.length > 1) {
    if (plain(text).includes(last)) facts.push("Your last name is on it");
    else problems.push("We didn't see your last name on it. If it's in someone else's name, the agency may ask why.");
  }
  return { status: problems.length ? "look" : "good", problems, facts, paper };
}

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

// Advice about the whole item once its files are checked, or null.
export function adviceForSet(kindId, results) {
  const pair = RULES[kindId]?.pair;
  if (pair && results.filter((r) => r.paper === pair).length === 1)
    return "Add one more pay stub. Several programs ask for the last two.";
  return null;
}
