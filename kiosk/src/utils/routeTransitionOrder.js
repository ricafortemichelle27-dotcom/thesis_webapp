function classifyRoute(pathname) {
  if (pathname === "/") return { depth: 0, tabIndex: 0 };
  if (pathname === "/events") return { depth: 0, tabIndex: 1 };
  if (pathname === "/registration") return { depth: 0, tabIndex: 2 };

  if (pathname === "/data-privacy") return { depth: 1, tabIndex: 3 };
  if (pathname === "/about-kiosk") return { depth: 1, tabIndex: 4 };
  if (pathname === "/fingerprint-scan") return { depth: 1, tabIndex: 5 };
  if (/^\/events\/[^/]+\/access$/.test(pathname)) return { depth: 1, tabIndex: 1 };

  if (/^\/events\/[^/]+\/scan$/.test(pathname)) return { depth: 2, tabIndex: 1 };
  if (/^\/events\/[^/]+$/.test(pathname)) return { depth: 2, tabIndex: 1 };

  return { depth: 1, tabIndex: 0 };
}

/**
 * Computes slide direction ("forward" or "backward") between two kiosk routes
 * so screens glide horizontally without flashing.
 */
export function getRouteTransitionDirection(prevPathname, nextPathname, navigationType) {
  if (navigationType === "POP") {
    return "backward";
  }

  const prev = classifyRoute(prevPathname);
  const next = classifyRoute(nextPathname);

  if (next.depth > prev.depth) return "forward";
  if (next.depth < prev.depth) return "backward";
  if (next.tabIndex < prev.tabIndex) return "backward";
  return "forward";
}
