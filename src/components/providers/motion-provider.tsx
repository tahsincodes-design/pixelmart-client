"use client";

import { useEffect, type ReactNode } from "react";
import { MotionConfig } from "motion/react";
import Lenis from "lenis";

type MotionProviderProps = { children: ReactNode };

export function MotionProvider({ children }: MotionProviderProps) {
  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reducedMotion.matches) return;

    const lenis = new Lenis({ smoothWheel: true, lerp: 0.12, wheelMultiplier: 0.9 });
    let frame = 0;
    let running = false;
    const stop = () => {
      running = false;
      window.cancelAnimationFrame(frame);
    };
    const animate = (time: number) => {
      if (!running || document.hidden) return;
      lenis.raf(time);
      frame = window.requestAnimationFrame(animate);
    };
    const start = () => {
      if (running || document.hidden) return;
      running = true;
      frame = window.requestAnimationFrame(animate);
    };
    const onVisibilityChange = () => {
      if (document.hidden) stop();
      else start();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    start();

    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      lenis.destroy();
    };
  }, []);

  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
