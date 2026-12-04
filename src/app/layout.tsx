import type { Metadata } from "next";
import { Geist_Mono, Hanken_Grotesk, Newsreader } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  display: "swap",
});

const hanken = Hanken_Grotesk({
  variable: "--font-hanken",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Tasiri House — EKO TV & The City TV",
  description:
    "Tasiri House — Nigerian stories, documentaries and live channels across EKO TV and The City TV.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${newsreader.variable} ${hanken.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="selection:bg-eko/15 selection:text-eko flex min-h-full flex-col font-sans">
        {children}
        <Toaster theme="light" position="bottom-right" />
      </body>
    </html>
  );
}
