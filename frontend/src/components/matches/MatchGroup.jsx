// One type of help, such as Food, as a section that opens to show its programs.
import { useId } from "react";
import { CATEGORY_ICONS, CATEGORY_LABELS } from "../../lib/programMeta.js";
import Icon from "../shared/Icon.jsx";

export default function MatchGroup({ group, open, onToggle, checking, children }) {
  const listId = useId();
  const count = group.programs.length;
  return (
    <li className="overflow-hidden rounded-lg border-2 border-primary-light bg-white">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={listId}
          onClick={onToggle}
          className="row-toggle flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-primary-lighter"
        >
          <span aria-hidden="true" className="num-badge flex h-10 w-10 shrink-0 items-center justify-center bg-primary-dark text-white">
            <Icon name={CATEGORY_ICONS[group.category]} className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block">
              {CATEGORY_LABELS[group.category]}{" "}
              <span className="text-base font-normal text-muted tabular-nums">({count})</span>
            </span>
            {/* A one-line taste of what is inside, cut off to fit. The list itself is read out instead. */}
            <span aria-hidden={!checking} className="mt-1 block truncate text-sm font-normal tracking-normal text-muted">
              {checking ? "Still checking for more" : group.programs.map((p) => p.program).join(", ")}
            </span>
          </span>
          <Icon name="chevron" className={`h-5 w-5 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      </h3>
      <ul id={listId} hidden={!open} className="divide-y divide-divider border-t-2 border-primary-light">{children}</ul>
    </li>
  );
}
