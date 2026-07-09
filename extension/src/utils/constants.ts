export const EXTENSION_NAME = "BTK AI Assistant";

export const TARGET_HOST = "https://www.btkakademi.gov.tr";

export const TARGET_MATCH_PATTERN = `${TARGET_HOST}/*`;

export const BADGE_HOST_ID = "btk-ai-assistant-badge-host";

export const BADGE_SHADOW_ROOT_ID = "btk-ai-assistant-badge-root";

/** Cinema8 hostnames used for embeds and player assets. */
export const CINEMA8_HOST_PATTERNS = [
  "cinema8.com",
  "static-01.cinema8.com",
  "static-02.cinema8.com",
  "player.cinema8.com",
] as const;

/** Known Cinema8 globals that may appear on the host page (MAIN world). */
export const CINEMA8_WINDOW_OBJECT_NAMES = [
  "Cinema8Player",
  "Cinema8",
  "IVideo",
  "cinema8",
  "iVideo",
] as const;

/** DOM attributes that may carry a Cinema8 video identifier. */
export const CINEMA8_VIDEO_ID_ATTRIBUTES = [
  "data-video-id",
  "data-videoid",
  "data-id",
  "data-cinema8-id",
  "data-cinema8-video-id",
  "video-id",
  "data-video",
  "data-embed-id",
] as const;

/** postMessage source tag for the injected page-world probe. */
export const CINEMA8_WINDOW_PROBE_EVENT = "btk-ai-cinema8-window-probe";

/** postMessage source tag for the uscene response interceptor. */
export const CINEMA8_USCENE_INTERCEPTOR_EVENT = "btk-ai-cinema8-uscene-interceptor";

/** URL fragment that identifies Cinema8 uscene API responses. */
export const CINEMA8_USCENE_URL_FRAGMENT = "/api/v1/uscene/";


/** postMessage source tag for the injected player introspection probe. */
export const CINEMA8_INTROSPECTION_PROBE_EVENT = "btk-ai-cinema8-introspection";

/** BTK Akademi lesson/course URL segments where video players appear. */
export const LESSON_PAGE_PATTERN =
  /\/portal\/(?:course|courses|learning|elearning|lesson|content|watch|player)(?:\/|$|\?)/i;

/** Method name patterns that may expose subtitle / transcript / metadata APIs. */
export const CINEMA8_CONTENT_METHOD_FLAGS = {
  subtitles: /subtitle|subtitles|texttrack|texttracks/i,
  transcript: /transcript/i,
  captions: /caption|captions|\bcc\b/i,
  metadata: /metadata|meta\b|getmeta|getinfo|getvariable|getvariables|properties|config/i,
  videoInfo:
    /duration|currenttime|quality|audiotrack|videoinfo|watchtime|getauthenticateduser|paused|volume/i,
} as const;

export type Cinema8ContentFlag = keyof typeof CINEMA8_CONTENT_METHOD_FLAGS;
