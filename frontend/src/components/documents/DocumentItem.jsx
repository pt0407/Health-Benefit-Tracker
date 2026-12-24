// One row of the combined checklist. Without onToggle it is a detail to know, not a paper to tick off.
export default function DocumentItem({ item, checked, onToggle, children }) {
  const n = item.asks.length;
  const id = `doc-${item.id}`;
  return (
    <li className="py-5">
      <div className="flex gap-4">
        {onToggle && (
          <input id={id} type="checkbox" checked={checked} onChange={onToggle} aria-describedby={`${id}-counts`} className="mt-0.5 h-6 w-6 shrink-0" />
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <h3 className="text-lg">{onToggle ? <label htmlFor={id}>{item.label}</label> : item.label}</h3>
            <p className="tabular-nums">{n === 1 ? item.asks[0].name : `Covers ${n} programs`}</p>
          </div>
          <p id={`${id}-counts`} className="mt-1 max-w-[65ch] text-muted">
            {item.onlyIfApplies && "Only if it applies to you. "}{item.counts}
          </p>
          <details className="mt-2">
            <summary className="underline">What each program asks for</summary>
            <dl className="mt-2 space-y-2">
              {item.asks.map((a) => (
                <div key={a.key} className="grid gap-x-6 sm:grid-cols-[16rem_1fr]">
                  <dt className="font-semibold">{a.name}</dt>
                  <dd>{a.wordings.join("; ")}</dd>
                </div>
              ))}
            </dl>
          </details>
          {children}
        </div>
      </div>
    </li>
  );
}
