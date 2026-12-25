import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { MARK_PARTS } from "../brand/CivisLogo.jsx";
import Icon from "../shared/Icon.jsx";
import { LinkButton } from "../ui/index.jsx";

// Spanish shows only on the translated landing page.
const COPY = {
  en: {
    title: ["Let’s find", "what you", "qualify for"],
    quiz: "Take the quiz",
    nav: "Footer",
    links: [["/quiz", "Check benefits"], ["/matches", "Your matches"], ["/documents", "Documents"], ["/ask", "Ask Civis"], ["/tracker", "Tracker"]],
    notes: [
      "Civis is an independent student project. It is not a government website.",
      "Estimates only: the agency that runs a program decides if you qualify. Your answers and tracker are saved in this browser and sent to Civis only to check programs.",
    ],
  },
  es: {
    title: ["Veamos a", "qué ayuda", "calificas"],
    quiz: "Empezar (en inglés)",
    nav: "Pie de página",
    links: [["/quiz", "Revisar beneficios"], ["/matches", "Tus resultados"], ["/documents", "Documentos"], ["/ask", "Pregunta a Civis"], ["/tracker", "Seguimiento"]],
    notes: [
      "Civis es un proyecto estudiantil independiente. No es un sitio web del gobierno.",
      "Solo son estimados: la agencia de cada programa decide si calificas. Tus respuestas y tu seguimiento se guardan en este navegador y se envían a Civis solo para revisar programas. Por ahora, estas páginas están en inglés.",
    ],
  },
};

// Plays the entrance once, when the footer is reached. With reduced motion, or in a
// browser without IntersectionObserver, the footer is simply there.
function useEntrance(ref) {
  const [motion, setMotion] = useState();
  useEffect(() => {
    if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setMotion("armed");
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setMotion("play");
        observer.disconnect();
      },
      // Measured from the window, not the footer, so it still plays when zoomed in.
      { rootMargin: "0px 0px -25% 0px" },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref]);
  return [motion, () => setMotion((m) => m && "play")];
}

function BuildingMark() {
  let column = 0;
  return (
    <svg viewBox="0 0 788 788" className="footer-mark relative w-full text-canvas" aria-hidden="true" focusable="false">
      <mask id="footer-ring" maskUnits="userSpaceOnUse" x="0" y="0" width="788" height="788">
        <circle className="mark-ring" cx="420" cy="395" r="300" pathLength="100" strokeDasharray="100" fill="none" stroke="#fff" strokeWidth="240" transform="rotate(-10 420 395) matrix(1 0 0 -1 0 790)" />
      </mask>
      {MARK_PARTS.map(([part, d]) => (
        <path
          key={d}
          d={d}
          fill="currentColor"
          mask={part === "ring" ? "url(#footer-ring)" : undefined}
          className={part === "ring" ? undefined : `mark-${part}`}
          style={part === "column" ? { "--i": column++ } : undefined}
        />
      ))}
    </svg>
  );
}

export default function Footer({ lang = "en" }) {
  const ref = useRef(null);
  const [motion, play] = useEntrance(ref);
  const t = COPY[lang];

  // With a mouse, the glow leans a little toward the pointer.
  function lean(e) {
    if (e.pointerType !== "mouse" || !motion) return;
    const box = ref.current.getBoundingClientRect();
    ref.current.style.setProperty("--glow-x", `${((e.clientX - box.left) / box.width - 0.75) * 9}rem`);
    ref.current.style.setProperty("--glow-y", `${((e.clientY - box.top) / box.height - 0.5) * 9}rem`);
  }

  return (
    <footer
      ref={ref}
      lang={lang}
      data-motion={motion}
      onFocus={play}
      onPointerMove={lean}
      className="relative mt-16 overflow-hidden text-white print:hidden"
    >
      <div className="footer-dome absolute" />
      <div className="footer-night absolute inset-0" />
      <div className="container-page relative grid grid-cols-[1fr_8.5rem] items-center gap-x-6 gap-y-10 py-14 sm:grid-cols-[1fr_14rem] lg:grid-cols-[1.7fr_0.8fr_1fr] lg:gap-x-10 lg:py-20">
        <div className="relative z-10 col-span-2 lg:col-span-1">
          <h2 className="footer-title">
            {t.title.map((line, i) => <span key={line} style={{ "--i": i }}>{line} </span>)}
          </h2>
          <div className="footer-item mt-8" style={{ "--i": 0 }}>
            <LinkButton to="/quiz" variant="light">{t.quiz}<Icon name="arrowRight" /></LinkButton>
          </div>
        </div>
        <nav aria-label={t.nav} className="relative z-10">
          <ul>
            {t.links.map(([to, label], i) => (
              <li key={to} className="footer-item" style={{ "--i": i + 1 }}>
                <Link to={to} className="inline-block py-2.5 text-white no-underline hover:text-white hover:underline">{label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="relative">
          <div className="footer-glow pointer-events-none absolute" />
          <BuildingMark />
        </div>
        <div className="footer-item relative z-10 col-span-full grid gap-x-10 gap-y-3 border-t border-white/30 pt-6 text-[0.9375rem] lg:grid-cols-[1fr_1.7fr]" style={{ "--i": 6 }}>
          {t.notes.map((note) => <p key={note}>{note}</p>)}
        </div>
      </div>
    </footer>
  );
}
