// Landing page copy in English and Spanish, and the program list its search box filters.
// The rest of the app is English only, and the Spanish copy says so.

// What Civis checks, from data/programs/*.json (51 records). "words" are extra search
// terms in both languages; they are never shown.
export const COVERAGE = [
  {
    id: "food", icon: "basket", en: "Food", es: "Comida",
    words: "food groceries meals eat hungry comida alimentos despensa comidas hambre",
    programs: ["SNAP", "WIC", "School lunch", "School Breakfast Program", "Summer meals for kids", "Senior meals", "Commodity Supplemental Food Program"],
  },
  {
    id: "health", icon: "heart", en: "Health care", es: "Salud",
    words: "health care coverage insurance doctor hospital pregnant salud seguro medico embarazo",
    programs: [
      "Medicaid", "Children's Medicaid", "CHIP", "CHIP Perinatal", "Medicaid for Pregnant Women",
      "Medicaid for Parents and Caretakers", "Emergency Medicaid",
      "Medicaid for the Elderly and People with Disabilities", "Medicaid Buy-In for Adults",
      "Medicare", "Medicare Extra Help", "Medicare Savings Programs", "Texas Benefits Counseling",
      "Primary Health Care Program", "Community health centers", "Title X family planning",
      "Texas Family Planning Program", "Texas Nurse-Family Partnership", "Texas Vaccines for Children",
    ],
  },
  {
    id: "cash", icon: "wallet", en: "Cash help", es: "Dinero",
    words: "cash money taxes retirement dinero efectivo impuestos jubilacion",
    programs: [
      "TANF", "Social Security retirement", "Earned Income Tax Credit", "Child Tax Credit",
      "Free tax help (VITA)", "Child and Dependent Care Credit", "Credit for Other Dependents", "Child support services",
    ],
  },
  {
    id: "utilities", icon: "bolt", en: "Utility bills", es: "Servicios del hogar",
    words: "utility utilities bills electric electricity gas energy phone internet luz servicios hogar recibos telefono energia",
    programs: ["LIHEAP energy bill help", "Weatherization assistance", "Lifeline phone and internet"],
  },
  {
    id: "work", icon: "briefcase", en: "Work and unemployment", es: "Trabajo y desempleo",
    words: "work job unemployment laid off trabajo empleo desempleo",
    programs: ["Unemployment benefits", "Child care scholarships", "Senior community service jobs", "Job Corps"],
  },
  {
    id: "disability", icon: "shield", en: "Disability", es: "Discapacidad",
    words: "disability disabled discapacidad incapacidad",
    programs: ["SSDI", "SSI", "Vocational rehabilitation", "Ticket to Work", "Work Incentives Planning", "Independent Living Services"],
  },
  {
    id: "education", icon: "book", en: "Early education", es: "Educación temprana",
    words: "education school preschool prek child care daycare childcare educacion escuela guarderia cuidado infantil",
    programs: ["Head Start", "Early Head Start", "Texas Pre-K"],
  },
  { id: "legal", icon: "scale", en: "Legal help", es: "Ayuda legal", words: "legal lawyer eviction abogado desalojo", programs: ["Free civil legal aid"] },
];

export const PROGRAM_COUNT = COVERAGE.reduce((n, c) => n + c.programs.length, 0);

const fold = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

// A query that names a type of help keeps the whole group. Otherwise only the programs whose
// name matches are kept, or the whole group if just its extra search terms match.
export function searchCoverage(query) {
  const q = fold(query).trim();
  if (!q) return COVERAGE;
  const words = q.split(/\s+/);
  const has = (text) => words.every((w) => fold(text).split(/[^a-z0-9-]+/).some((t) => t.startsWith(w)));
  return COVERAGE.flatMap((c) => {
    if (has(c.en) || has(c.es)) return [c];
    const programs = c.programs.filter(has);
    if (programs.length) return [{ ...c, programs }];
    return has(`${c.en} ${c.es} ${c.words}`) ? [c] : [];
  });
}

