import { useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Icon from "../components/shared/Icon.jsx";
import { Button, LinkButton } from "../components/ui/index.jsx";
import { COPY, PROGRAM_COUNT, searchCoverage } from "../lib/homeCopy.js";
import { usePageTitle } from "../lib/usePageTitle.js";

// Our own icons, not the programs' official logos: those need the agencies' permission.
const PROGRAM_ICONS = { SNAP: "basket", Medicaid: "heart", WIC: "baby" };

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
      <section className="hero-sky relative overflow-hidden text-canvas">
        <img src="/hero-hills.webp" alt="" width="2048" height="587" fetchPriority="high" className="hero-photo pointer-events-none absolute inset-x-0 w-full" />
        <div className="hero-ground absolute inset-x-0 bottom-0" />
        <div className="relative grid h-full lg:grid-cols-[70.2%_1fr]">
          <div className="flex flex-col items-center px-4 pt-32 sm:px-8 lg:pt-[max(6.5rem,17svh)]">
            <h1 className="hero-title text-center">{t.title}</h1>

            <form
              role="search"
              className="mt-10 flex w-full max-w-md items-center rounded-full bg-canvas p-1.5 pl-6 text-primary focus-within:ring-3 focus-within:ring-primary lg:mt-[5.5svh] lg:max-w-[23rem]"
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
                className="min-w-0 flex-1 bg-transparent placeholder:text-muted focus-visible:shadow-none focus-visible:outline-none lg:text-[0.9375rem]"
              />
              <button type="submit" aria-label={t.search} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-canvas hover:bg-primary-hover">
                <Icon name="search" className="h-5 w-5" />
              </button>
            </form>

            <ul className="mt-5 flex flex-wrap justify-center gap-2.5 lg:mt-[2.6svh]">
              {t.chips.map((c) => (
                <li key={c}>
                  <button type="button" onClick={() => search(c)} className="hero-chip">{c}</button>
                </li>
              ))}
            </ul>

            <figure className="mt-52 grid w-full max-w-xl items-center gap-x-8 gap-y-6 rounded-t-lg bg-primary-light p-6 text-primary sm:p-8 lg:mt-auto lg:max-w-[46rem] lg:grid-cols-[1fr_1.1fr_auto] lg:px-9 lg:py-6">
              <figcaption>
                <p className="text-[1.75rem] leading-none font-medium tracking-title text-balance">{t.cardTitle}</p>
                <p className="mt-3 text-[0.8125rem] leading-snug">{t.cardNote}</p>
              </figcaption>
              <ul className="divide-y divide-border/40 text-[0.9375rem]">
                {t.example.map(([name, value]) => (
                  <li key={name} className="flex items-center justify-between gap-4 py-2">
                    <span className="font-medium">{name}</span>
                    <span className="shrink-0 tabular-nums">{value}</span>
                  </li>
                ))}
              </ul>
              <Link to="/quiz" className="group flex items-center gap-3 text-[0.9375rem] no-underline lg:w-24 lg:flex-col lg:text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-canvas group-hover:bg-primary group-hover:text-canvas">
                  <Icon name="arrowRight" className="h-5 w-5" />
                </span>
                {t.quiz}
              </Link>
            </figure>
          </div>

          <div className="flex flex-col items-center justify-between gap-8 px-8 py-10 text-center lg:border-l lg:border-canvas/50 lg:pt-[max(7rem,19svh)] lg:pb-[7svh]">
            <p className="max-w-[20ch] text-[0.9375rem] leading-snug">
              <span className="mb-3 block text-4xl font-medium tracking-title">{PROGRAM_COUNT}</span>
              {t.programs}
            </p>
            <div className="flex flex-col items-center text-[0.9375rem] leading-snug">
              <p>{t.include[0]}</p>
              <ul className="my-3 w-fit space-y-2 text-left text-[1.75rem] leading-none font-medium tracking-title">
                {t.include[1].map((name) => (
                  <li key={name} className="flex items-center gap-3.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-canvas text-primary">
                      <Icon name={PROGRAM_ICONS[name]} className="h-5 w-5" />
                    </span>
                    {name}
                  </li>
                ))}
              </ul>
              <p>{t.include[2]}</p>
            </div>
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
        <p className="mt-12 flex flex-wrap items-center gap-3 rounded-lg bg-primary-light px-6 py-5 text-lg">
          {t.prove}
          <span className="rounded-full border border-primary px-3 py-0.5 text-sm">{t.soon}</span>
        </p>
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
