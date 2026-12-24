// One checklist for every matched program: each document appears once, with the programs it covers.
// Ticks are saved in this browser, per user.
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import DocumentItem from "../components/documents/DocumentItem.jsx";
import Icon from "../components/shared/Icon.jsx";
import LoadingScreen from "../components/ui/LoadingScreen.jsx";
import { Alert, Button, LinkButton } from "../components/ui/index.jsx";
import { buildChecklist, readyPrograms } from "../lib/documents.js";
import { enrich } from "../lib/programMeta.js";
import { useProgramCatalog } from "../lib/useProgramCatalog.js";
import { usePageTitle } from "../lib/usePageTitle.js";
import { getDocumentsReady, getResults, saveDocumentsReady, scopeFor } from "../lib/userData.js";

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

export default function Documents() {
  usePageTitle("Your documents");
  const { user } = useAuth();
  const scope = scopeFor(user?.email);
  const catalog = useProgramCatalog();
  const result = useMemo(() => getResults(scope)?.result, [scope]);
  const [have, setHave] = useState(() => getDocumentsReady(scope));

  const checklist = useMemo(
    () => buildChecklist((result?.matched_programs ?? []).map((m) => enrich(m, catalog.byId))),
    [result, catalog.byId],
  );

  if (!result) {
    return (
      <div className="container-page max-w-2xl py-16">
        <h1>No checklist yet</h1>
        <p className="mt-3 text-lg">Answer the 10 questions first. Civis will then list the documents your programs ask for.</p>
        <LinkButton to="/quiz" className="mt-8">Take the quiz</LinkButton>
      </div>
    );
  }
  if (catalog.status === "loading") return <LoadingScreen />;

  const { papers, facts, withList, withoutList } = checklist;
  const ready = readyPrograms(checklist, have);
  const done = papers.filter((k) => have[k.id]).length;
  const top = papers[0];

  function toggle(id) {
    const next = { ...have, [id]: !have[id] };
    setHave(next);
    saveDocumentsReady(scope, next);
  }

  return (
    <div className="container-page py-8 lg:py-12">
      <h1>Your documents</h1>
      {papers.length > 0 ? (
        <p className="mt-4 max-w-[65ch] text-xl">
          {plural(papers.length, "document")} can cover {plural(withList.length, "program")}.
          {top.asks.length > 1 && ` Start with ${top.label.toLowerCase()}: ${top.asks.length} programs ask for it.`}
        </p>
      ) : (
        <p className="mt-4 max-w-[65ch] text-xl">The agencies behind your matches don't publish a document list. They will tell you what to send when you apply.</p>
      )}

      {catalog.status === "error" && (
        <Alert variant="warning" title="Some documents may be missing" className="mt-6">
          <p>We couldn't load the full program list. Check your connection and reload the page.</p>
        </Alert>
      )}

      {papers.length > 0 && (
        <section aria-labelledby="papers-title" className="mt-10">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 id="papers-title">Papers to gather</h2>
            <p role="status" className="tabular-nums">
              {done} of {papers.length} ready. {ready.length > 0 && `You have what ${plural(ready.length, "program")} ${ready.length === 1 ? "asks" : "ask"} for.`}
            </p>
          </div>
          <ul className="mt-4 divide-y divide-divider border-y border-divider">
            {papers.map((k) => <DocumentItem key={k.id} item={k} checked={!!have[k.id]} onToggle={() => toggle(k.id)} />)}
          </ul>
        </section>
      )}

      {facts.length > 0 && (
        <section aria-labelledby="facts-title" className="mt-12">
          <h2 id="facts-title">Details to have on hand</h2>
          <p className="mt-2 max-w-[65ch]">Some applications ask for these. You don't need a paper for them.</p>
          <ul className="mt-4 divide-y divide-divider border-y border-divider">
            {facts.map((k) => <DocumentItem key={k.id} item={k} />)}
          </ul>
        </section>
      )}

      {withoutList.length > 0 && papers.length > 0 && (
        <section aria-labelledby="nolist-title" className="mt-12">
          <h2 id="nolist-title">Programs without a list</h2>
          <p className="mt-2 max-w-[65ch]">
            Civis has no official document list for these. Some need nothing. For the others, the agency will tell you what to send.
          </p>
          <ul className="mt-3 list-disc columns-1 pl-5 sm:columns-2">
            {withoutList.map((p) => <li key={p.program_id ?? p.program}>{p.program}</li>)}
          </ul>
        </section>
      )}

      <p className="mt-10 max-w-[65ch] text-muted">
        These lists come from official agency pages. An agency can still ask for something else, and you may not need every item.
      </p>
      <div className="mt-5 flex flex-wrap gap-3 print:hidden">
        <Button variant="secondary" onClick={() => window.print()}>
          <Icon name="printer" className="h-4 w-4" />
          Print this checklist
        </Button>
        <Link to="/matches" className="btn btn-secondary">Back to your matches</Link>
      </div>
    </div>
  );
}
