import type { NextConfig } from "next";
import path from "path";

/**
 * STATIC_EXPORT=1 builds the app as plain files for a static host (GitHub Pages). There is no server,
 * so nothing runs server-side in production. NEXT_PUBLIC_BASE_PATH is the folder it is served from.
 */
const staticExport = process.env.STATIC_EXPORT === "1";
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || undefined;

const nextConfig: NextConfig = {
  // The repo has a lockfile in a parent folder; pin the app root so builds stay inside web/.
  outputFileTracingRoot: path.join(__dirname),
  // The dev badge sits over the mobile bottom navigation; build errors still show as an overlay.
  devIndicators: false,
  // Keep metadata (including the web app manifest link) in <head> on every page. Without this, pages
  // with a dynamic address stream it into <body>, and browsers then don't offer to install the app.
  htmlLimitedBots: /.*/,
  ...(staticExport ? { output: "export" as const, trailingSlash: true } : {}),
  basePath,
};

export default nextConfig;
