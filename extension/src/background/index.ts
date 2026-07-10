import {
  isSubtitleDataMessage,
  isVideoIdMessage,
  isSummaryRequestMessage,
} from "@/services/messaging";
import { startCinema8NetworkObserver } from "@/services/cinema8NetworkObserver";
import { EXTENSION_NAME } from "@/utils/constants";
import { logger } from "@/utils/logger";

/**
 * Background service worker — the extension's persistent event hub.
 * Runs headless; coordinates side panel, messaging, and lifecycle events.
 */
async function initialize(): Promise<void> {
  logger.info("Background service worker initializing");

  await chrome.sidePanel.setPanelBehavior({
    openPanelOnActionClick: true,
  });

  chrome.runtime.onInstalled.addListener((details) => {
    logger.info("Extension installed/updated", {
      reason: details.reason,
    });
  });

  chrome.runtime.onMessage.addListener(async (message, sender, sendResponse) => {
    if (message.type === "PING") {
      sendResponse({
        ok: true,
        source: "background",
      });
      return true;
    }

    if (isSubtitleDataMessage(message)) {
      logger.info("SUBTITLE_DATA received", {
        tabId: sender.tab?.id ?? null,
        frameId: sender.frameId ?? null,
        url: message.url ?? null,
        payload: message.payload,
      });

      sendResponse({
        ok: true,
        source: "background",
      });

      return true;
    }

    if (isVideoIdMessage(message)) {
      logger.info("VIDEO_ID_FOUND received", {
        videoId: message.videoId,
      });

      sendResponse({
        ok: true,
        source: "background",
      });

      return true;
    }
    if (isSummaryRequestMessage(message)) {
  const transcriptResult = await chrome.storage.session.get("transcript");

  const transcript = transcriptResult.transcript?.transcript ?? "";

  await chrome.storage.session.set({
    summary: {
      status: "success",
      mode: message.mode,
      summary:
        message.mode === "short"
          ? `⚡ Kısa Özet\n\n${transcript.substring(0, 300)}...`
          : `📚 Detaylı Ders Notu\n\n${transcript.substring(0, 1000)}...`,
    },
  });

  sendResponse({ ok: true });

  return true;
}

    logger.debug("Unhandled message", {
      message,
    });

    return false;
  });

  // Network observer başlat
  startCinema8NetworkObserver();

  logger.info(`${EXTENSION_NAME} background ready`);
}

void initialize();

export {};