"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { motion, useInView, useMotionValueEvent, useScroll, useTransform, type MotionValue } from "motion/react";
import { journeySteps } from "../../content/data/home";
import { DESKTOP_QUERY, useMediaQuery } from "../../lib/useMediaQuery";
import { buildJourneyGeometry, JOURNEY_ENTRY_X, JOURNEY_EXIT_X } from "../../lib/journeyGeometry";
import { ShineText } from "../ui/ShineText";
import "./journey-steps.css";

const artwork = ["discovery", "strategy", "creativity", "growth"];
const tilts = [-8, 7, -6, 5];
// Photographic renders: default quality 75 (q90 cost ~35% more bytes for no
// visible gain). Square art drawn with object-fit: contain, so the rendered
// width is the smaller of its column and its height.
const PINNED_ART_SIZES = "(min-width: 1280px) 600px, 48vw"; // min(65svh, 600px) tall, 1.1fr column
const CAROUSEL_ART_SIZES = "(min-width: 728px) 360px, 50vw"; // clamp(190px, 36svh, 360px) tall, capped by the panel width
const STATIC_ART_SIZES = "(min-width: 728px) 400px, (min-width: 419px) 55vw, 230px"; // clamp(230px, 55vw, 400px) tall

function JourneyHeading() {
  return <h2 id="journey-title" className="journey-heading">چطور برند شما را <span className="text-gradient">رشد می‌دهیم</span></h2>;
}

/**
 * Desktop: pinned 3D journey. Phones and tablets: the same idea in a phone
 * layout, a carousel driven by the page scroll (no sideways swipe). Reduced
 * motion: the four steps stacked, nothing moves.
 */
export function JourneySteps() {
  const desktop = useMediaQuery(DESKTOP_QUERY);
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  if (reduced) return <StaticJourney />;
  return desktop ? <PinnedJourney /> : <CarouselJourney />;
}

function PinnedJourney() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(0);
  const [active, setActive] = useState(0);
  const [size, setSize] = useState({ w: 1280, h: 800 });
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end end"] });
  const { scrollYProgress: entryDrawn } = useScroll({ target: sectionRef, offset: ["start center", "start start"] });
  const { scrollYProgress: exitDrawn } = useScroll({ target: sectionRef, offset: ["end end", "end center"] });
  // Panels 2-4 sit beside the sticky stage, clipped by its overflow, so native
  // lazy loading would only start each one as it slides in. Load all four
  // once the section is within a viewport of the screen instead.
  const near = useInView(sectionRef, { once: true, margin: "100% 0px" });
  // Direct scroll mapping: no chapter holds, easing plateaus, or snapping.
  const chapter = scrollYProgress;
  const x = useTransform(chapter, value => -value * size.w * 3);

  useMotionValueEvent(chapter, "change", value => {
    const next = Math.min(3, Math.max(0, Math.round(value * 3)));
    if (next !== activeRef.current) {
      activeRef.current = next;
      setActive(next);
    }
  });

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const observer = new ResizeObserver(() => setSize({ w: stage.clientWidth, h: stage.clientHeight }));
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  const { w, h } = size;
  const { entry, middle, exit } = buildJourneyGeometry(w, h);

  return (
    <section ref={sectionRef} className="journey-sequence journey-sequence-pinned" aria-labelledby="journey-title" data-journey-mode="pinned">
      <span data-journey-node className="journey-boundary journey-boundary-entry" style={{ left: `${JOURNEY_ENTRY_X * 100}%` }} aria-hidden />
      <span data-journey-node className="journey-boundary journey-boundary-exit" style={{ left: `${JOURNEY_EXIT_X * 100}%` }} aria-hidden />
      <div ref={stageRef} className="journey-stage">
        <div className="journey-heading-wrap"><JourneyHeading /></div>
        <motion.div className="journey-track" style={{ x }} dir="ltr">
          <svg className="journey-thread" viewBox={`0 0 ${w * 4} ${h}`} preserveAspectRatio="none" fill="none" aria-hidden>
            <motion.path d={entry} stroke="var(--accent)" strokeWidth="1" strokeOpacity="0.4" strokeLinecap="round" style={{ pathLength: entryDrawn }} />
            <motion.path d={middle} stroke="var(--accent)" strokeWidth="1" strokeOpacity="0.4" strokeLinecap="round" style={{ pathLength: chapter }} />
            <motion.path d={exit} stroke="var(--accent)" strokeWidth="1" strokeOpacity="0.4" strokeLinecap="round" style={{ pathLength: exitDrawn }} />
          </svg>
          {journeySteps.map((step, i) => <JourneyPanel key={step.index} index={i} progress={chapter} active={active === i} load={near} />)}
        </motion.div>
        <p className="sr-only" aria-live="polite">{journeySteps[active].title}</p>
      </div>
    </section>
  );
}

