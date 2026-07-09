/** webRequest URL patterns for Cinema8 ld.json embed metadata requests. */
export const CINEMA8_LD_JSON_WEB_REQUEST_URLS = [
  "https://cinema8.com/api/v1/embed/*/ld.json",
  "https://*.cinema8.com/api/v1/embed/*/ld.json",
] as const;

export const CINEMA8_LD_JSON_PATH_PATTERN = /\/api\/v1\/embed\/[^/?#]+\/ld\.json/i;

export function isCinema8LdJsonRequestUrl(url: string): boolean {
  try {
    const { pathname } = new URL(url);
    return CINEMA8_LD_JSON_PATH_PATTERN.test(pathname);
  } catch {
    return CINEMA8_LD_JSON_PATH_PATTERN.test(url);
  }
}

export function buildCinema8LdJsonUrl(videoId: string): string {
  return `https://cinema8.com/api/v1/embed/${encodeURIComponent(videoId)}/ld.json`;
}

/** Top-level JSON keys that suggest subtitle/caption data. */
export const CINEMA8_SUBTITLE_KEY_PATTERN =
  /subtitle|caption|\bcc\b|vtt|srt|texttrack|texttracks/i;

/** Top-level JSON keys that suggest transcript data. */
export const CINEMA8_TRANSCRIPT_KEY_PATTERN = /transcript|transcription/i;
