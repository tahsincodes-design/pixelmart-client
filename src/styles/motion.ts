import type { Transition } from "motion/react";

export const motionDurations = {
  fast: 0.12,
  base: 0.18,
  slow: 0.26,
  reveal: 0.36,
} as const;

type BezierDefinition = [number, number, number, number];

export const motionEasings: Record<"standard" | "exit", BezierDefinition> = {
  standard: [0.2, 0, 0, 1],
  exit: [0.4, 0, 1, 1],
};

export const motionTransitions = {
  fast: { duration: motionDurations.fast, ease: motionEasings.standard },
  base: { duration: motionDurations.base, ease: motionEasings.standard },
  slow: { duration: motionDurations.slow, ease: motionEasings.standard },
  reveal: { duration: motionDurations.reveal, ease: motionEasings.standard },
  exit: { duration: motionDurations.fast, ease: motionEasings.exit },
} satisfies Record<string, Transition>;
