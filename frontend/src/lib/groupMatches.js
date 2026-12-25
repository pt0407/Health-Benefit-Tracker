// Orders and groups matches for the results page, so a long list can be scanned
// without scrolling through every program.

const RANK = { high: 0, medium: 1, low: 2 };
const value = (p) => p.monthly_value_usd || 0;

const byStrength = (a, b) => RANK[a.confidence] - RANK[b.confidence] || value(b) - value(a);

// Health coverage has no dollar value, so it always sorts after valued programs.
const COMPARE = {
  group: byStrength,
  strength: byStrength,
  name: (a, b) => a.program.localeCompare(b.program),
  "value-asc": (a, b) => (value(a) > 0 ? 0 : 1) - (value(b) > 0 ? 0 : 1) || value(a) - value(b),
  "value-desc": (a, b) => value(b) - value(a),
};

export function sortPrograms(list, sort) {
  return [...list].sort(COMPARE[sort] ?? COMPARE.group);
}

// Everyday needs first. Health sits at a fixed place so the groups don't move when the
// slower health coverage check adds to it.
const GROUP_ORDER = ["nutrition", "health", "cash", "energy", "education", "employment", "disability", "legal", "other"];

export function groupByCategory(programs, { keepHealth = false } = {}) {
  const groupOf = (p) => (GROUP_ORDER.includes(p.category) ? p.category : "other");
  return GROUP_ORDER.map((category) => ({
    category,
    programs: sortPrograms(programs.filter((p) => groupOf(p) === category), "group"),
  })).filter((g) => g.programs.length || (keepHealth && g.category === "health"));
}

// The strongest matches that have a dollar estimate, highest first. Health coverage is
// left out: it has no dollar value, and it can arrive after the page is on screen.
export function topPicks(programs, limit = 5) {
  const candidates = programs.filter((p) => value(p) > 0 && p.confidence !== "low" && p.category !== "health");
  return sortPrograms(candidates, "strength").slice(0, limit);
}
