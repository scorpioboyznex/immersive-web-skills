import type { Metadata } from "next";
import { Archivo, Bricolage_Grotesque, Fraunces, IBM_Plex_Mono } from "next/font/google";
import { MotionProvider } from "@/components/motion-context";
import "./globals.css";

// Display: Bricolage Grotesque (OFL) — ink-trap grotesk for monumental
// signage. Body: Archivo (OFL, width axis) stays quiet. Mono only for
// real data. next/font self-hosts and subsets at build time — no
// runtime request to Google, no layout shift.
const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  axes: ["opsz", "wdth"],
  variable: "--font-bricolage",
  display: "swap",
});

const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-grotesk",
  display: "swap",
});

// Accent serif (OFL): one italic word per headline ("space.", "free.")
// so the display voice has a letterform you can remember (audit round 2).
const fraunces = Fraunces({
  subsets: ["latin"],
  style: ["italic"],
  variable: "--font-serif",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://immersive-web-skills.vercel.app"),
  title: "immersive-web-skills: weave a website in space",
  description:
    "Nine lean skills that teach any AI to art-direct, build, and audit an immersive 3D website: R3F scenes with GPU gates, a 375px mobile standard, and a real-render taste audit. This page is the proof — a loom weaving a website in space, one shuttle pass per skill.",
  openGraph: {
    title: "immersive-web-skills — weave a website in space",
    description:
      "Nine skills. Any AI. One pattern card. Vibe code an immersive 3D website that survives a phone.",
    type: "website",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Nine pattern-card holes, one blue thread, a loom weaving bone cloth in a dark room" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "immersive-web-skills — weave a website in space",
    description: "Nine skills. Any AI. One pattern card.",
    images: ["/og.png"],
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareSourceCode",
  name: "immersive-web-skills",
  description:
    "A lean set of nine agent skills for building immersive 3D websites with art direction, performance budgets, and a real-render audit gate. The starter weaves a website on a nine-thread loom: one procedural React Three Fiber canvas, nine pattern cards, one blue thread.",
  programmingLanguage: "TypeScript",
  license: "https://opensource.org/licenses/MIT",
  codeRepository: "https://github.com/scorpioboyznex/immersive-web-skills",
  runtimePlatform: "Next.js, React Three Fiber",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${bricolage.variable} ${archivo.variable} ${fraunces.variable} ${plexMono.variable}`}
    >
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
