// Small form pieces for the Texas application.
import { TextField } from "../ui/index.jsx";

export function Section({ id, title, intro, children }) {
  return (
    <section aria-labelledby={id} className="mt-12 border-t border-divider pt-8">
      <h2 id={id}>{title}</h2>
      {intro && <p className="mt-2 max-w-[65ch]">{intro}</p>}
      <div className="mt-5 space-y-6">{children}</div>
    </section>
  );
}

export const Row = ({ children }) => <div className="grid gap-x-5 gap-y-5 sm:grid-cols-3">{children}</div>;

// A text field bound to one answer. `set` receives the new value.
export function Field({ value, set, ...props }) {
  return <TextField value={value} onChange={(e) => set(e.target.value)} {...props} />;
}

export function Money({ className = "max-w-48", ...props }) {
  return <Field inputMode="decimal" className={className} {...props} />;
}

export function Select({ id, label, value, set, options, className = "" }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="block font-semibold">{label}</label>
      <select id={id} className="input mt-1" value={value} onChange={(e) => set(e.target.value)}>
        <option value="">Choose one</option>
        {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
      </select>
    </div>
  );
}

// Yes or no, or neither: an unanswered question stays blank on the form.
export function YesNo({ id, label, hint, value, set }) {
  return (
    <fieldset aria-describedby={hint ? `${id}-hint` : undefined}>
      <legend className="font-semibold">{label}</legend>
      {hint && <p id={`${id}-hint`} className="max-w-[65ch] text-muted">{hint}</p>}
      <div className="mt-1 flex flex-wrap gap-x-6">
        {[["yes", "Yes"], ["no", "No"]].map(([v, text]) => (
          <label key={v} className="flex min-h-11 items-center gap-2">
            <input type="radio" name={id} className="h-5 w-5" checked={value === v} onChange={() => set(v)} />
            {text}
          </label>
        ))}
        {value && <button type="button" className="min-h-11 underline" onClick={() => set("")} aria-label={`Clear answer: ${label}`}>Clear</button>}
      </div>
    </fieldset>
  );
}
