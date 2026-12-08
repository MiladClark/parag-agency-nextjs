"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { PortfolioItem } from "../../content/types";
import { useMediaQuery } from "../../lib/useMediaQuery";
import { HomePortfolioCard } from "./HomePortfolioCard";
import { SectionIntro } from "../ui/SectionIntro";
import { SectionLink } from "../ui/SectionLink";

type RailGeometry = {
  width: number;
  maxScroll: number;
  cards: { left: number; right: number }[];
};

/** Original implementation of the supplied visual reference, without Pro source. */
export function PortfolioCarousel({ items }: { items: PortfolioItem[] }) {
  const railRef = useRef<HTMLDivElement>(null);
  const geometry = useRef<RailGeometry | null>(null);
  const drag = useRef<{ x: number; left: number; active: boolean } | null>(null);
  const suppressClick = useRef(false);
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  const [position, setPosition] = useState({ previous: false, next: items.length > 1, fadeLeft: items.length > 1, fadeRight: false });

  const updatePosition = useCallback((scrollLeft: number) => {
    if (!geometry.current) return;
    const { width, maxScroll, cards } = geometry.current;
    const distance = Math.min(maxScroll, Math.abs(scrollLeft));
    const rightEdge = scrollLeft + width;
    const previous = distance > 2;
    const next = maxScroll - distance > 2;
    const fadeLeft = cards.some(card => card.left < scrollLeft - 1 && card.right > scrollLeft + 1);
    const fadeRight = cards.some(card => card.left < rightEdge - 1 && card.right > rightEdge + 1);

    setPosition(current =>
      current.previous === previous && current.next === next &&
      current.fadeLeft === fadeLeft && current.fadeRight === fadeRight
        ? current
        : { previous, next, fadeLeft, fadeRight }
    );
  }, []);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    const measure = () => {
      const scrollLeft = rail.scrollLeft;
      const bounds = rail.getBoundingClientRect();
      // Store card edges at scrollLeft = 0, including the negative RTL scroll range.
      const origin = bounds.left - scrollLeft;
      geometry.current = {
        width: bounds.width,
        maxScroll: Math.max(0, rail.scrollWidth - rail.clientWidth),
        cards: Array.from(rail.children, card => {
          const { left, right } = card.getBoundingClientRect();
          return { left: left - origin, right: right - origin };
        }),
      };
      updatePosition(scrollLeft);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(rail);
    return () => observer.disconnect();
  }, [items, updatePosition]);

  const move = (direction: number) => {
    const rail = railRef.current;
    const first = rail?.firstElementChild;
    if (!rail || !first) return;
    const step = first.getBoundingClientRect().width + parseFloat(getComputedStyle(rail).columnGap || "0");
    rail.scrollBy({ left: direction * step, behavior: reduced ? "instant" : "smooth" });
  };

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    if (drag.current.active) {
      suppressClick.current = true;
      if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    }
    drag.current = null;
    delete event.currentTarget.dataset.dragging;
  };

  return (
    <div className="showcase8" role="region" aria-label="نمونه‌کارهای پاراگ" aria-roledescription="کاروسل">
      <div className="showcase8-heading">
        <SectionIntro
          className="showcase8-intro"
          align="start" label="نمونه‌کارها" title="داستان‌هایی از" accent="رشد واقعی"
          body="نگاهی به چند پروژه‌ای که از ایده تا نتیجه جلو بردیم."
          action={<div className="hidden shrink-0 lg:block"><SectionLink href="/portfolio" variant="secondary">مشاهده همه نمونه‌کارها</SectionLink></div>}
        />
        <div className="showcase8-controls">
          <button type="button" onClick={() => move(-1)} disabled={!position.next} aria-label="نمونه‌کار بعدی" aria-controls="home-portfolio-rail"><ArrowLeft size={18} strokeWidth={1.5} /></button>
          <button type="button" onClick={() => move(1)} disabled={!position.previous} aria-label="نمونه‌کار قبلی" aria-controls="home-portfolio-rail"><ArrowRight size={18} strokeWidth={1.5} /></button>
        </div>
      </div>

      <div className="showcase8-window" data-fade-left={position.fadeLeft} data-fade-right={position.fadeRight}>
        <div
          id="home-portfolio-rail"
          ref={railRef}
          className="showcase8-rail"
          dir="rtl"
          tabIndex={0}
          role="group"
          aria-label="برای مرور نمونه‌کارها به چپ یا راست حرکت کنید"
          data-lenis-prevent-horizontal
          onScroll={event => updatePosition(event.currentTarget.scrollLeft)}
          onPointerDown={event => {
            if (event.pointerType !== "mouse" || event.button !== 0) return;
            suppressClick.current = false;
            drag.current = { x: event.clientX, left: event.currentTarget.scrollLeft, active: false };
          }}
          onPointerMove={event => {
            const start = drag.current;
            if (!start) return;
            const delta = start.x - event.clientX;
            if (!start.active && Math.abs(delta) < 6) return;
            if (!start.active) { start.active = true; event.currentTarget.setPointerCapture(event.pointerId); event.currentTarget.dataset.dragging = "true"; }
            event.preventDefault();
            event.currentTarget.scrollLeft = start.left + delta;
          }}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onPointerLeave={event => { if (!drag.current?.active) endDrag(event); }}
          onClickCapture={event => { if (suppressClick.current) { event.preventDefault(); event.stopPropagation(); suppressClick.current = false; } }}
          onKeyDown={event => {
            if (event.target !== event.currentTarget) return;
            if (event.key === "ArrowLeft" || event.key === "ArrowRight") { event.preventDefault(); move(event.key === "ArrowLeft" ? -1 : 1); }
          }}
        >
          {items.map((item, index) => <HomePortfolioCard key={item.slug} item={item} index={index} />)}
        </div>
        <span className="showcase8-edge showcase8-edge-left" aria-hidden="true" />
        <span className="showcase8-edge showcase8-edge-right" aria-hidden="true" />
      </div>
    </div>
  );
}
