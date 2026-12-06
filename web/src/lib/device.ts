/** Device details the browser reports freely, without asking permission. Shown to the user on their Account page. */
export type DeviceInfo = {
  deviceType: "phone" | "tablet" | "desktop";
  os: string;
  browser: string;
  screen: string;
  language: string;
  timeZone: string;
  installedApp: boolean;
};

export function deviceInfo(): DeviceInfo {
  const ua = navigator.userAgent;
  const touch = navigator.maxTouchPoints > 1;
  const tablet = /iPad|Tablet|Nexus (7|9|10)|SM-T/i.test(ua) || (/Macintosh/.test(ua) && touch) || (/Android/.test(ua) && !/Mobile/.test(ua));
  const phone = !tablet && /Mobi|iPhone|Android/i.test(ua);
  const os =
    /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touch) ? "iOS or iPadOS"
    : /Android/.test(ua) ? "Android"
    : /Windows/.test(ua) ? "Windows"
    : /Mac OS X|Macintosh/.test(ua) ? "macOS"
    : /CrOS/.test(ua) ? "ChromeOS"
    : /Linux/.test(ua) ? "Linux"
    : "Other";
  const browser =
    /Edg\//.test(ua) ? "Edge"
    : /OPR\//.test(ua) ? "Opera"
    : /SamsungBrowser/.test(ua) ? "Samsung Internet"
    : /CriOS|Chrome\//.test(ua) ? "Chrome"
    : /FxiOS|Firefox\//.test(ua) ? "Firefox"
    : /Safari\//.test(ua) ? "Safari"
    : "Other";
  return {
    deviceType: phone ? "phone" : tablet ? "tablet" : "desktop",
    os,
    browser,
    screen: `${window.screen.width}×${window.screen.height}`,
    language: navigator.language,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    installedApp: window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true,
  };
}
