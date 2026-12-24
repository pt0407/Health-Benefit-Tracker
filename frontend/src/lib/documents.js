// Turns every matched program's document list into one combined checklist. The
// records word the same document in many ways ("Proof of income", "last two pay
// stubs"), so each wording is sorted into one of the kinds below. A wording can
// belong to more than one kind. documents.test.js checks that every wording in
// data/programs has a kind.

export const DOCUMENT_KINDS = [
  {
    id: "identity", label: "Photo ID",
    counts: "A driver's license, state ID, U.S. passport or military ID that hasn't expired.",
    match: /proof of identity|identification|state ID card/i,
  },
  {
    id: "income", label: "Proof of income",
    counts: "Your last two pay stubs. An employer letter, award letter or self-employment records can work too.",
    match: /proof of (family |household |job )?income|income documents/i,
  },
  {
    id: "residence", label: "Proof of address",
    counts: "A recent utility bill, rent receipt or letter from your landlord.",
    match: /proof of (address|residence|residency|texas residence)/i,
  },
  {
    id: "citizenship", label: "Proof of citizenship or immigration status",
    counts: "A U.S. passport, birth certificate or naturalization certificate, or your immigration papers.",
    match: /citizenship|immigration|legally work|lawful status/i,
  },
  {
    id: "bank", label: "Bank statements",
    counts: "The newest statement for every checking and savings account.",
    match: /bank (account )?statements/i,
  },
  {
    id: "ssn", label: "Social Security card or number",
    counts: "The card, or another official paper showing the number.",
    match: /social security (card|number)/i,
  },
  {
    id: "utility", label: "Current utility bill",
    counts: "Your newest electric or gas bill.",
    match: /^current utility bill/i,
  },
  {
    id: "birth", label: "Birth certificates",
    counts: "For each child applying, and for you if a program asks for proof of age.",
    match: /birth certificate or other proof of age|child's birth certificate|proof of age|proof a child is related|child's age/i,
  },
  {
    id: "medical-bills", label: "Medical bills",
    counts: "Bills or statements from the past three months.",
    match: /medical (bills|expense)/i,
  },
  {
    id: "benefits", label: "Letters for benefits you already get",
    counts: "A SNAP, Medicaid, TANF, Social Security, SSI, veterans or pension letter.",
    match: /proof of snap|award letter|pensions?, veterans/i,
  },
  {
    id: "housing", label: "Housing costs",
    counts: "Your lease, rent receipts or mortgage statement.",
    match: /housing expense|living arrangements|who owns the home/i,
  },
  {
    id: "child-care", label: "Child care or dependent care costs",
    counts: "Receipts, or a letter from the provider.",
    match: /dependent care|daycare|need child care/i,
  },
  {
    id: "child-support", label: "Child support papers",
    counts: "Court papers or payment records, if anyone pays or gets child support.",
    match: /child support|alimony/i,
  },
  {
    id: "taxes", label: "Tax forms",
    counts: "Last year's return, plus W-2 and 1099 forms.",
    match: /tax return|form 1099|1095-A|w-2/i,
  },
  {
    id: "vaccines", label: "Children's vaccine records",
    counts: "The record from your child's doctor or school.",
    match: /vaccine|immunization/i,
  },
  {
    id: "insurance", label: "Health insurance card",
    counts: "The card or policy, if anyone already has coverage.",
    match: /health insurance card/i,
  },
  {
    id: "savings", label: "Retirement, investment and insurance statements",
    counts: "Current statements, if you have any.",
    match: /401\(k\)|stocks, bonds|insurance policies/i,
  },
  {
    id: "legal", label: "Legal papers for someone acting for you",
    counts: "Power of attorney, guardianship or parent consent.",
    match: /legal representative|consent from a parent/i,
  },
  {
    id: "military", label: "Military papers",
    counts: "DD Form 214 or other service papers, if you served.",
    match: /DD Form 214|military service/i,
  },
  // Facts to know rather than papers to find.
  {
    id: "work-facts", label: "Work history", info: true,
    counts: "Employer names, addresses, dates worked and pay.",
    match: /employer's business name|dates worked|hours worked|normal wage|work history|earnings history/i,
  },
  {
    id: "medical-facts", label: "Doctors, tests and medicines", info: true,
    counts: "Names, addresses and phone numbers, plus a list of medicines.",
    match: /doctor, hospital|doctors and hospitals|medical tests|recent doctors/i,
  },
  {
    id: "family-facts", label: "Household details", info: true,
    counts: "Names, birth dates and how everyone is related.",
    match: /household size|birth dates|marriage and divorce|names of children|who will always know/i,
  },
  {
    id: "bank-facts", label: "Bank routing and account number", info: true,
    counts: "For direct deposit. A blank check shows both.",
    match: /routing/i,
  },
  {
    id: "other", label: "Papers for one program",
    counts: "Open the list below to see exactly what it asks for.",
    match: /form h3038|workers' compensation claim|other papers|child lives with you|alien registration/i,
  },
];

const CONDITIONAL = /\bif\b|applicable/i;

export function kindsFor(wording) {
  // "Proof of income (pay stubs, tax return, award letter)" lists choices, not three papers.
  if (/^proof of (family |household |job )?income/i.test(wording)) return ["income"];
  return DOCUMENT_KINDS.filter((k) => k.match.test(wording)).map((k) => k.id);
}

const nameOf = (program) => program.program ?? program.name;

// programs: matches joined with their catalog record (see enrich() in programMeta.js).
// Returns the kinds needed, most widely used first, and the programs whose
// agencies publish no list.
export function buildChecklist(programs) {
  const items = new Map();
  const withoutList = [];
  for (const program of programs) {
    if (!program.documents?.length) {
      withoutList.push(program);
      continue;
    }
    for (const wording of program.documents) {
      const kinds = kindsFor(wording);
      for (const id of kinds.length ? kinds : ["other"]) {
        if (!items.has(id)) items.set(id, new Map());
        const asks = items.get(id);
        const key = program.program_id ?? nameOf(program);
        if (!asks.has(key)) asks.set(key, { key, name: nameOf(program), wordings: [] });
        asks.get(key).wordings.push(wording);
      }
    }
  }
  const list = DOCUMENT_KINDS.filter((k) => items.has(k.id)).map(({ match, ...kind }) => { // eslint-disable-line no-unused-vars
    const asks = [...items.get(kind.id).values()];
    return {
      ...kind,
      asks,
      // Every program that wants it only wants it in some situations.
      onlyIfApplies: asks.every((a) => a.wordings.every((w) => CONDITIONAL.test(w))),
    };
  });
  const byUse = (a, b) => b.asks.length - a.asks.length; // stable, so ties keep the order above
  return {
    papers: list.filter((k) => !k.info).sort(byUse),
    facts: list.filter((k) => k.info).sort(byUse),
    withList: programs.filter((p) => p.documents?.length),
    withoutList,
  };
}

// Programs whose every always-needed paper is ticked.
export function readyPrograms(checklist, have) {
  return checklist.withList.filter((p) =>
    checklist.papers.every((k) => {
      if (have[k.id]) return true;
      const ask = k.asks.find((a) => a.key === (p.program_id ?? nameOf(p)));
      return !ask || ask.wordings.every((w) => CONDITIONAL.test(w));
    }));
}
