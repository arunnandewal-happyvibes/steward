import type { Metadata, Viewport } from "next";
import { Manrope, Newsreader } from "next/font/google";
import { AuthProvider } from "@/lib/auth";
import { ProtoProvider } from "@/lib/store";
import { TelemetryTracker } from "@/lib/telemetry";
import "./globals.css";
import { asset } from "@/lib/site";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });
const newsreader = Newsreader({ subsets: ["latin"], variable: "--font-newsreader", style: ["normal"], display: "swap" });

export const metadata: Metadata = {
  title: "Steward",
  description: "Committee workspace for housing societies. Early access with sample data.",
  // Shared by link only until the trademark check is done; search engines are asked not to list it.
  robots: { index: false, follow: false },
  applicationName: "Steward",
  icons: { icon: asset("/logo-mark.svg"), apple: asset("/apple-touch-icon.png") },
  appleWebApp: { capable: true, title: "Steward", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

// viewportFit "cover" lets the installed app use the full screen; safe-area insets in globals.css keep content clear of notches.
export const viewport: Viewport = { themeColor: "#1E4D3A", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${manrope.variable} ${newsreader.variable}`}>
      <body className="min-h-screen bg-ivory text-charcoal">
        <AuthProvider>
          <TelemetryTracker />
          <ProtoProvider>{children}</ProtoProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