function JourneyPanel({ index, progress, active, load }: { index: number; progress: MotionValue<number>; active: boolean; load: boolean }) {
  const step = journeySteps[index];
  const local = useTransform(progress, value => value * 3 - index);
  const opacity = useTransform(local, [-0.85, -0.4, 0, 0.4, 0.85], [0.1, 0.65, 1, 0.65, 0.1]);
  const textY = useTransform(local, [-1, 0, 1], [40, 0, -40]);
  const textX = useTransform(local, [-1, 0, 1], [30, 0, -30]);
  const artX = useTransform(local, [-1, 0, 1], [-60, 0, 60]);
  const artY = useTransform(local, [-1, 0, 1], [35, 0, -35]);
  const rotateY = useTransform(local, [-1, 0, 1], [12, -6, -16]);
  const rotateZ = useTransform(local, [-1, 0, 1], [tilts[index] - 4, tilts[index], tilts[index] + 4]);
  const scale = useTransform(local, [-1, 0, 1], [0.92, 1.08, 0.94]);
  return (
    <article className="journey-panel" dir="rtl" aria-hidden={!active} style={{ perspective: 1400 }}>
      <motion.div className="journey-copy" style={{ y: textY, x: textX, opacity }}>
        <h3>{step.title}</h3>
        <p className="journey-description"><ShineText>{step.body}</ShineText></p>
      </motion.div>
      <motion.div className="journey-art" style={{ x: artX, y: artY, rotateY, rotateZ, scale, opacity }} aria-hidden>
        <Image src={`/images/journey/${artwork[index]}.webp`} alt="" width={900} height={900} sizes={PINNED_ART_SIZES} loading={load ? "eager" : "lazy"} draggable={false} />
      </motion.div>
    </article>
  );
}

/* Scroll position → step (0..3) with a short rest at every step: the first and
   last REST of each step-to-step stretch hold still so the text can be read,
   the middle slides with a smoothstep. */
const LAST_STEP = journeySteps.length - 1;
const REST = 0.18;
function restingSteps(progress: number) {
  const t = Math.min(LAST_STEP, Math.max(0, progress * LAST_STEP));
  const i = Math.min(LAST_STEP - 1, Math.floor(t));
  const m = Math.min(1, Math.max(0, (t - i - REST) / (1 - 2 * REST)));
  return i + m * m * (3 - 2 * m);
}

function CarouselJourney() {
  const sectionRef = useRef<HTMLElement>(null);
  const activeRef = useRef(0);
  const [active, setActive] = useState(0);
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end end"] });
  // Panels 2-4 are off to the side until they slide in; load them as the
  // section approaches instead of the moment each one enters.
  const near = useInView(sectionRef, { once: true, margin: "100% 0px" });
  const chapter = useTransform(scrollYProgress, restingSteps);
  // The track is four panels wide, so one panel is 25% of it.
  const x = useTransform(chapter, value => `${-value * 25}%`);

  useMotionValueEvent(chapter, "change", value => {
    const next = Math.min(LAST_STEP, Math.max(0, Math.round(value)));
    if (next !== activeRef.current) {
      activeRef.current = next;
      setActive(next);
    }
  });

  return (
    <section ref={sectionRef} className="journey-sequence journey-sequence-carousel" aria-labelledby="journey-title" data-journey-mode="carousel">
      <div className="journey-carousel-stage">
        <div className="journey-mobile-heading"><JourneyHeading /></div>
        {/* LTR wrapper: in the RTL page a 400%-wide track would hang off the
            right edge, putting every panel off screen to the left. */}
        <div className="journey-carousel-viewport" dir="ltr">
          <motion.div className="journey-carousel-track" style={{ x }}>
            {journeySteps.map((step, i) => <CarouselPanel key={step.index} index={i} chapter={chapter} active={active === i} load={near} />)}
          </motion.div>
        </div>
        <div className="journey-carousel-dots" aria-hidden>
          {journeySteps.map((step, i) => <span key={step.index} data-active={active === i || undefined} />)}
        </div>
        <p className="sr-only" aria-live="polite">{journeySteps[active].title}</p>
      </div>
    </section>
  );
}

function CarouselPanel({ index, chapter, active, load }: { index: number; chapter: MotionValue<number>; active: boolean; load: boolean }) {
  const step = journeySteps[index];
  const local = useTransform(chapter, value => value - index);
  const opacity = useTransform(local, [-1, -0.5, 0, 0.5, 1], [0.2, 0.6, 1, 0.6, 0.2]);
  const rotate = useTransform(local, [-1, 0, 1], [tilts[index] - 6, tilts[index], tilts[index] + 6]);
  const scale = useTransform(local, [-1, 0, 1], [0.9, 1, 0.9]);
  const textY = useTransform(local, [-1, 0, 1], [24, 0, -24]);
  return (
    <article className="journey-carousel-panel" dir="rtl" aria-hidden={!active}>
      <motion.div className="journey-carousel-art" style={{ rotate, scale, opacity }} aria-hidden>
        {/* Mounted only once the section is near, already eager: Chrome defers a
            lazy image that sits three screens to the side and does not retry it
            when `loading` later flips to eager, so the last step stayed empty. */}
        {load && <Image src={`/images/journey/${artwork[index]}.webp`} alt="" width={900} height={900} sizes={CAROUSEL_ART_SIZES} loading="eager" draggable={false} />}
      </motion.div>
      <motion.div className="journey-carousel-copy" style={{ y: textY, opacity }}>
        <h3>{step.title}</h3>
        <p className="journey-description"><ShineText>{step.body}</ShineText></p>
      </motion.div>
    </article>
  );
}

function StaticJourney() {
  return (
    <section className="journey-sequence journey-sequence-swipe" aria-labelledby="journey-title" data-journey-mode="static">
      <div className="journey-mobile-heading"><JourneyHeading /></div>
      <div className="journey-swipe-rail journey-static" aria-label="مراحل همکاری">
        {journeySteps.map((step, i) => (
          <article className="journey-swipe-panel" key={step.index} dir="rtl">
            <div className="journey-swipe-art" style={{ rotate: `${tilts[i]}deg` }} aria-hidden>
              <Image src={`/images/journey/${artwork[i]}.webp`} alt="" width={900} height={900} sizes={STATIC_ART_SIZES} draggable={false} />
            </div>
            <h3>{step.title}</h3>
            <p className="journey-description"><ShineText>{step.body}</ShineText></p>
          </article>
        ))}
      </div>
    </section>
  );
}
