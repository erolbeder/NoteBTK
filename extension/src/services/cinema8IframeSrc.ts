import { CINEMA8_HOST_PATTERNS } from "@/utils/constants";
import { logger } from "@/utils/logger";

export interface Cinema8IframeSrcInfo {
  index: number;
  completeUrl: string;
  videoId: string | null;
  token: string | null;
  tokenExists: boolean;
  language: string | null;
}

const CINEMA8_VIDEO_ID_PATH_PATTERNS = [
  /\/video\/([A-Za-z0-9_-]+)/i,
  /\/embed\/([A-Za-z0-9_-]+)/i,
  /\/v\/([A-Za-z0-9_-]+)/i,
] as const;

const SUBTITLE_LANGUAGE_PARAMS = ["sub", "subtitle", "subtitleLang", "lang"] as const;

const TOKEN_PARAMS = ["token", "authToken", "auth_token"] as const;

function includesCinema8Host(value: string): boolean {
  const lower = value.toLowerCase();
  return CINEMA8_HOST_PATTERNS.some((host) => lower.includes(host));
}

function resolveCompleteUrl(rawSrc: string): string | null {
  const trimmed = rawSrc.trim();
  if (!trimmed) {
    return null;
  }

  try {
    return new URL(trimmed, window.location.href).href;
  } catch {
    return null;
  }
}

export function extractVideoIdFromSrc(completeUrl: string): string | null {
  try {
    const { pathname } = new URL(completeUrl);
    for (const pattern of CINEMA8_VIDEO_ID_PATH_PATTERNS) {
      const match = pathname.match(pattern);
      if (match?.[1]) {
        return match[1];
      }
    }
  } catch {
    for (const pattern of CINEMA8_VIDEO_ID_PATH_PATTERNS) {
      const match = completeUrl.match(pattern);
      if (match?.[1]) {
        return match[1];
      }
    }
  }

  return null;
}

export function extractTokenFromSrc(completeUrl: string): string | null {
  try {
    const params = new URL(completeUrl).searchParams;
    for (const key of TOKEN_PARAMS) {
      const value = params.get(key)?.trim();
      if (value) {
        return value;
      }
    }
  } catch {
    return null;
  }

  return null;
}

export function extractSubtitleLanguageFromSrc(completeUrl: string): string | null {
  try {
    const params = new URL(completeUrl).searchParams;
    for (const key of SUBTITLE_LANGUAGE_PARAMS) {
      const value = params.get(key)?.trim();
      if (value && value.toLowerCase() !== "off") {
        return value;
      }
    }
  } catch {
    return null;
  }

  return null;
}

export function parseCinema8IframeSrc(
  rawSrc: string,
  index: number,
): Cinema8IframeSrcInfo | null {
  const completeUrl = resolveCompleteUrl(rawSrc);
  if (!completeUrl || !includesCinema8Host(completeUrl)) {
    return null;
  }

  const token = extractTokenFromSrc(completeUrl);

  return {
    index,
    completeUrl,
    videoId: extractVideoIdFromSrc(completeUrl),
    token,
    tokenExists: token !== null && token.length > 0,
    language: extractSubtitleLanguageFromSrc(completeUrl),
  };
}

/**
 * Reads only the iframe `src` attribute — no contentWindow, no fetch, no API calls.
 */
export function collectCinema8IframeSrcInfo(): Cinema8IframeSrcInfo[] {
  const results: Cinema8IframeSrcInfo[] = [];

  for (const [index, iframe] of [...document.querySelectorAll("iframe")].entries()) {
    const rawSrc = iframe.getAttribute("src");
    if (!rawSrc) {
      continue;
    }

    const parsed = parseCinema8IframeSrc(rawSrc, index);
    if (parsed) {
      results.push(parsed);
    }
  }

  return results;
}

export function logCinema8IframeSrcInfo(info: Cinema8IframeSrcInfo): void {
  logger.info("Cinema8 iframe detected");

  logger.info(`Video ID: ${info.videoId ?? "not found in src"}`);
  logger.info(`Token exists: ${info.tokenExists}`);
  logger.info(`Language: ${info.language ?? "not specified"}`);
  logger.info(`Complete URL: ${info.completeUrl}`);
}

export function logAllCinema8IframeSrcInfo(infos: Cinema8IframeSrcInfo[]): void {
  if (infos.length === 0) {
    logger.debug("No Cinema8 iframe src attributes found");
    return;
  }

  for (const info of infos) {
    logCinema8IframeSrcInfo(info);
  }
}
