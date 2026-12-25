import { useEffect, useState } from "react";

// Entrances already shown since the page loaded, so coming back to a page doesn't replay them.
const shown = new Set();

const allowed = () =>
  "IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches;

// Plays an entrance once, when the element is reached. Returns the value for data-motion
// ("armed" before, "play" during, "done" after) and a function that starts it early, for
// when focus lands inside. With reduced motion, or in a browser without
// IntersectionObserver, it starts at "done" and nothing is ever hidden.
// "visible" is how much of the window the element fills first.
export function useEntrance(ref, id, visible = "15%") {
  const [motion, setMotion] = useState(() => (shown.has(id) || !allowed() ? "done" : "armed"));

  useEffect(() => {
    if (motion === "armed") {
      const observer = new IntersectionObserver(
        ([entry]) => entry.isIntersecting && setMotion("play"),
        // Measured from the window, not the element, so it still plays when zoomed in.
        { rootMargin: `0px 0px -${visible} 0px` },
      );
      observer.observe(ref.current);
      return () => observer.disconnect();
    }
    if (motion === "play") {
      shown.add(id);
      let current = true;
      // Scroll-linked animations never finish, so only the timed ones count.
      const timed = ref.current.getAnimations({ subtree: true }).filter((a) => a.timeline === document.timeline);
      Promise.allSettled(timed.map((a) => a.finished)).then(() => current && setMotion("done"));
      return () => { current = false; };
    }
    return undefined;
  }, [motion, ref, id, visible]);

  return [motion, () => setMotion((m) => (m === "armed" ? "play" : m))];
}
