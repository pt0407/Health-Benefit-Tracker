// Prints a person's answers onto the official Texas application (Form H1010, 10/2026
// edition), in this browser. The state's PDF has no boxes to type in that ordinary PDF
// readers can use, so each answer is drawn at a measured spot from layout.json:
// circles are [page, x, y] and boxes are [page, left, bottom, right, top], in points.
//
// Rules: a question the person didn't answer stays blank, and Social Security numbers,
// immigration numbers, signatures and dates signed are never filled in.
import { degrees, PDFDocument, PDFName, rgb, StandardFonts } from "pdf-lib";
import { wantsHealth, wantsSnap } from "./answers.js";
import L from "./layout.json" with { type: "json" };

export const MAX_PEOPLE = 5; // the form has room for five
export const MAX_JOBS = 3;
const FIRST_PAGE = 5; // pages A to D are instructions the state says not to send
const LAST_MAIN_PAGE = 25;
const LAST_HEALTH_PAGE = 30; // Addendum A, needed for Medicaid and CHIP
const INK = rgb(0.03, 0.1, 0.35);
const LETTER = [612, 792];

// The PDF's built-in font covers Western European letters. Anything else is reduced to its
// base letter (ễ to e). Returns null when that isn't possible, so the caller leaves it blank.
export function printable(value) {
  const text = String(value ?? "").replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\s+/g, " ").trim();
  const out = [...text.normalize("NFC")].map((ch) => {
    if (/[\x20-\x7e\u00a1-\u00ff]/.test(ch)) return ch;
    const base = { đ: "d", Đ: "D", ł: "l", Ł: "L", ı: "i" }[ch] ?? ch.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return /^[\x20-\x7e]+$/.test(base) ? base : null;
  });
  return out.includes(null) ? null : out.join("");
}

const dateDigits = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso ?? "");
  return m ? { y: m[1], m: m[2], d: m[3] } : null;
};
const phoneParts = (value) => {
  const d = String(value ?? "").replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
  return d.length === 10 ? [d.slice(0, 3), d.slice(3, 6), d.slice(6)] : null;
};
const money = (v) => {
  const n = Number(String(v ?? "").replace(/[$,\s]/g, ""));
  return v === "" || v == null || !Number.isFinite(n) ? "" : n.toLocaleString("en-US", { maximumFractionDigits: 2, minimumFractionDigits: n % 1 ? 2 : 0 });
};
export const fullName = (p) => [p.first, p.middle, p.last].map((s) => s?.trim()).filter(Boolean).join(" ");

