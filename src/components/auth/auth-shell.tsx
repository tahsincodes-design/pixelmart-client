"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { Logo, LogoMark } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { motionTransitions } from "@/styles/motion";

/**
 * Auth pages sit on theme-aware surfaces (white in Warm Ivory). The raster
 * wordmark is cream and only reads on the dark Emerald surface, so in light
 * theme we swap to the vector mark plus ink-coloured heading-font wordmark.
 */
function AuthLogo() {
  return (
    <>
      <span className="inline-flex [html[data-theme=light]_&]:hidden">
        <Logo />
      </span>
      <span className="hidden items-center gap-2 [html[data-theme=light]_&]:inline-flex">
        <LogoMark className="size-8" />
        <span
          aria-hidden="true"
          className="font-heading text-xl font-bold leading-none tracking-[-0.04em] text-foreground"
        >
          PixelMart
        </span>
      </span>
    </>
  );
}

type AuthShellProps = {
  children: ReactNode;
};

export function AuthShell({ children }: AuthShellProps) {
  return (
    <main className="min-h-svh bg-canvas">
      <div className="grid min-h-svh lg:grid-cols-[5fr_7fr]">
        <aside className="relative hidden min-h-svh overflow-hidden border-r border-default bg-surface lg:flex lg:flex-col lg:justify-between lg:px-12 lg:py-10 xl:px-16">
          <ThemeToggle className="absolute right-8 top-8 z-10 xl:right-12" />
          <Link
            href="/"
            aria-label="PixelMart home"
            className="relative z-10 inline-flex w-fit rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus-ring"
          >
            <AuthLogo />
          </Link>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 bottom-20"
          >
            <LogoMark className="size-[min(34vw,23rem)] opacity-[0.12]" />
          </div>

          <div className="relative z-10 max-w-[34rem] pb-10">
            <p className="mb-5 text-label text-secondary">
              A marketplace for independent makers
            </p>
            <h2 className="max-w-[10ch] font-heading text-display-l font-bold tracking-[-0.04em]">
              A good idea deserves a good home.
            </h2>
            <p className="mt-6 max-w-measure-deck text-body text-secondary">
              Find digital work made with care, and make room for the next
              thing you want to create.
            </p>
          </div>

          <p className="relative z-10 text-body-sm text-muted-foreground">
            Discover. Make. Keep going.
          </p>
        </aside>

        <section className="flex min-h-svh flex-col bg-canvas">
          <header className="container-page flex h-20 items-center justify-between lg:hidden">
            <Link
              href="/"
              aria-label="PixelMart home"
              className="rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus-ring"
            >
              <AuthLogo />
            </Link>
            <div className="flex items-center gap-2">
              <ThemeToggle className="lg:hidden" />
              <Link
                href="/"
                className="rounded-sm px-2 py-2 text-body-sm text-secondary underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
              >
                Back to store
              </Link>
            </div>
          </header>

          <div className="flex flex-1 items-center px-gutter pb-12 pt-6 sm:px-6 lg:px-[clamp(48px,8vw,128px)] lg:py-12">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={motionTransitions.reveal}
              className="mx-auto w-full max-w-auth lg:mx-0"
            >
              {children}
            </motion.div>
          </div>
        </section>
      </div>
    </main>
  );
}
