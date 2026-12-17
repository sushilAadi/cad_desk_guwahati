import { InlineScript } from "@/components/inline-script";
import type { Metadata } from "next";
import { Anton, Geist, Geist_Mono } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import { Agentation } from "agentation";
import { SITE_URL } from "@/lib/site";
import { CrosshairSections } from "@/components/crosshair-sections";
import { Analytics } from "@/components/analytics";

const plexSans = Geist({
  variable: "--font-plex-sans",
  subsets: ["latin"],
  display: "swap",
});

// Anton is far narrower than any fallback, so swapping wraps headings onto extra lines and shifts the page (CLS).
// "block" hides heading text briefly until the preloaded font arrives instead.
const display = Anton({
  variable: "--font-display",
  weight: "400",
  subsets: ["latin"],
  display: "block",
});

const plexMono = Geist_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  display: "swap",
});

// Paragraph font, taken from the uraniam_fitness project. Used for <p> text only (see globals.css); headings keep Anton.
const matangi = localFont({
  src: "./fonts/matangi-latin.woff2",
  variable: "--font-matangi",
  weight: "300 900",
  style: "normal",
  display: "swap",
});

const description =
  "CAD Desk Guwahati (NEEED ASSOCIATES) is a CAD/CAM and IT training institute at Noonmati, Guwahati, offering 66+ courses across Civil/Architecture, Mechanical, Electrical, CS/IT, and Creative Arts.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "CAD Desk Guwahati | CAD/CAM & IT Training Institute, Noonmati",
    template: "%s | CAD Desk Guwahati",
  },
  description,
  keywords: [
    "CAD training Guwahati",
    "CAM course Guwahati",
    "AutoCAD course Guwahati",
    "SOLIDWORKS training",
    "Revit training",
    "IT training institute Noonmati",
  ],
  alternates: { canonical: "/" },
  // Google Search Console "HTML tag" code, set in Vercel; no tag when empty
  verification: { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION },
  openGraph: {
    type: "website",
    siteName: "CAD Desk Guwahati",
    locale: "en_IN",
    url: "/",
    title: "CAD Desk Guwahati | CAD/CAM & IT Training Institute",
    description,
    images: ["/images/hero/categories-collage.webp"],
  },
  twitter: {
    card: "summary_large_image",
    title: "CAD Desk Guwahati | CAD/CAM & IT Training Institute",
    description,
    images: ["/images/hero/categories-collage.webp"],
  },
  robots: { index: true, follow: true },
  // iPhone "Add to Home Screen": open full-screen with the site name
  appleWebApp: { capable: true, title: "CAD Desk", statusBarStyle: "black-translucent" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${plexSans.variable} ${plexMono.variable} ${display.variable} ${matangi.variable} h-full antialiased`}
    >
      <head>
        {/* Set the saved theme before first paint so dark mode doesn't flash. Admin stays light. */}
        <InlineScript html={`try{if(localStorage.getItem("theme")!=="light"&&!location.pathname.startsWith("/admin"))document.documentElement.classList.add("dark")}catch(e){}`} />
      </head>
      <body className="min-h-full flex flex-col">{children}
        <CrosshairSections />
        <Analytics />
        {process.env.NODE_ENV === "development" && <Agentation />}
      </body>
    </html>
  );
}
