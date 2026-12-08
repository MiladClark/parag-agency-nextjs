"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useScroll, useSpring, useTransform } from "motion/react";
import type { PageHero } from "../../content/types";
import { useMediaQuery } from "../../lib/useMediaQuery";
import { CinematicHero } from "./CinematicHero";
import { ManifestoReveal } from "./ManifestoReveal";
import { NEON_HERO_TILT, NeonInfinity } from "./NeonInfinity";

type FlightGeometry = {
  sourceWidth: number;
  sourceY: number;
  offsetX: number;
  landingY: number;
  landingScale: number;
  trigger: number;
  stickyStart: number;
  stickyEnd: number;
  viewportHeight: number;
};

const landingRotation = -NEON_HERO_TILT;
const mix = (from: number, to: number, progress: number) => from + (to - from) * progress;

function flightTransform(scroll: number, progress: number, geometry: FlightGeometry) {
  if (progress <= 0) return "none";

  const { sourceY, offsetX, landingY, landingScale, stickyStart, stickyEnd, viewportHeight } = geometry;
  // Track the landing point in flight. The manifesto owns the visual once it lands.
  const stickyTop = Math.max(stickyStart, Math.min(scroll, stickyEnd));
  const distanceY = stickyTop + landingY - sourceY;
  const lift = Math.sin(Math.PI * progress) ** 2;
  const y = distanceY * progress - viewportHeight * 0.055 * lift;
  const angle = landingRotation * progress - 10 * Math.sin(2 * Math.PI * progress) * (1 - progress);
  const scale = mix(1, landingScale, progress) * (1 + 0.05 * lift);

  return `translate3d(${offsetX * progress}px, ${y}px, 0) rotate(${angle}deg) scale(${scale})`;
}

export function HomeIntro({ hero }: { hero: PageHero }) {
  const heroRef = useRef<HTMLElement>(null);
  const manifestoRef = useRef<HTMLElement>(null);
  const sourceRef = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const landingRef = useRef<HTMLDivElement>(null);
  const [landingPose, setLandingPose] = useState<{ width: number; scale: number } | null>(null);
  const [hasDeparted, setHasDeparted] = useState(false);
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)", true);
  const geometry = useMotionValue<FlightGeometry | null>(null);
  const flight = useSpring(0, { stiffness: 90, damping: 19, restDelta: 0.001 });
  const { scrollY } = useScroll();
  const transform = useTransform(() => {
    const scroll = scrollY.get();
    const progress = Math.min(1, flight.get());
    const layout = geometry.get();
    return layout ? flightTransform(scroll, progress, layout) : "none";
  });

  useEffect(() => {
    const source = sourceRef.current;
    const heroSection = heroRef.current;
    const manifesto = manifestoRef.current;
    const sticky = stickyRef.current;
    const landing = landingRef.current;
    if (reduced || !source || !heroSection || !manifesto || !sticky || !landing) return;

    let initialized = false;
    let inManifesto = false;
    let docked = false;
    const dock = ({ sourceWidth, landingScale }: FlightGeometry) => {
      docked = true;
      setLandingPose(current =>
        current?.width === sourceWidth && current.scale === landingScale
          ? current
          : { width: sourceWidth, scale: landingScale }
      );
    };

    const updateTarget = (scroll: number) => {
      const layout = geometry.get();
      if (!layout) return;
      // A small return margin keeps the animation stable near the threshold.
      const reached = scroll >= layout.trigger - (inManifesto ? 24 : 0);
      if (!initialized) {
        initialized = true;
        inManifesto = reached;
        flight.jump(reached ? 1 : 0);
        if (reached) {
          setHasDeparted(true);
          dock(layout);
        } else {
          setLandingPose(null);
        }
      } else if (inManifesto !== reached) {
        inManifesto = reached;
        if (reached) {
          setHasDeparted(true);
        } else {
          docked = false;
          setLandingPose(null);
        }
        flight.set(reached ? 1 : 0);
      }
    };

    const measure = () => {
      const scroll = window.scrollY;
      const from = source.getBoundingClientRect();
      const to = landing.getBoundingClientRect();
      const section = manifesto.getBoundingClientRect();
      const panel = sticky.getBoundingClientRect();
      if (!from.width || !panel.height) return;

      const stickyStart = section.top + scroll;
      const viewportHeight = panel.height;
      const landingY = to.top + to.height / 2 - panel.top;
      const layout = {
        sourceWidth: from.width,
        sourceY: from.top + from.height / 2 + scroll,
        offsetX: to.left + to.width / 2 - from.left - from.width / 2,
        landingY,
        landingScale: Math.min(1, to.width / from.width),
        trigger: Math.max(0, stickyStart + landingY - viewportHeight * 0.8),
        stickyStart,
        stickyEnd: Math.max(stickyStart, section.bottom + scroll - viewportHeight),
        viewportHeight,
      };
      geometry.set(layout);
      updateTarget(scroll);
      if (docked) dock(layout);
    };
    measure();
    const unsubscribe = scrollY.on("change", updateTarget);
    const stopDocking = flight.on("animationComplete", () => {
      const layout = geometry.get();
      if (inManifesto && layout) dock(layout);
    });
    const observer = new ResizeObserver(measure);
    [source, heroSection, manifesto, sticky, landing, landing.parentElement].forEach(element => {
      if (element) observer.observe(element);
    });
    return () => {
      unsubscribe();
      stopDocking();
      observer.disconnect();
      flight.stop();
    };
  }, [flight, geometry, reduced, scrollY]);

  const settled = reduced ? null : landingPose;

  return (
    <>
      <CinematicHero
        hero={hero}
        sectionRef={heroRef}
        visual={
          <div ref={sourceRef} className="relative aspect-[2/1]">
            {!settled && (
              <motion.div aria-hidden="true" className="pointer-events-none absolute inset-0" style={reduced ? undefined : { transform }}>
                <NeonInfinity enter={!hasDeparted} />
              </motion.div>
            )}
          </div>
        }
      />
      <ManifestoReveal
        sectionRef={manifestoRef}
        stickyRef={stickyRef}
        landingRef={landingRef}
        landingVisual={settled && (
          <div
            className="absolute top-1/2 left-1/2"
            style={{
              width: settled.width,
              transform: `translate(-50%, -50%) rotate(${landingRotation}deg) scale(${settled.scale})`,
            }}
          >
            <NeonInfinity enter={false} breathe={false} />
          </div>
        )}
      />
    </>
  );
}
