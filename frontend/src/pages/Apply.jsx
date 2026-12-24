// Fills in the official Texas application for SNAP, Medicaid and CHIP (Form H1010).
// The person reviews, signs and sends it. Nothing typed here is saved or uploaded.
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import { Field, Money, Row, Section, Select, YesNo } from "../components/apply/fields.jsx";
import FinishedForm from "../components/apply/FinishedForm.jsx";
import PersonFields from "../components/apply/PersonFields.jsx";
import { Alert, Button, ErrorSummary, LinkButton } from "../components/ui/index.jsx";
import { useDocumentFiles } from "../lib/documentFiles.js";
import { blankJob, blankPerson, factsFromDocuments, findProblems, saveApplication, startingAnswers, useApplication } from "../lib/h1010/answers.js";
import { usePageTitle } from "../lib/usePageTitle.js";
import { getAnswers, getResults, scopeFor } from "../lib/userData.js";

const FORM_URL = "/forms/h1010-2026-10.pdf";
const MAX_PEOPLE = 5;
const MAX_JOBS = 3;
const COSTS = [
  ["rent", "Rent or home payment"], ["electricity", "Electricity"], ["gas", "Natural gas or propane"], ["water", "Water and sewer"],
  ["phone", "Phone"], ["propertyTax", "Tax on home"], ["insurance", "Home insurance"], ["other", "Other"],
];
const HOW_OFTEN = [["weekly", "Once a week"], ["biweekly", "Every 2 weeks"], ["twiceMonthly", "Twice a month"], ["monthly", "Once a month"], ["daily", "Daily"]];

export default function Apply() {
  usePageTitle("Texas application");
  const { user } = useAuth();
  const scope = scopeFor(user?.email);
  const quiz = getAnswers(scope)?.answers;
  const result = getResults(scope)?.result;
  if (!quiz || !result) {
    return (
      <Message title="Take the quiz first" text="Civis uses your quiz answers to start the application.">
        <LinkButton to="/quiz">Take the quiz</LinkButton>
      </Message>
    );
  }
  if (quiz.state !== "TX") {
    return (
      <Message title="This form is only for Texas" text="Your state has its own application. Each program on your matches page links to the right place to apply.">
        <LinkButton to="/matches">See your matches</LinkButton>
      </Message>
    );
  }
  return <ApplicationForm key={scope} scope={scope} quiz={quiz} programIds={result.matched_programs.map((m) => m.program_id)} />;
}

function Message({ title, text, children }) {
  return (
    <div className="container-page max-w-2xl py-16">
      <h1>{title}</h1>
      <p className="mb-8 mt-3 text-lg">{text}</p>
      {children}
    </div>
  );
}

