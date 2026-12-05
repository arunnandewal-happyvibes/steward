import type { MetadataRoute } from "next";

/** Lets the prototype be installed and opened in its own window on a phone or laptop. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Steward · Committee workspace",
    short_name: "Steward",
    description: "Committee workspace for Lakeview Residency (prototype with sample data)",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#F7F5EF",
    theme_color: "#1E4D3A",
    categories: ["business", "finance", "productivity"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