// Turns answers into a flat list of things to draw. No PDF work, so it is easy to test.
export function planApplication(app) {
  const ops = [];
  const text = (box, value, label) => {
    if (String(value ?? "").trim()) ops.push({ type: "text", box, value: String(value), label });
  };
  const mark = (at) => at && ops.push({ type: "mark", at });
  const yesNo = (spot, value) => mark(spot[value]); // "yes", "no" or "" for not answered
  const boxes = (list, digits) => digits.split("").forEach((c, i) => ops.push({ type: "digit", box: list[i], value: c }));
  const date = (list, iso, shortYear = false) => {
    const d = dateDigits(iso);
    if (d) boxes(list, d.m + d.d + (shortYear ? d.y.slice(2) : d.y));
  };
  const name = (three, p) => {
    text(three[0], p.first, "First name");
    text(three[1], p.middle, "Middle name");
    text(three[2], p.last, "Last name");
  };
  const phone = (three, value) => phoneParts(value)?.forEach((part, i) => text(three[i], part, "Phone"));

  const people = app.people.slice(0, MAX_PEOPLE);
  const [me] = people;
  const health = wantsHealth(app);
  const snap = wantsSnap(app);

  // Page 1
  if (snap) mark(L.anyone.snap);
  for (const kind of new Set(people.map((p) => p.health).filter(Boolean))) mark(L.anyone[kind]);
  name(L.contact.name, me);
  date(L.contact.birthDate, me.birthDate);
  const home = app.home;
  const mail = app.mailSame ? home : app.mail;
  text(L.contact.home, home.street, "Home address");
  text(L.contact.homeCity, home.city, "City");
  text(L.contact.homeZip, home.zip, "Zip");
  if (home.street) text(L.contact.homeState, "TX", "State");
  text(L.contact.county, home.county, "County");
  text(L.contact.mailing, mail.street, "Mailing address");
  text(L.contact.mailingCity, mail.city, "City");
  text(L.contact.mailingZip, mail.zip, "Zip");
  if (mail.street) text(L.contact.mailingState, app.mailSame ? "TX" : mail.state, "State");
  phone(L.contact.homePhone, app.homePhone);
  phone(L.contact.cellPhone, app.cellPhone);
  if (snap) {
    yesNo(L.urgent.migrant, app.urgent.migrant);
    for (const k of ["cash", "income", "housing"]) {
      yesNo(L.urgent[k], app.urgent[k]);
      if (app.urgent[k] === "yes") text(L.urgent[`${k}Amount`], money(app.urgent[`${k}Amount`]), "Amount");
    }
  }

  // Page 2
  if (health) {
    yesNo(L.pregnancy.anyone, app.pregnancy.anyone);
    if (app.pregnancy.anyone === "yes") {
      text(L.pregnancy.who, app.pregnancy.who, "Who is pregnant");
      text(L.pregnancy.babies, app.pregnancy.babies, "Babies expected");
      date(L.pregnancy.dueDate, app.pregnancy.dueDate, true);
    }
  }
  text(L.interview.language, app.interview.language, "Interview language");
  yesNo(L.interview.interpreter, app.interview.interpreter);
  if (app.interview.interpreter === "yes") {
    const known = { spanish: "spanish", vietnamese: "vietnamese", "american sign language": "asl", asl: "asl" }[app.interview.language.trim().toLowerCase()];
    if (known) mark(L.interview[known]);
    else if (app.interview.language.trim()) {
      mark(L.interview.other);
      text(L.interview.otherLanguage, app.interview.language, "Interpreter language");
    }
  }

  // Pages 3 to 5
  text(L.email, app.email, "Email");
  if (me.snap || me.health || people.some((p) => p.health === "children")) mark(L.applying.yes);
  people.forEach((p, i) => {
    const S = L.people[i];
    name(S.name, p);
    date(S.birthDate, p.birthDate);
    if (S.relationship) text(S.relationship, p.relationship, "Relationship");
    if (p.snap) mark(S.benefits.snap);
    if (p.health) mark(S.benefits[p.health]);
    mark(S.marital[p.marital]);
    yesNo(S.liveInTexas, app.liveInTexas);
    yesNo(S.stayInTexas, app.stayInTexas);
    yesNo(S.school, p.school);
    if (p.school === "yes") yesNo(S.fullTime, p.fullTime);
    yesNo(S.citizen, p.citizen);
  });

  // Page 8
  yesNo(L.disability.anyone, app.disability.anyone);
  if (app.disability.anyone === "yes") text(L.disability.who, app.disability.who, "Who has a disability");

  // Page 13
  yesNo(L.work.anyone, app.worked);
  if (app.worked === "yes") {
    app.jobs.slice(0, MAX_JOBS).forEach((j, i) => {
      const S = L.work.jobs[i];
      text(S.name, j.who, "Name of person who got money");
      text(S.hours, j.hours, "Hours worked");
      text(S.amount, money(j.amount), "Amount paid");
      const d = dateDigits(j.startDate);
      if (d) [d.m, d.d, d.y].forEach((v, n) => text(S.startDate[n], v, "Start date"));
      const paid = /^(\d{4})-(\d{2})$/.exec(j.lastPaid ?? "");
      if (paid) [paid[2], paid[1]].forEach((v, n) => text(S.lastPaid[n], v, "Last payment date"));
      mark(S.howOften[j.howOften]);
      yesNo(S.current, j.current);
      yesNo(S.selfEmployed, j.selfEmployed);
      if (j.selfEmployed !== "yes") text(S.employer, j.employer, "Employer");
    });
  }

  // Page 15
  if (snap) {
    const costs = Object.entries(app.housing.costs).filter(([, v]) => Number(money(v).replace(/,/g, "")) > 0);
    if (costs.length) mark(L.housing.anyone.yes);
    for (const [k, v] of costs) {
      mark(L.housing[k].mark);
      text(L.housing[k].amount, money(v), "Housing cost");
    }
    text(L.housing.landlord, app.housing.landlord, "Landlord's name");
    text(L.housing.landlordPhone, app.housing.landlordPhone, "Landlord's phone");
  }

  // Addendum A: names only. The tax questions are left for the person.
  if (health) {
    const spouse = people.find((p, i) => i > 0 && p.relationship.trim().toLowerCase() === "spouse");
    people.forEach((p, i) => {
      name(L.tax[i].name, p);
      if (i === 0 && spouse) text(L.tax[i].spouse, fullName(spouse), "Spouse's name");
      if (p === spouse) text(L.tax[i].spouse, fullName(me), "Spouse's name");
      if (i > 0) mark(L.tax[i].sameAddress.yes); // the page only asks about people in the home
    });
  }
  return ops;
}

