import { Suspense, type ReactNode } from "react";
import { PublicFooter } from "@/components/layout/public-footer";
import { PublicHeader } from "@/components/layout/public-header";
import { CartProvider } from "@/components/providers/cart-provider";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <CartProvider>
      <div className="flex min-h-svh flex-col bg-canvas">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-toast focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-sm focus:border focus:border-strong focus:bg-surface focus:px-4 focus:text-button focus:text-foreground focus:outline-2 focus:outline-offset-2 focus:outline-focus-ring"
        >
          Skip to main content
        </a>
        {/* Header and footer read pathname/session at runtime; Cache Components
            requires them to stream inside a Suspense boundary. */}
        <Suspense
          fallback={
            <header className="sticky top-0 z-header border-b border-default bg-canvas">
              <div className="container-page h-14 lg:h-16" />
            </header>
          }
        >
          <PublicHeader />
        </Suspense>
        <div className="flex-1">{children}</div>
        <Suspense
          fallback={
            <footer
              aria-hidden="true"
              className="border-t border-default bg-canvas"
            >
              <div className="container-page h-64 lg:h-56" />
            </footer>
          }
        >
          <PublicFooter />
        </Suspense>
      </div>
    </CartProvider>
  );
}
