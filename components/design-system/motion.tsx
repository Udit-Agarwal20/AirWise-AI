"use client";

import { LazyMotion, MotionConfig, type MotionProps, useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import type { ReactNode, Ref } from "react";

const features = () => import("./motion-features").then((module) => module.default);
const entry: MotionProps = { initial: { opacity: .86, y: 5 }, animate: { opacity: 1, y: 0 }, transition: { duration: .24 } };

export function InteractionMotion({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user"><LazyMotion features={features} strict>{children}</LazyMotion></MotionConfig>;
}

export function DockIndicator({ mobile }: { mobile?: boolean }) {
  return <m.span aria-hidden="true" className="dock-indicator" layoutId={mobile ? "mobile-dock-indicator" : "desktop-dock-indicator"}
    transition={{ type: "spring", stiffness: 430, damping: 34 }} />;
}

export function AnswerEntry({ children, ref, tabIndex }: { children: ReactNode; ref?: Ref<HTMLLIElement>; tabIndex?: number }) {
  const reduced = useReducedMotion();
  return <m.li {...entry} initial={reduced ? false : entry.initial} ref={ref} tabIndex={tabIndex}>{children}</m.li>;
}

export function StepEntry({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  return <m.div className="step-entry" {...entry} initial={reduced ? false : entry.initial}>{children}</m.div>;
}

export function PageEntry({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  return <m.header className="page-header" {...entry} initial={reduced ? false : entry.initial}>{children}</m.header>;
}
