import { useLayoutEffect, useRef, useState } from "react";
import { animSeconds, type Speed } from "../engine/player";

/** Width of an element, kept up to date with a ResizeObserver. */
export function useWidth<T extends HTMLElement>(initial = 600) {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(initial);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setWidth(el.getBoundingClientRect().width || initial);
    const ro = new ResizeObserver(([entry]) => entry && entry.contentRect.width > 0 && setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [initial]);
  return [ref, width] as const;
}

export const transition = (speed: Speed) => ({ duration: animSeconds(speed), ease: [0.3, 0.7, 0.2, 1] as const });

const POINTER_COLORS: Record<string, string> = {
  left: "var(--ptr-left)",
  i: "var(--ptr-left)",
  slow: "var(--ptr-left)",
  start: "var(--ptr-left)",
  prev: "var(--ptr-left)",
  head: "var(--ptr-left)",
  right: "var(--ptr-right)",
  j: "var(--ptr-right)",
  fast: "var(--ptr-right)",
  end: "var(--ptr-right)",
  next: "var(--ptr-right)",
  tail: "var(--ptr-right)",
  mid: "var(--ptr-mid)",
  curr: "var(--ptr-mid)",
  node: "var(--ptr-mid)",
  pivot: "var(--ptr-mid)",
  k: "var(--ptr-mid)",
};
export const pointerColor = (name: string) => POINTER_COLORS[name] ?? "var(--accent)";

export function StructLabel({ label, meta }: { label: string; meta?: string }) {
  return (
    <div className="struct__label">
      <span className="struct__name">{label}</span>
      {meta && <span className="muted small">{meta}</span>}
    </div>
  );
}
