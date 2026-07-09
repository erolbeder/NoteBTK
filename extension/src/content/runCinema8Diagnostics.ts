import { PAGE_PROBE_SCRIPT } from "./pageProbe.inline";
import { startCinema8IframeSrcWatcher } from "./runCinema8IframeSrc";
import { triggerCinema8Introspection } from "./runCinema8Introspection";
import {
  buildDiagnosticsReport,
  isLessonPage,
  logDiagnosticsReport,
  parseWindowProbeMessage,
} from "@/services/cinema8Diagnostics";
import type { Cinema8DiagnosticsReport, Cinema8WindowProbeResult } from "@/services/cinema8Diagnostics";
import { logger } from "@/utils/logger";

const RESCAN_DEBOUNCE_MS = 1500;
const MAX_RESCANS = 12;

let probeListenerAttached = false;
let rescanTimer: ReturnType<typeof setTimeout> | null = null;
let rescanCount = 0;
let lastWindowProbe: Cinema8WindowProbeResult | null = null;
let lastEmbedDetected = false;
let observer: MutationObserver | null = null;

function injectWindowProbe(): void {
  const script = document.createElement("script");
  script.textContent = PAGE_PROBE_SCRIPT;
  script.dataset.btkProbe = "cinema8";
  (document.head ?? document.documentElement).appendChild(script);
  script.remove();
}

function isCinema8Embedded(report: Cinema8DiagnosticsReport): boolean {
  return (
    report.cinema8Iframes.length > 0 ||
    report.cinema8Scripts.length > 0 ||
    (report.windowProbe !== null &&
      (Object.keys(report.windowProbe.knownObjects).length > 0 ||
        report.windowProbe.matchingWindowKeys.length > 0))
  );
}

function attachProbeListener(onResult: (result: Cinema8WindowProbeResult) => void): void {
  if (probeListenerAttached) {
    return;
  }

  window.addEventListener("message", (event) => {
    if (event.source !== window) {
      return;
    }

    const probe = parseWindowProbeMessage(event.data);
    if (!probe) {
      return;
    }

    onResult(probe);
  });

  probeListenerAttached = true;
}

function runScan(): void {
  const report = buildDiagnosticsReport(lastWindowProbe);
  logDiagnosticsReport(report);

  const embedDetected = isCinema8Embedded(report);
  if (embedDetected && !lastEmbedDetected) {
    logger.info("Cinema8 embed detected — scheduling player introspection");
    triggerCinema8Introspection();
  }
  lastEmbedDetected = embedDetected;
}

function scheduleRescan(): void {
  if (rescanCount >= MAX_RESCANS) {
    return;
  }

  if (rescanTimer !== null) {
    clearTimeout(rescanTimer);
  }

  rescanTimer = setTimeout(() => {
    rescanCount += 1;
    logger.debug("Re-scanning for Cinema8 embed (DOM may have updated)", {
      attempt: rescanCount,
    });
    injectWindowProbe();
    runScan();
  }, RESCAN_DEBOUNCE_MS);
}

function observeDomChanges(): void {
  if (observer) {
    return;
  }

  observer = new MutationObserver((mutations) => {
    const relevant = mutations.some((mutation) => {
      if (mutation.type === "childList") {
        return mutation.addedNodes.length > 0;
      }
      if (mutation.type === "attributes") {
        return (
          mutation.attributeName === "src" ||
          mutation.attributeName === "href" ||
          mutation.attributeName?.startsWith("data-") === true
        );
      }
      return false;
    });

    if (relevant) {
      scheduleRescan();
    }
  });

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["src", "href", "data-src", "data-url", "data-video-id", "data-id"],
  });
}

/**
 * Runs Cinema8 embedding diagnostics on BTK lesson pages.
 * Re-scans when the SPA injects players asynchronously.
 */
export function startCinema8Diagnostics(): void {
  if (!isLessonPage()) {
    logger.debug("Skipping Cinema8 diagnostics — not a lesson page", {
      url: window.location.href,
    });
    return;
  }

  logger.info("Lesson page detected — starting Cinema8 diagnostics");

  attachProbeListener((probe) => {
    lastWindowProbe = probe;
    runScan();
  });

  injectWindowProbe();
  runScan();
  observeDomChanges();
  startCinema8IframeSrcWatcher();

  // Also begin introspection polling — player may load after auth without
  // exposing parent-window globals (cross-origin iframe case).
  triggerCinema8Introspection();
}

export function stopCinema8Diagnostics(): void {
  observer?.disconnect();
  observer = null;

  if (rescanTimer !== null) {
    clearTimeout(rescanTimer);
    rescanTimer = null;
  }
}
