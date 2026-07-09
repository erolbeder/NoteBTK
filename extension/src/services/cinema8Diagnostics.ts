import {
  CINEMA8_HOST_PATTERNS,
  CINEMA8_VIDEO_ID_ATTRIBUTES,
  CINEMA8_WINDOW_OBJECT_NAMES,
  CINEMA8_WINDOW_PROBE_EVENT,
  LESSON_PAGE_PATTERN,
} from "@/utils/constants";
import { logger } from "@/utils/logger";

export interface Cinema8IframeInfo {
  index: number;
  src: string;
  id: string | null;
  name: string | null;
  title: string | null;
  isCinema8: boolean;
  videoId: string | null;
}

export interface Cinema8ScriptInfo {
  src: string;
  async: boolean;
  defer: boolean;
  type: string | null;
}

export interface Cinema8VideoIdHit {
  videoId: string;
  source: string;
  element?: string;
  attribute?: string;
}

export interface Cinema8WindowProbeResult {
  knownObjects: Record<string, string>;
  matchingWindowKeys: string[];
}

export interface Cinema8DiagnosticsReport {
  url: string;
  timestamp: string;
  iframes: Cinema8IframeInfo[];
  cinema8Iframes: Cinema8IframeInfo[];
  scripts: Cinema8ScriptInfo[];
  cinema8Scripts: Cinema8ScriptInfo[];
  networkResources: string[];
  videoIds: Cinema8VideoIdHit[];
  windowProbe: Cinema8WindowProbeResult | null;
}

