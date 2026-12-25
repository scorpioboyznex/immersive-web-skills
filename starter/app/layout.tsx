import type { Metadata } from "next";
import { Archivo, IBM_Plex_Mono } from "next/font/google";
import { MotionProvider } from "@/components/motion-context";
import "./globals.css";

// One grotesk for display and text (Archivo variable, width axis for the
// footer wordmark); mono only for real data. next/font self-hosts and
// subsets at build time — no runtime request to Google, no layout shift.
const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-grotesk",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "immersive-web-skills: 3D websites that survive a phone",
  description:
    "Nine lean skills that teach any AI to art-direct, build, and audit an immersive 3D website: R3F scenes with GPU gates, a 375px mobile standard, and a real-render taste audit. Scroll the tail — this page is the living proof.",
  openGraph: {
    title: "immersive-web-skills",
    description:
      "Vibe code an immersive 3D website with any AI. That survives a phone.",
    type: "website",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareSourceCode",
  name: "immersive-web-skills",
  description:
    "A lean set of nine agent skills for building immersive 3D websites with art direction, performance budgets, and a real-render audit gate.",
  programmingLanguage: "TypeScript",
  license: "https://opensource.org/licenses/MIT",
  codeRepository: "https://github.com/scorpioboyznex/immersive-web-skills",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${archivo.variable} ${plexMono.variable}`}>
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
