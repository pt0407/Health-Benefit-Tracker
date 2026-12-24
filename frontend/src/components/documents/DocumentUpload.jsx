// Add a photo or PDF to one checklist item and see what Civis noticed about it.
import { useRef } from "react";
import { adviceForSet, checkDocument } from "../../lib/documentCheck.js";
import { addFile, getHolderName, removeFile, useDocumentFiles } from "../../lib/documentFiles.js";
import Icon from "../shared/Icon.jsx";

const TITLES = { good: "Looks good", look: "Take a look", unreadable: "Couldn't read it" };

export default function DocumentUpload({ kind, onLooksGood }) {
  const { name, files } = useDocumentFiles();
  const input = useRef(null);
  const list = files[kind.id] ?? [];
  const results = list.map((f) => (f.status === "read" ? checkDocument(kind.id, f, { name }) : null));
  const advice = adviceForSet(kind.id, results.filter(Boolean));

  async function onPick(e) {
    const picked = [...e.target.files];
    e.target.value = ""; // so the same file can be picked again after a retake
    const reads = await Promise.all(picked.map((file) => addFile(kind.id, file)));
    const checks = reads.map((r) => r && checkDocument(kind.id, r, { name: getHolderName() }));
    if (checks.length && checks.every((c) => c?.status === "good")) onLooksGood();
  }

  return (
    <div className="mt-3 print:hidden">
      <div aria-live="polite">
        {list.length > 0 && (
          <ul className="mb-3 space-y-3">
            {list.map((f, i) => (
              <FileResult key={f.id} file={f} result={results[i]} onRemove={() => {
                removeFile(kind.id, f.id);
                input.current?.focus();
              }} />
            ))}
          </ul>
        )}
        {advice && <p className="mb-3 max-w-[65ch]">{advice}</p>}
      </div>
      <input
        ref={input}
        id={`file-${kind.id}`}
        type="file"
        multiple
        accept="image/*,application/pdf"
        className="peer sr-only"
        aria-label={`Check a file: ${kind.label}`}
        onChange={onPick}
      />
      <label htmlFor={`file-${kind.id}`} className="btn btn-secondary cursor-pointer peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2">
        {list.length ? "Check another file" : "Check a file"}
      </label>
    </div>
  );
}

function FileResult({ file, result, onRemove }) {
  const reading = file.status === "reading";
  const lines = result ? [...result.problems, ...result.facts] : file.error ? [file.error] : [];
  const title = reading ? "Reading…" : TITLES[result?.status ?? "unreadable"];
  return (
    <li className="flex items-start gap-3 rounded-xl border border-divider p-4">
      {!reading && <Icon name={result?.status === "good" ? "check" : "alert"} className="mt-1 h-5 w-5 shrink-0" />}
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{title}</p>
        <p className="truncate text-muted">{file.file.name}</p>
        {reading && <p className="text-muted">The first photo can take a minute on a slow connection.</p>}
        {lines.length > 0 && <ul className="mt-1 max-w-[65ch] space-y-1">{lines.map((l) => <li key={l}>{l}</li>)}</ul>}
      </div>
      <button type="button" className="shrink-0 py-1 underline" onClick={onRemove} aria-label={`Remove ${file.file.name}`}>Remove</button>
    </li>
  );
}
