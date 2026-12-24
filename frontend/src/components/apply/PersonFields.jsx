import { Field, Row, Select, YesNo } from "./fields.jsx";

const MARITAL = [["single", "Single"], ["married", "Married"], ["separated", "Separated"], ["divorced", "Divorced"], ["widowed", "Widowed"]];
const RELATIONSHIP = ["Spouse", "Child", "Stepchild", "Parent", "Brother or sister", "Grandchild", "Other relative", "Not related"].map((r) => [r, r]);
const HEALTH = [["children", "Child, 18 or younger"], ["caretaker", "Adult caring for a child"], ["pregnant", "Pregnant"], ["adult", "Adult not caring for a child"]];

export default function PersonFields({ index, person, set, onRemove, errors }) {
  const id = (k) => `p${index}-${k}`;
  const bind = (k) => ({ id: id(k), value: person[k], set: (v) => set({ ...person, [k]: v }), error: errors[id(k)] });
  const me = index === 0;
  const who = me ? "you" : "this person";
  return (
    <fieldset className="space-y-5 rounded-2xl border border-divider p-5 sm:p-6">
      <legend className="px-2 text-lg font-semibold">{me ? "You" : `Person ${index + 1}`}{person.quizAge != null && `, age ${person.quizAge} in the quiz`}</legend>
      <Row>
        <Field label="First name" {...bind("first")} autoComplete={me ? "given-name" : "off"} />
        <Field label="Middle name" {...bind("middle")} autoComplete={me ? "additional-name" : "off"} />
        <Field label="Last name" {...bind("last")} autoComplete={me ? "family-name" : "off"} />
      </Row>
      <Row>
        <Field label="Birth date" type="date" {...bind("birthDate")} autoComplete={me ? "bday" : "off"} />
        {!me && <Select label="Relationship to you" options={RELATIONSHIP} {...bind("relationship")} />}
        <Select label="Marital status" options={MARITAL} {...bind("marital")} />
      </Row>
      <fieldset>
        <legend className="font-semibold">What is {who} applying for?</legend>
        <div className="mt-1 grid gap-x-5 gap-y-3 sm:grid-cols-2">
          <label className="flex min-h-11 items-center gap-2 sm:self-end">
            <input id={id("snap")} type="checkbox" className="h-5 w-5" checked={person.snap} onChange={(e) => set({ ...person, snap: e.target.checked })} />
            Food benefits (SNAP)
          </label>
          <div>
            <label htmlFor={id("health")} className="block">Medicaid or CHIP</label>
            <select id={id("health")} className="input mt-1" value={person.health} onChange={(e) => set({ ...person, health: e.target.value })}>
              <option value="">Not applying</option>
              {HEALTH.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </select>
          </div>
        </div>
      </fieldset>
      <div className="grid gap-5 sm:grid-cols-3">
        <YesNo label={me ? "Are you a U.S. citizen?" : "U.S. citizen?"} {...bind("citizen")} />
        <YesNo label={me ? "Are you in school?" : "In school?"} {...bind("school")} />
        {person.school === "yes" && <YesNo label="Full-time?" {...bind("fullTime")} />}
      </div>
      {!me && <button type="button" className="min-h-11 underline" onClick={onRemove}>Remove person {index + 1}</button>}
    </fieldset>
  );
}
