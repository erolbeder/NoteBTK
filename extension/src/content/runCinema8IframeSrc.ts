import {
  collectCinema8IframeSrcInfo,
  logCinema8IframeSrcInfo,
} from "@/services/cinema8IframeSrc";
import { isLessonPage } from "@/services/cinema8Diagnostics";
import { logger } from "@/utils/logger";

const RESCAN_DEBOUNCE_MS = 1000;
const MAX_RESCANS = 20;

let observer: MutationObserver | null = null;
let rescanTimer: ReturnType<typeof setTimeout> | null = null;
let rescanCount = 0;
const loggedSrcUrls = new Set<string>();

function scanAndLog(): void {
  const infos = collectCinema8IframeSrcInfo();
  logger.info("Iframe watcher scan", {
  count: infos.length,
});

  for (const info of infos) {
    logger.info("Iframe watcher found", {
  videoId: info.videoId,
  url: info.completeUrl,
});
    if (loggedSrcUrls.has(info.completeUrl)) {
      continue;
    }

    loggedSrcUrls.add(info.completeUrl);
    logCinema8IframeSrcInfo(info);
    if (info.videoId) {
  void chrome.runtime.sendMessage({
    type: "VIDEO_ID_FOUND",
    videoId: info.videoId,
  });
}
  }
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
    scanAndLog();
  }, RESCAN_DEBOUNCE_MS);
}

function observeIframeSrcChanges(): void {
  if (observer) {
    return;
  }

  observer = new MutationObserver((mutations) => {
    const iframeAddedOrUpdated = mutations.some((mutation) => {
      if (mutation.type === "childList") {
        for (const node of mutation.addedNodes) {
          if (node instanceof HTMLIFrameElement) {
            return true;
          }
          if (node instanceof Element && node.querySelector("iframe")) {
            return true;
          }
        }
      }

      if (
        mutation.type === "attributes" &&
        mutation.attributeName === "src" &&
        mutation.target instanceof HTMLIFrameElement
      ) {
        return true;
      }

      return false;
    });

    if (iframeAddedOrUpdated) {
      scheduleRescan();
    }
  });

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["src"],
  });
}

/**
 * On BTK lesson pages, watches for Cinema8 iframes and logs parsed src data.
 * Reads only the src attribute — no iframe inspection, fetch, or API calls.
 */
export function startCinema8IframeSrcWatcher(): void {
  if (!isLessonPage()) {
    return;
  }

  logger.info("Watching for Cinema8 iframe src on lesson page");
  scanAndLog();
  observeIframeSrcChanges();
}

export function stopCinema8IframeSrcWatcher(): void {
  observer?.disconnect();
  observer = null;

  if (rescanTimer !== null) {
    clearTimeout(rescanTimer);
    rescanTimer = null;
  }

  loggedSrcUrls.clear();
  rescanCount = 0;
}
