import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Meetings Action Deck — Zoom Pro Summaries to Action-Ready Slide Decks",
  description:
    "Turn raw Zoom Pro AI summaries and learning transcripts into crisp 7-slide Action Decks with tracked tasks, spotlights, and 1-click PDF or WhatsApp recap export.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={plusJakarta.variable}>
      <body className="font-sans antialiased bg-[#f6f7fb] text-slate-900 min-h-screen overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
