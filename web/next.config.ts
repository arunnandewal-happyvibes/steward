import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  // The repo has a lockfile in a parent folder; pin the app root so builds stay inside web/.
  outputFileTracingRoot: path.join(__dirname),
  // The dev badge sits over the mobile bottom navigation; build errors still show as an overlay.
  devIndicators: false,
  // Keep metadata (including the web app manifest link) in <head> on every page. Without this, pages
  // with a dynamic address stream it into <body>, and browsers then don't offer to install the app.
  htmlLimitedBots: /.*/,
};

export default nextConfig;
