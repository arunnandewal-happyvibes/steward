import type { Metadata, Viewport } from "next";
import { Manrope, Newsreader } from "next/font/google";
import { ProtoProvider } from "@/lib/store";
import "./globals.css";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });
const newsreader = Newsreader({ subsets: ["latin"], variable: "--font-newsreader", style: ["normal"], display: "swap" });

export const metadata: Metadata = {
  title: "Steward",
  description: "Committee workspace for Lakeview Residency (prototype with sample data)",
  applicationName: "Steward",
  icons: { icon: "/logo-mark.svg", apple: "/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Steward", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

// viewportFit "cover" lets the installed app use the full screen; safe-area insets in globals.css keep content clear of notches.
export const viewport: Viewport = { themeColor: "#1E4D3A", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${manrope.variable} ${newsreader.variable}`}>
      <body className="min-h-screen bg-ivory text-charcoal">
        <ProtoProvider>{children}</ProtoProvider>
      </body>
    </html>
  );
}
