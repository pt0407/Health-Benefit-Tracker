import { useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Hills from "../components/brand/Hills.jsx";
import Icon from "../components/shared/Icon.jsx";
import { Button, LinkButton } from "../components/ui/index.jsx";
import { COPY, PROGRAM_COUNT, searchCoverage } from "../lib/homeCopy.js";
import { usePageTitle } from "../lib/usePageTitle.js";

export default function Home() {
  usePageTitle("");
  const [params] = useSearchParams();
  const lang = params.get("lang") === "es" ? "es" : "en";
  const t = COPY[lang];
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");
  const checksRef = useRef(null);

  function search(text) {
    setDraft(text);
    setQuery(text.trim());
    checksRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    checksRef.current?.focus({ preventScroll: true });
  }

  const groups = searchCoverage(query);
  const found = groups.reduce((n, g) => n + g.programs.length, 0);

  return (
    <div lang={lang}>
      <section className="hero-sky relative overflow-hidden text-primary">
        <Hills className="pointer-events-none absolute inset-x-0 bottom-0 h-64 w-full lg:h-96" />
        <div className="relative mx-auto grid max-w-[90rem] lg:grid-cols-[1fr_30%]">
          <div className="flex flex-col items-center px-4 pt-32 sm:px-8 lg:pt-44">
            <h1 className="hero-title max-w-[8.5ch] text-center text-canvas">{t.title}</h1>

            <form
              role="search"
              className="mt-14 flex w-full max-w-md items-center rounded-full bg-canvas p-1.5 pl-6 focus-within:ring-3 focus-within:ring-primary"
              onSubmit={(e) => {
                e.preventDefault();
                search(draft);
              }}
            >
              <label htmlFor="home-search" className="sr-only">{t.searchLabel}</label>
              <input
                id="home-search"
                type="search"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={t.placeholder}
                className="min-w-0 flex-1 bg-transparent placeholder:text-muted focus-visible:shadow-none focus-visible:outline-none"
              />
              <button type="submit" aria-label={t.search} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-canvas hover:bg-primary-hover">
                <Icon name="search" className="h-5 w-5" />
              </button>
            </form>

            <ul className="mt-6 flex flex-wrap justify-center gap-3">
              {t.chips.map((c) => (
                <li key={c}>
                  <button type="button" onClick={() => search(c)} className="min-h-11 rounded-full bg-primary-light px-5 hover:bg-canvas">{c}</button>
                </li>
              ))}
            </ul>

            <LinkButton to="/quiz" className="mt-8 min-w-44">{t.quiz}</LinkButton>

            <figure className="mt-16 grid w-full max-w-2xl gap-6 rounded-t-lg bg-primary-light p-6 sm:grid-cols-[1fr_1.15fr] sm:p-10">
              <figcaption>
                <p className="max-w-[12ch] text-[2rem] leading-none font-medium tracking-title">{t.cardTitle}</p>
                <p className="mt-4 text-sm">{t.cardNote}</p>
              </figcaption>
              <ul className="divide-y divide-border/50">
                {t.example.map(([name, detail, value]) => (
                  <li key={name} className="flex items-center justify-between gap-4 py-3">
                    <div>
                      <p className="font-medium">{name}</p>
                      <p className="text-sm">{detail}</p>
                    </div>
                    <p className="shrink-0 tabular-nums">{value}</p>
                  </li>
                ))}
              </ul>
              <p className="flex flex-wrap items-center gap-3 border-t border-border/50 pt-5 text-lg sm:col-span-2">
                {t.prove}
                <span className="rounded-full border border-primary px-3 py-0.5 text-sm">{t.soon}</span>
              </p>
            </figure>
          </div>

          <div className="flex flex-col justify-between gap-10 bg-primary px-8 py-10 text-center text-canvas lg:border-l lg:border-canvas/60 lg:bg-transparent lg:px-10 lg:pt-48 lg:pb-12">
            <p className="text-2xl leading-tight">
              <span className="mb-3 block text-6xl font-medium tracking-title">{PROGRAM_COUNT}</span>
              {t.programs}
            </p>
            <p className="mx-auto max-w-[24ch]">{t.award}</p>
          </div>
        </div>
      </section>

      <section className="container-page scroll-mt-4 py-20 outline-none" aria-labelledby="checks-title" ref={checksRef} tabIndex={-1}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 id="checks-title" role="status">
            {!query ? t.checks : found ? t.results(found, query) : t.none(query)}
          </h2>
          {query && <Button variant="secondary" onClick={() => { setDraft(""); setQuery(""); }}>{t.clear}</Button>}
        </div>
        {found ? (
          <ul className="mt-8 grid gap-4 md:grid-cols-2">
            {groups.map((g) => (
              <li key={g.id} className="rounded-lg bg-primary-light p-6">
                <h3 className="flex items-center gap-3">
                  <Icon name={g.icon} className="h-6 w-6" />
                  {g[lang]}
                </h3>
                <p className="mt-3" lang="en">{g.programs.join(", ")}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 max-w-[60ch] text-lg">{t.noneHelp}</p>
        )}
      </section>

      <section className="container-page pb-20" aria-labelledby="how-title">
        <h2 id="how-title">{t.how}</h2>
        <ol className="mt-8 grid gap-10 md:grid-cols-3">
          {t.steps.map(([title, text], i) => (
            <li key={title}>
              <span aria-hidden="true" className="num-badge flex h-12 w-12 items-center justify-center bg-primary text-xl text-canvas">{i + 1}</span>
              <h3 className="mt-4">{title}</h3>
              <p className="mt-2">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="container-page" aria-labelledby="before-title">
        <div className="flex flex-col gap-8 rounded-lg bg-primary p-8 text-canvas md:flex-row md:items-center md:justify-between md:p-12">
          <div>
            <h2 id="before-title" className="text-canvas">{t.before}</h2>
            <ul className="mt-4 list-disc space-y-1 pl-5">
              {t.beforeList.map((x) => <li key={x}>{x}</li>)}
            </ul>
          </div>
          <LinkButton to="/quiz" variant="light" className="shrink-0">{t.quiz}</LinkButton>
        </div>
      </section>
    </div>
  );
}
