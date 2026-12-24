"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { motionTransitions } from "@/styles/motion";

export function RouteTransition({ children }: { children: ReactNode }) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.div
      initial={shouldReduceMotion ? false : { opacity: 0.82 }}
      animate={{ opacity: 1 }}
      transition={shouldReduceMotion ? { duration: 0 } : motionTransitions.slow}
    >
      {children}
    </motion.div>
  );
}