export const COPY = {
  en: {
    title: "Find the benefits you qualify for",
    placeholder: "Food, child care or a program",
    searchLabel: "Search the programs Civis checks",
    search: "Search",
    chips: ["Food", "Health care", "Utility bills", "Child care"],
    prove: "Prove it once, apply everywhere",
    soon: "Coming soon",
    programs: "programs checked, federal and Texas",
    include: ["Programs include", ["SNAP", "Medicaid", "WIC"], `and ${PROGRAM_COUNT - 3} more`],
    cardTitle: "You may qualify for SNAP and CHIP",
    cardNote: "Example: a family of 4 in Texas earning about $22,500. Dollar amounts are estimates.",
    example: [["SNAP", "Est. $349/mo"], ["LIHEAP", "Est. $146/mo"], ["CHIP, 2 children", "Health coverage"]],
    quiz: "Take the quiz",
    checks: "What Civis checks",
    results: (n, q) => `${n} ${n === 1 ? "program" : "programs"} for “${q}”`,
    none: (q) => `Nothing for “${q}” yet`,
    noneHelp: "Civis doesn't check every kind of help. For housing, rent and anything else, call 2-1-1 Texas.",
    clear: "Show all programs",
    count: (n) => `${n} ${n === 1 ? "program" : "programs"}`,
    how: "How it works",
    steps: [
      ["Answer 10 questions", "Household, income, ages and a few yes or no questions."],
      ["See your matches", "Sorted by estimated value, with the reason for each."],
      ["Track what you apply for", "Keep status, dates and documents for each program."],
    ],
    before: "Before you start",
    beforeList: [
      "Civis is free, and it is not a government website.",
      "Have your household size, rough income and children's ages ready.",
      "Civis estimates. Only the agency that runs a program decides who qualifies.",
      "Answers are saved in this browser and sent to Civis only to check programs.",
    ],
  },
  es: {
    title: "Encuentra los beneficios a los que calificas",
    placeholder: "Comida, guardería o un programa",
    searchLabel: "Busca entre los programas que revisa Civis",
    search: "Buscar",
    chips: ["Comida", "Salud", "Luz", "Guardería"],
    prove: "Demuéstralo una vez y úsalo en todas tus solicitudes",
    soon: "Próximamente",
    programs: "programas revisados, federales y de Texas",
    include: ["Los programas incluyen", ["SNAP", "Medicaid", "WIC"], `y ${PROGRAM_COUNT - 3} más`],
    cardTitle: "Podrías calificar para SNAP y CHIP",
    cardNote: "Ejemplo: una familia de 4 en Texas que gana unos $22,500 al año. Los montos son estimados.",
    example: [["SNAP", "Est. $349/mes"], ["LIHEAP", "Est. $146/mes"], ["CHIP, 2 niños", "Seguro médico"]],
    quiz: "Empezar (en inglés)",
    checks: "Qué revisa Civis",
    results: (n, q) => `${n} ${n === 1 ? "programa" : "programas"} para “${q}”`,
    none: (q) => `Todavía no hay nada para “${q}”`,
    noneHelp: "Civis no revisa todos los tipos de ayuda. Para vivienda, renta y lo demás, llama al 2-1-1 Texas.",
    clear: "Ver todos los programas",
    count: (n) => `${n} ${n === 1 ? "programa" : "programas"}`,
    how: "Cómo funciona",
    steps: [
      ["Responde 10 preguntas", "Tu hogar, ingresos, edades y algunas preguntas de sí o no. Por ahora están en inglés."],
      ["Ve tus resultados", "Ordenados por valor estimado, con la razón de cada uno."],
      ["Da seguimiento a tus solicitudes", "Guarda el estado, las fechas y los documentos de cada programa."],
    ],
    before: "Antes de empezar",
    beforeList: [
      "Civis es gratis y no es un sitio web del gobierno.",
      "Ten a la mano cuántas personas viven en tu hogar, tus ingresos aproximados y las edades de los niños.",
      "Civis solo da estimados. La agencia de cada programa decide quién califica.",
      "Tus respuestas se guardan en este navegador y se envían a Civis solo para revisar programas.",
    ],
  },
};
