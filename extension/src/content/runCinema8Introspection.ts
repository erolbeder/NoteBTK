import { PLAYER_INTROSPECTION_PROBE_SCRIPT } from "./playerIntrospectionProbe.inline";
import {
  logIntrospectionReport,
  parseIntrospectionProbeMessage,
} from "@/services/cinema8Introspection";
import type { Cinema8IntrospectionReport } from "@/services/cinema8Introspection";
import { logger } from "@/utils/logger";

const POLL_INTERVAL_MS = 2000;
const MAX_POLL_ATTEMPTS = 30;
const STABLE_REPORT_THRESHOLD = 2;

let listenerAttached = false;
let pollTimer: ReturnType<typeof setInterval> | null = null;
let pollAttempts = 0;
let lastReportFingerprint = "";
let stableReportCount = 0;
let introspectionComplete = false;
let lastReport: Cinema8IntrospectionReport | null = null;

function injectIntrospectionProbe(): void {
  const script = document.createElement("script");
  script.textContent = PLAYER_INTROSPECTION_PROBE_SCRIPT;
  script.dataset.btkProbe = "cinema8-introspection";
  (document.head ?? document.documentElement).appendChild(script);
  script.remove();
}

function fingerprintReport(report: Cinema8IntrospectionReport): string {
  return JSON.stringify({
    ready: report.playerReady,
    objects: report.objects.map((object) => ({
      path: object.path,
      methods: object.prototypeMethods.map((method) => method.name).sort(),
      own: object.ownProperties.map((property) => property.name).sort(),
    })),
  });
}

function handleReport(report: Cinema8IntrospectionReport): void {
  const fingerprint = fingerprintReport(report);

  if (fingerprint === lastReportFingerprint) {
    stableReportCount += 1;
  } else {
    stableReportCount = 0;
    lastReportFingerprint = fingerprint;
    lastReport = report;
    logIntrospectionReport(report);
  }

  const hasRichApi = report.objects.some(
    (object) =>
      object.flaggedMethods.length > 0 ||
      object.prototypeMethods.some((method) =>
        /^(play|pause|duration|subtitles?|subtitle)$/i.test(method.name),
      ),
  );

  if (
    introspectionComplete ||
    (report.playerReady && hasRichApi && stableReportCount >= STABLE_REPORT_THRESHOLD) ||
    (report.playerReady && stableReportCount >= STABLE_REPORT_THRESHOLD && pollAttempts >= 3)
  ) {
    stopCinema8Introspection();
    introspectionComplete = true;
    logger.info("Cinema8 introspection stabilized — player inspection complete", {
      attempts: pollAttempts,
      objectCount: report.objects.length,
    });
  }
}

function attachListener(): void {
  if (listenerAttached) {
    return;
  }

  window.addEventListener("message", (event) => {
    if (event.source !== window) {
      return;
    }

    const report = parseIntrospectionProbeMessage(event.data);
    if (!report) {
      return;
    }

    handleReport(report);
  });

  listenerAttached = true;
}

/**
 * Polls the page MAIN world until Cinema8 player objects stabilize, then logs
 * a full prototype / property introspection report. Read-only — no mutations.
 */
export function startCinema8Introspection(): void {
  if (pollTimer) {
    return;
  }

  logger.info("Starting Cinema8 player introspection (waiting for player to load)");

  attachListener();
  injectIntrospectionProbe();

  pollTimer = setInterval(() => {
    pollAttempts += 1;

    if (pollAttempts >= MAX_POLL_ATTEMPTS) {
      if (lastReport) {
        logIntrospectionReport(lastReport);
      } else {
        logger.info("Cinema8 introspection timed out — no player objects found");
      }
      stopCinema8Introspection();
      introspectionComplete = true;
      return;
    }

    logger.debug("Polling Cinema8 player introspection", { attempt: pollAttempts });
    injectIntrospectionProbe();
  }, POLL_INTERVAL_MS);
}

export function stopCinema8Introspection(): void {
  if (pollTimer !== null) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
}

export function resetCinema8Introspection(): void {
  stopCinema8Introspection();
  introspectionComplete = false;
  pollAttempts = 0;
  lastReportFingerprint = "";
  stableReportCount = 0;
  lastReport = null;
}

export function triggerCinema8Introspection(): void {
  resetCinema8Introspection();
  startCinema8Introspection();
}
