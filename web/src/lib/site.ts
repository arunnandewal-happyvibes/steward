/**
 * Where the app is served from. Locally it is the site root; on GitHub Pages it is /steward.
 * next/link and the router add the base path themselves; plain <img> tags and the manifest need asset().
 */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const asset = (path: string) => `${BASE_PATH}${path}`;

/** Bills captured in the browser get ids cap-1 to cap-N, so each has a page built ahead of time. */
export const CAPTURE_SLOTS = 30;
