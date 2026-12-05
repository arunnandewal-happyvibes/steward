import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  // The repo has a lockfile in a parent folder; pin the app root so builds stay inside web/.
  outputFileTracingRoot: path.join(__dirname),
  // The dev badge sits over the mobile bottom navigation; build errors still show as an overlay.
  devIndicators: false,
};

export default nextConfig;