const MIN_SIZE = 6;
function draw(page, font, op, unprinted) {
  if (op.type === "mark") {
    page.drawCircle({ x: op.at[1], y: op.at[2], size: 2.9, color: INK });
    return;
  }
  const [, x0, y0, x1, y1] = op.box;
  const value = printable(op.value);
  const pad = op.type === "digit" ? 0 : 3;
  let size = op.type === "digit" ? 12 : 10.5;
  while (value != null && size > MIN_SIZE && font.widthOfTextAtSize(value, size) > x1 - x0 - pad) size -= 0.5;
  const width = value == null ? Infinity : font.widthOfTextAtSize(value, size);
  if (width > x1 - x0 - pad) {
    unprinted.push(`${op.label}: ${op.value}`);
    return;
  }
  const x = op.type === "digit" ? (x0 + x1 - width) / 2 : x0 + pad;
  const y = op.type === "digit" ? (y0 + y1) / 2 - size * 0.36 : y0 + Math.min(4, (y1 - y0 - size * 0.7) / 2);
  page.drawText(value, { x, y, size, font, color: INK });
}

async function addAttachment(out, item) {
  if (item.kind === "pdf") {
    const src = await PDFDocument.load(item.bytes);
    (await out.copyPages(src, src.getPageIndices())).forEach((p) => out.addPage(p));
    return;
  }
  const image = await out.embedJpg(item.bytes);
  const wide = image.width > image.height;
  const page = out.addPage(LETTER);
  const room = wide ? [LETTER[1] - 72, LETTER[0] - 72] : [LETTER[0] - 72, LETTER[1] - 72];
  const { width, height } = image.scaleToFit(...room);
  if (wide) page.drawImage(image, { x: (LETTER[0] + height) / 2, y: (LETTER[1] - width) / 2, width, height, rotate: degrees(90) });
  else page.drawImage(image, { x: (LETTER[0] - width) / 2, y: (LETTER[1] - height) / 2, width, height });
}

// attachments: [{ kind: "pdf" | "jpg", bytes, name }].
// Returns { bytes, pages, unprinted, notAttached }.
export async function fillApplication(formBytes, app, attachments = []) {
  const src = await PDFDocument.load(formBytes);
  // Only empty boxes that need Adobe's own form engine live here, and they drag in the whole form.
  src.getPages().forEach((p) => p.node.delete(PDFName.of("Annots")));
  const last = wantsHealth(app) ? LAST_HEALTH_PAGE : LAST_MAIN_PAGE;
  const numbers = Array.from({ length: last - FIRST_PAGE + 1 }, (_, i) => FIRST_PAGE + i);
  const out = await PDFDocument.create();
  const pages = await out.copyPages(src, numbers.map((n) => n - 1));
  pages.forEach((p) => out.addPage(p));
  const font = await out.embedFont(StandardFonts.Helvetica);
  const unprinted = [];
  for (const op of planApplication(app)) draw(pages[(op.at ?? op.box)[0] - FIRST_PAGE], font, op, unprinted);
  const notAttached = [];
  for (const item of attachments) {
    try {
      await addAttachment(out, item);
    } catch {
      notAttached.push(item.name);
    }
  }
  out.setTitle("Texas benefits application (Form H1010)");
  return { bytes: await out.save(), pages: out.getPageCount(), unprinted: [...new Set(unprinted)], notAttached };
}
