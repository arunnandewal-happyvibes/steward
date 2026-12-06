import type { MetadataRoute } from "next";
import { asset, BASE_PATH } from "@/lib/site";

/** Generated once at build time, so it can be served from a static host. */
export const dynamic = "force-static";

/** Lets the prototype be installed and opened in its own window on a phone or laptop. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: `${BASE_PATH}/`,
    name: "Steward · Committee workspace",
    short_name: "Steward",
    description: "Committee workspace for Amberwood Enclave (early access, sample data)",
    start_url: `${BASE_PATH}/`,
    scope: `${BASE_PATH}/`,
    display: "standalone",
    orientation: "any",
    background_color: "#F7F5EF",
    theme_color: "#1E4D3A",
    categories: ["business", "finance", "productivity"],
    icons: [
      { src: asset("/icon-192.png"), sizes: "192x192", type: "image/png", purpose: "any" },
      { src: asset("/icon-512.png"), sizes: "512x512", type: "image/png", purpose: "any" },
      { src: asset("/icon-maskable-512.png"), sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
