import type { Metadata } from "next";
import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";

import "./globals.css";
import { CrispProvider } from "@/components/crisp-provider";
import { ModalProvider } from "@/components/modal-provider";
import { ThemeProvider } from "@/components/theme-provider";
import { ToasterProvider } from "@/components/toaster-provider";
import { CommandMenu } from "@/components/command-menu";

const sans = Instrument_Sans({ subsets: ["latin"], variable: "--font-sans" });
const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display" });

export const metadata: Metadata = {
  metadataBase: new URL("https://smartai-omega-two.vercel.app"),
  title: "SmartAI",
  description: "One AI workspace: ask once and an agent picks the tools, checks each result, and chains them.",
  // Link previews (LinkedIn, Slack, X, iMessage). The image is app/opengraph-image.png.
  openGraph: {
    type: "website",
    siteName: "SmartAI",
    title: "SmartAI: ask once, an agent picks the tools",
    description: "One AI workspace: ask once and an agent picks the tools, checks each result, and chains them.",
    url: "/",
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider>
      <html lang="en" suppressHydrationWarning>
        <CrispProvider />
        <body className={`${sans.variable} ${display.variable}`}>
          <ThemeProvider>
            <ModalProvider />
            <ToasterProvider />
            <CommandMenu />
            {children}
          </ThemeProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