function ApplicationForm({ scope, quiz, programIds }) {
  const { name, files } = useDocumentFiles();
  const facts = factsFromDocuments(files);
  const saved = useApplication(scope);
  const [starting] = useState(() => startingAnswers(quiz, programIds, { name, facts }));
  const app = saved ?? starting;
  const [problems, setProblems] = useState([]);
  const [attach, setAttach] = useState(true);
  const [status, setStatus] = useState("idle"); // idle, working, failed
  const [done, setDone] = useState(null);
  const run = useRef(0);
  useEffect(() => () => done && URL.revokeObjectURL(done.url), [done]);

  const change = (patch) => {
    run.current += 1; // a PDF still being made is for the old answers
    setStatus("idle");
    setDone(null);
    saveApplication(scope, { ...app, ...patch });
  };
  const inGroup = (group) => (k) => ({ id: `${group}-${k}`, value: app[group][k], set: (v) => change({ [group]: { ...app[group], [k]: v } }), error: errors[`${group}-${k}`] });
  const top = (k) => ({ id: k, value: app[k], set: (v) => change({ [k]: v }), error: errors[k] });
  const errors = Object.fromEntries(problems.map((p) => [p.id, p.message]));
  const [home, mail, urgent, pregnancy, interview, disability] = ["home", "mail", "urgent", "pregnancy", "interview", "disability"].map(inGroup);
  const setPerson = (i, p) => change({ people: app.people.map((x, j) => (j === i ? p : x)) });
  const setJob = (i, j) => change({ jobs: app.jobs.map((x, n) => (n === i ? j : x)) });
  const housing = (patch) => change({ housing: { ...app.housing, ...patch } });
  const snap = app.people.some((p) => p.snap);
  const health = app.people.some((p) => p.health);
  const papers = Object.values(files).flat().filter((f) => f.status === "read").map((f) => f.file);
  const kids = quiz.children_ages?.length ?? 0;
  const tooMany = (quiz.household_size ?? 1) > MAX_PEOPLE || kids > MAX_PEOPLE - 1;

  async function submit(e) {
    e.preventDefault();
    const found = findProblems(app);
    setProblems(found);
    setDone(null);
    if (found.length) return;
    const mine = ++run.current;
    setStatus("working");
    try {
      const [{ fillApplication }, { prepareAttachments }, res] = await Promise.all([
        import("../lib/h1010/fill.js"),
        import("../lib/h1010/attachments.js"),
        fetch(FORM_URL),
      ]);
      if (!res.ok) throw new Error(`form ${res.status}`);
      const { ready, failed } = attach ? await prepareAttachments(papers) : { ready: [], failed: [] };
      const out = await fillApplication(await res.arrayBuffer(), app, ready);
      if (mine !== run.current) return;
      const url = URL.createObjectURL(new Blob([out.bytes], { type: "application/pdf" }));
      setDone({ ...out, bytes: null, url, notAttached: [...failed, ...out.notAttached] });
      setStatus("idle");
    } catch {
      if (mine === run.current) setStatus("failed");
    }
  }

  return (
    <div className="container-page max-w-4xl py-8 lg:py-12">
      <h1>Your Texas application</h1>
      <p className="mt-4 max-w-[65ch] text-xl">
        One state form covers SNAP, Medicaid and CHIP. Civis fills in what you know, then you check it, sign it and send it.
      </p>
      <div className="mt-6 max-w-[70ch] rounded-2xl bg-primary-light p-5 sm:p-6">
        <p>
          Your answers stay on this device. Nothing here is uploaded or saved, so closing or reloading this tab clears it.
          Leave a question empty if you're not sure, and it stays blank on the form. We never ask for Social Security numbers.
        </p>
        <p className="mt-3">This uses the October 2026 form. If you're 65 or older or have a disability, Medicaid may need a different one: call 2-1-1.</p>
      </div>

      <form onSubmit={submit} noValidate>
        <div className="mt-8"><ErrorSummary items={problems} /></div>

        <Section id="people-title" title="Who is applying" intro="List yourself and everyone who lives with you and is applying. Also list your spouse, and the parents of any child applying, if they live with you.">
          {(facts.birthDate || facts.pay) && <p>Some answers came from the files you added. Check that they're right.</p>}
          {app.people.map((p, i) => (
            <PersonFields key={i} index={i} person={p} errors={errors} set={(next) => setPerson(i, next)} onRemove={() => change({ people: app.people.filter((_, j) => j !== i) })} />
          ))}
          {app.people.length < MAX_PEOPLE && <Button variant="secondary" onClick={() => change({ people: [...app.people, blankPerson({ snap })] })}>Add a person</Button>}
          {tooMany && <p>The form has room for five people. For more, print page 5 again and add them by hand.</p>}
          <YesNo label="Does everyone listed live in Texas?" {...top("liveInTexas")} />
          <YesNo label="Does everyone listed plan to stay in Texas?" {...top("stayInTexas")} />
        </Section>

        <Section id="contact-title" title="How to reach you">
          <Field label="Home address" {...home("street")} autoComplete="street-address" />
          <Row>
            <Field label="City" {...home("city")} autoComplete="address-level2" />
            <Field label="Zip code" {...home("zip")} inputMode="numeric" autoComplete="postal-code" />
            <Field label="County" {...home("county")} />
          </Row>
          <label className="flex min-h-11 items-center gap-2">
            <input type="checkbox" className="h-5 w-5" checked={app.mailSame} onChange={(e) => change({ mailSame: e.target.checked })} />
            I get mail at this address
          </label>
          {!app.mailSame && (
            <>
              <Field label="Mailing address" {...mail("street")} />
              <Row>
                <Field label="City" {...mail("city")} />
                <Field label="State" {...mail("state")} maxLength={2} />
                <Field label="Zip code" {...mail("zip")} inputMode="numeric" />
              </Row>
            </>
          )}
          <Row>
            <Field label="Cell or daytime phone" type="tel" {...top("cellPhone")} autoComplete="tel" />
            <Field label="Home phone" type="tel" {...top("homePhone")} />
            <Field label="Email" type="email" {...top("email")} autoComplete="email" />
          </Row>
        </Section>

        {snap && (
          <Section id="urgent-title" title="Food help right away" intro="Some people can get SNAP the next work day. The state uses these answers to decide.">
            <YesNo label="Is anyone in the home a migrant or seasonal farm worker?" {...urgent("migrant")} />
            <YesNo label="Does anyone in the home have cash or money in the bank?" {...urgent("cash")} />
            {app.urgent.cash === "yes" && <Money label="How much in total? ($)" {...urgent("cashAmount")} />}
            <YesNo label="Does anyone expect to get money this month?" hint="Include jobs, child support, Social Security and unemployment." {...urgent("income")} />
            {app.urgent.income === "yes" && <Money label="How much this month? ($)" {...urgent("incomeAmount")} />}
            <YesNo label="Does anyone pay for housing or utilities?" {...urgent("housing")} />
            {app.urgent.housing === "yes" && <Money label="How much each month? ($)" {...urgent("housingAmount")} />}
          </Section>
        )}

        <Section id="facts-title" title="About your household">
          {health && <YesNo label="Is anyone in your home pregnant?" {...pregnancy("anyone")} />}
          {health && app.pregnancy.anyone === "yes" && (
            <Row>
              <Field label="Who is pregnant?" {...pregnancy("who")} />
              <Field label="Babies expected" inputMode="numeric" {...pregnancy("babies")} />
              <Field label="Due date" type="date" {...pregnancy("dueDate")} />
            </Row>
          )}
          <YesNo label="Does anyone have a disability?" {...disability("anyone")} />
          {app.disability.anyone === "yes" && <Field label="Who has a disability?" {...disability("who")} className="max-w-sm" />}
          <Field label="What language do you want for your interview?" {...interview("language")} className="max-w-sm" />
          <YesNo label="Do you need a free interpreter?" {...interview("interpreter")} />
        </Section>

        <Section id="work-title" title="Money from jobs">
          <YesNo label="Did anyone get money from a job, training or self-employment in the past 3 months?" {...top("worked")} />
          {app.worked === "yes" && app.jobs.map((j, i) => {
            const bind = (k) => ({ id: `job${i}-${k}`, value: j[k], set: (v) => setJob(i, { ...j, [k]: v }) });
            return (
              <fieldset key={i} className="space-y-5 rounded-2xl border border-divider p-5 sm:p-6">
                <legend className="px-2 text-lg font-semibold">Job {i + 1}</legend>
                <Row>
                  <Field label="Who was paid?" {...bind("who")} />
                  {j.selfEmployed !== "yes" && <Field label="Employer" {...bind("employer")} />}
                  <Field label="Hours worked" {...bind("hours")} />
                </Row>
                <Row>
                  <Money label="Pay before taxes ($)" className="" {...bind("amount")} />
                  <Select label="How often?" options={HOW_OFTEN} {...bind("howOften")} />
                  <Field label="Start date" type="date" {...bind("startDate")} />
                </Row>
                <Row>
                  <Field label="Month last paid" type="month" placeholder="YYYY-MM" {...bind("lastPaid")} />
                  <YesNo label="Still working there?" {...bind("current")} />
                  <YesNo label="Self-employed?" {...bind("selfEmployed")} />
                </Row>
                {i > 0 && <button type="button" className="min-h-11 underline" onClick={() => change({ jobs: app.jobs.filter((_, n) => n !== i) })}>Remove job {i + 1}</button>}
              </fieldset>
            );
          })}
          {app.worked === "yes" && app.jobs.length < MAX_JOBS && <Button variant="secondary" onClick={() => change({ jobs: [...app.jobs, blankJob()] })}>Add a job</Button>}
        </Section>

        {snap && (
          <Section id="housing-title" title="Housing costs" intro="What your household pays each month. Leave out what you don't pay.">
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {COSTS.map(([k, label]) => (
                <Money key={k} id={`cost-${k}`} label={`${label} ($)`} className="" value={app.housing.costs[k]} set={(v) => housing({ costs: { ...app.housing.costs, [k]: v } })} />
              ))}
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="landlord" label="Landlord's name, if you rent" value={app.housing.landlord} set={(v) => housing({ landlord: v })} />
              <Field id="landlord-phone" label="Landlord's phone" type="tel" value={app.housing.landlordPhone} set={(v) => housing({ landlordPhone: v })} />
            </div>
          </Section>
        )}

        <Section id="finish-title" title="Make the PDF">
          {papers.length > 0 ? (
            <label className="flex min-h-11 items-center gap-2">
              <input type="checkbox" className="h-5 w-5" checked={attach} onChange={(e) => { change({}); setAttach(e.target.checked); }} />
              Add the {papers.length === 1 ? "document" : `${papers.length} documents`} I checked to the end
            </label>
          ) : (
            <p className="max-w-[65ch]">Want your papers in the same PDF? <Link to="/documents">Add them on the Documents page</Link> first. Your answers here will still be here when you come back.</p>
          )}
          <Button type="submit" disabled={status === "working"}>{status === "working" ? "Filling in the form…" : "Fill in the form"}</Button>
          {status === "failed" && <Alert variant="error" title="We couldn't make the PDF"><p>Check your connection and try again. Your answers are still here.</p></Alert>}
        </Section>
      </form>
      {done && <FinishedForm app={app} result={done} />}
    </div>
  );
}
