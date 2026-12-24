import { useEffect, useRef } from "react";
import { leftToDo } from "../../lib/h1010/answers.js";
import { Alert } from "../ui/index.jsx";

export default function FinishedForm({ app, result }) {
  const heading = useRef(null);
  useEffect(() => heading.current?.focus(), [result]);
  return (
    <section aria-labelledby="done-title" className="mt-10 rounded-2xl bg-primary-light p-6 sm:p-8">
      <h2 id="done-title" ref={heading} tabIndex={-1}>Your application is ready to check</h2>
      <p className="mt-2 max-w-[65ch]">{result.pages} pages. Read every page before you sign. You are the one telling the state it's true.</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <a className="btn btn-primary" href={result.url} download="texas-benefits-application.pdf">Download the PDF</a>
        <a className="btn btn-secondary" href={result.url} target="_blank" rel="noreferrer">Open it here</a>
      </div>
      {(result.unprinted.length > 0 || result.notAttached.length > 0) && (
        <Alert variant="warning" title="Some things didn't fit" className="mt-6">
          {result.unprinted.length > 0 && <p>Write these in by hand: {result.unprinted.join("; ")}</p>}
          {result.notAttached.length > 0 && <p>We couldn't add these files. Send copies separately: {result.notAttached.join(", ")}</p>}
        </Alert>
      )}
      <h3 className="mt-8 text-lg">Finish it by hand</h3>
      <ol className="mt-2 max-w-[65ch] list-decimal space-y-1 pl-5">
        {leftToDo(app).map((l) => <li key={l}>{l}</li>)}
      </ol>
      <h3 className="mt-8 text-lg">Send it to the state</h3>
      <ul className="mt-2 max-w-[65ch] list-disc space-y-1 pl-5">
        <li>Fax: 1-877-447-2839. If it's printed on both sides, fax both sides.</li>
        <li>Mail: HHSC, PO Box 149024, Austin, TX 78714-9968</li>
        <li>In person: call 2-1-1 to find a benefits office near you.</li>
      </ul>
      <p className="mt-4 max-w-[65ch]">
        In a hurry? The state counts your application from the day it gets pages 1 and 2 with your name, address and signature.
        You can send those first and the rest after. You can also apply online at{" "}
        <a href="https://www.yourtexasbenefits.com" target="_blank" rel="noreferrer">YourTexasBenefits.com</a>.
      </p>
    </section>
  );
}
