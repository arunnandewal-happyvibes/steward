import type { Metadata, Viewport } from "next";
import { Manrope, Newsreader } from "next/font/google";
import { ProtoProvider } from "@/lib/store";
import "./globals.css";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });
const newsreader = Newsreader({ subsets: ["latin"], variable: "--font-newsreader", style: ["normal"], display: "swap" });

export const metadata: Metadata = {
  title: "Steward",
  description: "Committee workspace for Lakeview Residency (prototype with sample data)",
  icons: { icon: "/logo-mark.svg" },
};

export const viewport: Viewport = { themeColor: "#1E4D3A", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${manrope.variable} ${newsreader.variable}`}>
      <body className="min-h-screen bg-ivory text-charcoal">
        <ProtoProvider>{children}</ProtoProvider>
      </body>
    </html>
  );
}
