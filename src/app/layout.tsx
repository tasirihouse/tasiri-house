import type { Metadata, Viewport } from "next";
import { Geist_Mono, Hanken_Grotesk, Newsreader } from "next/font/google";
import Script from "next/script";
import { InstallPrompt } from "@/components/pwa/install-prompt";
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

export const viewport: Viewport = {
  themeColor: "#9a4a2e",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  applicationName: "Tasiri House",
  title: "Tasiri House — EKO TV & The City TV",
  description:
    "Tasiri House — Nigerian stories, documentaries and live channels across EKO TV and The City TV.",
  appleWebApp: {
    capable: true,
    title: "Tasiri House",
    statusBarStyle: "default",
  },
  other: {
    "apple-mobile-web-app-capable": "yes",
  },
  icons: {
    icon: [
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      {
        url: "/icons/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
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
        <Script id="tasiri-pwa-capture" strategy="beforeInteractive">
          {`window.addEventListener("beforeinstallprompt",function(event){event.preventDefault();window.__tasiriInstallPrompt=event;window.dispatchEvent(new Event("tasiri-install-ready"));});`}
        </Script>
        {children}
        <InstallPrompt />
        <Toaster theme="light" position="bottom-right" />
      </body>
    </html>
  );
}
