import { useEffect, useState } from "react";

export function useCarousel(length: number) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const timer = window.setInterval(() => {
      if (
        !paused &&
        !hovered &&
        !focused &&
        !document.hidden &&
        !media.matches
      ) {
        setIndex((current) => (current + 1) % length);
      }
    }, 3000);
    return () => window.clearInterval(timer);
  }, [length, paused, hovered, focused]);

  return {
    index,
    paused,
    previous: () => setIndex((current) => (current - 1 + length) % length),
    next: () => setIndex((current) => (current + 1) % length),
    togglePause: () => setPaused((current) => !current),
    onHover: setHovered,
    onFocus: setFocused,
  };
}
