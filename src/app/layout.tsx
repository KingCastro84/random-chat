import type { Metadata } from "next";
import Script from "next/script";
import Link from "next/link";
import "./globals.css";
import { Nav } from "@/components/Nav";
import { getSessionUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "random — say your day out loud",
  description:
    "Share your day, get matched with a stranger, talk it out. No profiles, no memory, no algorithm. Just people.",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  const adSenseClient = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;

  return (
    <html lang="en" className="grain">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,300..800&family=Instrument+Sans:ital,wght@0,400..700;1,400..600&family=Space+Grotesk:wght@400..700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-paper font-body text-ink antialiased">
        {adSenseClient && (
          <Script
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adSenseClient}`}
            strategy="afterInteractive"
            crossOrigin="anonymous"
          />
        )}

        <Nav user={user} />

        <main className="min-h-[calc(100vh-4rem)]">{children}</main>

        <footer className="mt-16 border-t-2 border-ink bg-cream">
          <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="font-display text-2xl font-bold leading-none">
                random<span className="text-signal">✳</span>
              </p>
              <p className="mt-2 max-w-sm text-sm text-ink-soft">
                Humans only. No profiles, no algorithm, no memory — matches
                dissolve when you do. Ads keep the lights on.
              </p>
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-2 font-ui text-[11px] uppercase tracking-[0.16em] text-ink-soft">
              <Link href="/" className="hover:text-signal">
                the feed
              </Link>
              <Link href="/match" className="hover:text-signal">
                the shuffle
              </Link>
              <Link href="/monetize" className="hover:text-signal">
                the money table
              </Link>
              <span className="text-ink-faint">
                © {new Date().getFullYear()} random
              </span>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
