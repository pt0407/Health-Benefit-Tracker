// One matched program as a compact row that opens in place. Estimate wording is the
// labelling Person 3 chose (PR #18).
import { useId, useState } from "react";
import { Link } from "react-router-dom";
import { CATEGORY_LABELS, LEVEL_LABELS } from "../../lib/programMeta.js";
import ActionPlan from "../Results/ActionPlan.jsx";
import Icon from "../shared/Icon.jsx";
import { Button } from "../ui/index.jsx";

const STRENGTH = {
  high: { label: "Strong match", steps: 3 },
  medium: { label: "Possible match", steps: 2 },
  low: { label: "Worth checking", steps: 1 },
};

const usd = (v) => `$${Math.round(v).toLocaleString()}`;

// Strength is shown as text and as filled squares (shape), never by color alone.
function Strength({ confidence }) {
  const s = STRENGTH[confidence] ?? STRENGTH.low;
  return (
    <span className="inline-flex items-center gap-2">
      <span className="flex gap-0.5" aria-hidden="true">
        {[1, 2, 3].map((i) => (
          <span key={i} className={`h-2.5 w-2.5 rounded-[2px] border border-primary-dark ${i <= s.steps ? "bg-primary-dark" : "bg-white"}`} />
        ))}
      </span>
      {s.label}
    </span>
  );
}

export default function MatchRow({ program, inTracker, onApply, headingLevel: Heading = "h3" }) {
  const [open, setOpen] = useState(false);
  const [planOpen, setPlanOpen] = useState(false);
  const detailsId = useId();
  const days = program.processingDays != null ? `Up to ${program.processingDays} days` : program.processing_time || "Not stated";

  return (
    <li>
      <Heading className="text-base sm:text-lg">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={detailsId}
          onClick={() => setOpen((o) => !o)}
          className="row-toggle flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left hover:bg-primary-lighter"
        >
          <span className="min-w-0 flex-1">
            <span className="block">{program.program}</span>
            <span className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-normal tracking-normal text-muted">
              <Strength confidence={program.confidence} />
              {inTracker && <span className="inline-flex items-center gap-1"><Icon name="check" className="h-4 w-4" />In your tracker</span>}
            </span>
          </span>
          <span className="shrink-0 text-right tabular-nums">
            {program.monthly_value_usd > 0 ? (
              <>Est. {usd(program.monthly_value_usd)}/mo</>
            ) : (
              <span className="text-sm font-normal tracking-normal text-muted">{program.category === "health" ? "Health coverage" : "Value varies"}</span>
            )}
          </span>
          <Icon name="chevron" className={`h-5 w-5 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      </Heading>
      <div id={detailsId} hidden={!open} className="px-4 pt-1 pb-5">
        <dl className="flex flex-wrap gap-x-4 gap-y-1 text-muted">
          <div><dt className="sr-only">Type</dt><dd className="font-semibold text-primary-dark">{CATEGORY_LABELS[program.category] ?? "Other"}</dd></div>
          <div><dt className="sr-only">Level</dt><dd>{LEVEL_LABELS[program.level] ?? "Not listed"}</dd></div>
          <div className="flex items-center gap-1.5">
            <Icon name="clock" className="h-4 w-4" />
            <dt className="sr-only">Processing time</dt><dd>{days}</dd>
          </div>
        </dl>
        <p className="mt-3 max-w-[70ch]">{program.reason}</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button variant="secondary" onClick={() => setPlanOpen(true)}>
            <Icon name="list" className="h-4 w-4" />
            How to apply
          </Button>
          {program.application_url && (
            <a href={program.application_url} target="_blank" rel="noreferrer" className="btn btn-secondary">
              Apply on the official site
              <Icon name="external" className="h-4 w-4" />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          )}
          {inTracker ? <Link to="/tracker">View tracker</Link> : <Button onClick={() => onApply(program)}>I applied</Button>}
        </div>
        {program.source && <p className="mt-4 text-sm text-muted">Source: {program.source}</p>}
      </div>
      {planOpen && <ActionPlan program={program} onClose={() => setPlanOpen(false)} />}
    </li>
  );
}
