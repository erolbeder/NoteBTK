import {
  CINEMA8_LD_JSON_WEB_REQUEST_URLS,
  isCinema8LdJsonRequestUrl,
} from "@/utils/cinema8Api";
import { logger } from "@/utils/logger";

import {
  fetchTranscript,
  subtitleToText,
}
 from "@/services/cinema8Transcript";
 

export interface Cinema8LdJsonNetworkCapture {
  requestId: string;
  requestUrl: string;
  requestMethod: string;
  requestHeaders: Record<string, string>;
  responseHeaders: Record<string, string>;
  responseContentType: string | null;
  httpStatus: number | null;
  tabId: number;
}

interface PendingCapture {
  requestUrl: string;
  requestMethod: string;
  requestHeaders: Record<string, string>;
  tabId: number;
}

const pendingCaptures = new Map<string, PendingCapture>();
const loggedRequestIds = new Set<string>();

function headersToRecord(
  headers: chrome.webRequest.HttpHeader[] | undefined,
): Record<string, string> {
  const record: Record<string, string> = {};
  if (!headers) {
    return record;
  }

  for (const header of headers) {
    if (header.name && header.value !== undefined) {
      record[header.name.toLowerCase()] = header.value;
    }
  }

  return record;
}

function logCapture(capture: Cinema8LdJsonNetworkCapture): void {
  logger.info("Cinema8 ld.json network request observed");
  logger.info(`Request URL: ${capture.requestUrl}`);
  logger.info(`Request method: ${capture.requestMethod}`);
  logger.info("Request headers:", capture.requestHeaders);
  logger.info("Response headers:", capture.responseHeaders);
  logger.info(`Response content type: ${capture.responseContentType ?? "not provided"}`);

  if (capture.httpStatus !== null) {
    logger.info(`HTTP status: ${capture.httpStatus}`);
  }
}

function finalizeCapture(
  requestId: string,
  responseHeaders: Record<string, string>,
  httpStatus: number | null,
): void {
  if (loggedRequestIds.has(requestId)) {
    return;
  }

  const pending = pendingCaptures.get(requestId);
  if (!pending) {
    return;
  }

  loggedRequestIds.add(requestId);
  pendingCaptures.delete(requestId);

  logCapture({
    requestId,
    requestUrl: pending.requestUrl,
    requestMethod: pending.requestMethod,
    requestHeaders: pending.requestHeaders,
    responseHeaders,
    responseContentType: responseHeaders["content-type"] ?? null,
    httpStatus,
    tabId: pending.tabId,
  });
  const match = pending.requestUrl.match(/\/embed\/([^/]+)\/ld\.json/i);

if (!match) {
  return;
}

const videoId = match[1];

void fetchTranscript(videoId)
  .then(async (json) => {
    const transcript = subtitleToText(
      Array.isArray(json.subtitle) ? json.subtitle : [],
    );

    await chrome.storage.session.set({
  lesson: {
    videoId,
    title: "BTK Akademi Dersi",
    duration: null,
    transcript,
  },
});

    logger.info("Transcript stored", {
      videoId,
      length: transcript.length,
    });
  })
  .catch((error) => {
    logger.error("Transcript fetch failed", {
      videoId,
      error,
    });
  });;
  }

/**
 * Observes real page-initiated requests to Cinema8 ld.json endpoints.
 * Read-only — does not modify or recreate requests.
 */
export function startCinema8NetworkObserver(): void {
  const urlPatterns = [...CINEMA8_LD_JSON_WEB_REQUEST_URLS];

  chrome.webRequest.onBeforeSendHeaders.addListener(
    (details) => {
      if (!isCinema8LdJsonRequestUrl(details.url)) {
        return undefined;
      }

      pendingCaptures.set(details.requestId, {
        requestUrl: details.url,
        requestMethod: details.method,
        requestHeaders: headersToRecord(details.requestHeaders),
        tabId: details.tabId,
      });

      return undefined;
    },
    { urls: urlPatterns },
    ["requestHeaders"],
  );

  chrome.webRequest.onHeadersReceived.addListener(
    (details) => {
      if (!isCinema8LdJsonRequestUrl(details.url)) {
        return undefined;
      }

      finalizeCapture(
        details.requestId,
        headersToRecord(details.responseHeaders),
        details.statusCode,
      );

      return undefined;
    },
    { urls: urlPatterns },
    ["responseHeaders"],
  );

  chrome.webRequest.onErrorOccurred.addListener(
    (details) => {
      if (!isCinema8LdJsonRequestUrl(details.url)) {
        return;
      }

      const pending = pendingCaptures.get(details.requestId);
      if (!pending || loggedRequestIds.has(details.requestId)) {
        return;
      }

      loggedRequestIds.add(details.requestId);
      pendingCaptures.delete(details.requestId);

      logger.error("Cinema8 ld.json network request failed", {
        requestUrl: pending.requestUrl,
        requestMethod: pending.requestMethod,
        requestHeaders: pending.requestHeaders,
        error: details.error,
      });
    },
    { urls: urlPatterns },
  );

  logger.info("Cinema8 ld.json network observer active", { urlPatterns });
}