const CINEMA8_VIDEO_ID_URL_PATTERNS = [
  /cinema8\.com\/video\/([A-Za-z0-9_-]+)/i,
  /cinema8\.com\/embed\/([A-Za-z0-9_-]+)/i,
  /cinema8\.com\/v\/([A-Za-z0-9_-]+)/i,
  /player\.cinema8\.com\/[^/?#]*\/([A-Za-z0-9_-]{6,14})/i,
] as const;

function includesCinema8Host(value: string): boolean {
  const lower = value.toLowerCase();
  return CINEMA8_HOST_PATTERNS.some((host) => lower.includes(host));
}

export function isLessonPage(url: string = window.location.href): boolean {
  return LESSON_PAGE_PATTERN.test(url);
}

export function extractVideoIdFromUrl(value: string): string | null {
  for (const pattern of CINEMA8_VIDEO_ID_URL_PATTERNS) {
    const match = value.match(pattern);
    if (match?.[1]) {
      return match[1];
    }
  }
  return null;
}

function collectIframes(): Cinema8IframeInfo[] {
  return [...document.querySelectorAll("iframe")].map((iframe, index) => {
    const src = iframe.src || iframe.getAttribute("src") || "";
    const isCinema8 = includesCinema8Host(src);

    return {
      index,
      src,
      id: iframe.id || null,
      name: iframe.name || null,
      title: iframe.title || null,
      isCinema8,
      videoId: extractVideoIdFromUrl(src),
    };
  });
}

function collectScripts(): Cinema8ScriptInfo[] {
  return [...document.querySelectorAll("script[src]")].map((node) => {
    const script = node as HTMLScriptElement;
    return {
      src: script.src,
      async: script.async,
      defer: script.defer,
      type: script.type || null,
    };
  });
}

function collectNetworkResources(): string[] {
  try {
    return performance
      .getEntriesByType("resource")
      .map((entry) => entry.name)
      .filter((name) => includesCinema8Host(name));
  } catch {
    return [];
  }
}

function collectVideoIdsFromDom(): Cinema8VideoIdHit[] {
  const hits: Cinema8VideoIdHit[] = [];
  const seen = new Set<string>();

  function addHit(hit: Cinema8VideoIdHit): void {
    const key = `${hit.videoId}:${hit.source}`;
    if (seen.has(key)) {
      return;
    }
    seen.add(key);
    hits.push(hit);
  }

  for (const iframe of document.querySelectorAll("iframe")) {
    const src = iframe.src || iframe.getAttribute("src") || "";
    const videoId = extractVideoIdFromUrl(src);
    if (videoId) {
      addHit({
        videoId,
        source: "iframe-src",
        element: describeElement(iframe),
      });
    }
  }

  for (const attribute of CINEMA8_VIDEO_ID_ATTRIBUTES) {
    for (const element of document.querySelectorAll(`[${attribute}]`)) {
      const value = element.getAttribute(attribute)?.trim();
      if (!value) {
        continue;
      }

      const fromUrl = extractVideoIdFromUrl(value);
      const videoId = fromUrl ?? (looksLikeCinema8VideoId(value) ? value : null);
      if (videoId) {
        addHit({
          videoId,
          source: "dom-attribute",
          element: describeElement(element),
          attribute,
        });
      }
    }
  }

  for (const element of document.querySelectorAll("[src], [href], [data-src], [data-url]")) {
    for (const attribute of ["src", "href", "data-src", "data-url"]) {
      const value = element.getAttribute(attribute);
      if (!value || !includesCinema8Host(value)) {
        continue;
      }

      const videoId = extractVideoIdFromUrl(value);
      if (videoId) {
        addHit({
          videoId,
          source: "dom-url-attribute",
          element: describeElement(element),
          attribute,
        });
      }
    }
  }

  const html = document.documentElement.innerHTML;
  for (const pattern of CINEMA8_VIDEO_ID_URL_PATTERNS) {
    for (const match of html.matchAll(new RegExp(pattern.source, pattern.flags + "g"))) {
      if (match[1]) {
        addHit({ videoId: match[1], source: "inline-html" });
      }
    }
  }

  return hits;
}

function looksLikeCinema8VideoId(value: string): boolean {
  return /^[A-Za-z0-9_-]{6,14}$/.test(value);
}

function describeElement(element: Element): string {
  const tag = element.tagName.toLowerCase();
  const id = element.id ? `#${element.id}` : "";
  const className = element.classList.length
    ? `.${[...element.classList].slice(0, 2).join(".")}`
    : "";
  return `${tag}${id}${className}`;
}

export function buildDiagnosticsReport(
  windowProbe: Cinema8WindowProbeResult | null = null,
): Cinema8DiagnosticsReport {
  const iframes = collectIframes();
  const scripts = collectScripts();

  return {
    url: window.location.href,
    timestamp: new Date().toISOString(),
    iframes,
    cinema8Iframes: iframes.filter((iframe) => iframe.isCinema8),
    scripts,
    cinema8Scripts: scripts.filter((script) => includesCinema8Host(script.src)),
    networkResources: collectNetworkResources(),
    videoIds: collectVideoIdsFromDom(),
    windowProbe,
  };
}

export function logDiagnosticsReport(report: Cinema8DiagnosticsReport): void {
  logger.info("Cinema8 diagnostics scan started", { url: report.url });

  logger.info(`Iframes on page: ${report.iframes.length}`);

  if (report.cinema8Iframes.length > 0) {
    logger.info("Cinema8 iframe detected", report.cinema8Iframes);
  } else if (report.iframes.length > 0) {
    logger.info("Iframes present (none from Cinema8)", report.iframes);
  } else {
    logger.info("No iframes detected on page");
  }

  if (report.videoIds.length > 0) {
    for (const hit of report.videoIds) {
      logger.info(`Video ID: ${hit.videoId}`, {
        source: hit.source,
        element: hit.element,
        attribute: hit.attribute,
      });
    }
  } else {
    logger.info("No Cinema8 video IDs found in DOM");
  }

  if (report.windowProbe) {
    const { knownObjects, matchingWindowKeys } = report.windowProbe;
    const hasObjects =
      Object.keys(knownObjects).length > 0 || matchingWindowKeys.length > 0;

    if (hasObjects) {
      logger.info("Window objects:", {
        known: knownObjects,
        matchingKeys: matchingWindowKeys,
      });
    } else {
      logger.info("Window objects: none detected", {
        scanned: [...CINEMA8_WINDOW_OBJECT_NAMES],
      });
    }
  }

  const scriptSources = report.cinema8Scripts.map((script) => script.src);
  if (scriptSources.length > 0) {
    logger.info("Scripts:", scriptSources);
  } else {
    logger.info("Scripts: none loaded from cinema8.com");
  }

  if (report.networkResources.length > 0) {
    logger.info("Network resources from Cinema8:", report.networkResources);
  }

  logger.info("Cinema8 diagnostics scan complete", {
    cinema8IframeCount: report.cinema8Iframes.length,
    videoIdCount: report.videoIds.length,
    scriptCount: report.cinema8Scripts.length,
  });
}

export function parseWindowProbeMessage(data: unknown): Cinema8WindowProbeResult | null {
  if (
    typeof data !== "object" ||
    data === null ||
    !("source" in data) ||
    data.source !== CINEMA8_WINDOW_PROBE_EVENT
  ) {
    return null;
  }

  const payload = data as {
    knownObjects?: Record<string, string>;
    matchingWindowKeys?: string[];
  };

  return {
    knownObjects: payload.knownObjects ?? {},
    matchingWindowKeys: payload.matchingWindowKeys ?? [],
  };
}
