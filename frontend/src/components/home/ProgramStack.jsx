import { useEffect, useRef, useState } from "react";
import Icon from "../shared/Icon.jsx";

// The types of help Civis checks, as cards that pile up while the page scrolls. The pile is
// plain CSS (position: sticky), so nothing takes over scrolling. This component only tracks
// which cards have come into view and which one is in front. Where a card is taller than the
// window, the cards stay an ordinary list, because a pinned card's end could never be read.
export default function ProgramStack({ groups, lang, t }) {
  const [{ front, seen, fits }, setView] = useState({ front: 0, seen: 0, fits: false });
  const list = useRef(null);
  const total = groups.length;

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const cards = [...list.current.children].map((li) => ({
        top: li.getBoundingClientRect().top,
        pinned: parseFloat(getComputedStyle(li).top) || 0,
        height: li.offsetHeight,
      }));
      const next = {
        seen: cards.filter((c) => c.top < window.innerHeight * 0.75).length,
        front: Math.max(cards.filter((c) => c.top < c.pinned + c.height * 0.55).length - 1, 0),
        fits: cards.every((c) => c.pinned + c.height < window.innerHeight),
      };
      setView((now) => (Object.keys(next).every((k) => now[k] === next[k]) ? now : next));
    };
    const queue = () => { frame ||= requestAnimationFrame(measure); };
    measure();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, []);

  // A pinned card reports where it is stuck, so its own place is worked out from the
  // heights of the cards before it.
  function goTo(index) {
    const cards = [...list.current.children];
    const gap = parseFloat(getComputedStyle(list.current).rowGap) || 0;
    const before = cards.slice(0, index).reduce((sum, li) => sum + li.offsetHeight + gap, 0);
    const pinned = parseFloat(getComputedStyle(cards[index]).top) || 0;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({
      top: list.current.getBoundingClientRect().top + window.scrollY + before - pinned,
      behavior: still ? "auto" : "smooth",
    });
  }

  return (
    <div className="mt-8 grid grid-cols-1 gap-x-12 lg:grid-cols-[23rem_1fr]">
      {total > 1 && (
        <ul className="stack-list max-lg:hidden">
          {groups.map((g, i) => (
            <li key={g.id}>
              <button type="button" aria-current={i === front || undefined} onClick={() => goTo(i)}>{g[lang]}</button>
            </li>
          ))}
        </ul>
      )}
      <ul ref={list} data-pile={fits || undefined} className={`stack ${total > 1 ? "" : "lg:col-span-2"}`}>
        {groups.map((g, i) => (
          <li
            key={g.id}
            className="stack-slot"
            data-seen={i < seen || undefined}
            style={{ "--index": i, "--under": Math.max(front - i, 0), "--night": total > 1 ? i / (total - 1) : 0 }}
          >
            <article className="stack-card">
              <img src="/hero-hills.webp" alt="" loading="lazy" width="2048" height="587" className="stack-hills" />
              <Icon name={g.icon} className="stack-icon" />
              <div className="stack-panel">
                <h3 className="text-[1.75rem] tracking-title md:text-4xl">{g[lang]}</h3>
                <p className="mt-2 text-muted">{t.count(g.programs.length)}</p>
                <ul lang="en" className="stack-names mt-4">
                  {g.programs.map((name, n) => <li key={name} style={{ "--i": n }}>{name}</li>)}
                </ul>
              </div>
            </article>
          </li>
        ))}
      </ul>
    </div>
  );
}
