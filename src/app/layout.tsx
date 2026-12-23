import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import type { ReactNode } from "react";
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { AppProviders } from "@/components/providers/app-providers";
import { SiteShell } from "@/components/layout/site-shell";
import { cn } from "@/lib/utils";
import { DEFAULT_THEME, themeInitScript } from "@/lib/theme";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

const jetBrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "PixelMart",
    template: "%s | PixelMart",
  },
  description:
    "PixelMart is an AI-powered, multi-vendor marketplace for digital products.",
  applicationName: "PixelMart",
  icons: {
    icon: "/icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#163021",
  colorScheme: "dark light",
};

function SiteShellFallback({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col bg-canvas">
      <header
        aria-hidden="true"
        className="sticky top-0 z-header border-b border-default bg-canvas"
      >
        <div className="container-page h-14 lg:h-16" />
      </header>
      <div className="flex-1">{children}</div>
      <footer
        aria-hidden="true"
        className="border-t border-default bg-canvas"
      >
        <div className="container-page h-64 lg:h-56" />
      </footer>
    </div>
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme={DEFAULT_THEME}
      suppressHydrationWarning
      className={cn(inter.variable, plusJakartaSans.variable, jetBrainsMono.variable)}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-svh bg-background font-sans text-foreground antialiased">
        <AppProviders>
          <Suspense fallback={<SiteShellFallback>{children}</SiteShellFallback>}>
            <SiteShell>{children}</SiteShell>
          </Suspense>
        </AppProviders>
      </body>
    </html>
  );
}
