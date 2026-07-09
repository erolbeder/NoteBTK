import { USCENE_INTERCEPTOR_SCRIPT } from "./usceneInterceptor.inline";
import { CINEMA8_USCENE_INTERCEPTOR_EVENT } from "@/utils/constants";
import { logger } from "@/utils/logger";

let interceptorInjected = false;
let messageListenerAttached = false;

function injectPageInterceptor(): void {
  if (interceptorInjected) {
    return;
  }

  const script = document.createElement("script");
  script.textContent = USCENE_INTERCEPTOR_SCRIPT;
  script.dataset.btkInterceptor = "uscene";
  (document.documentElement ?? document.head).appendChild(script);
  script.remove();
  interceptorInjected = true;

  logger.debug("Uscene interceptor injected into page context", {
    origin: window.location.origin,
  });
}

function attachMessageListener(): void {
  if (messageListenerAttached) {
    return;
  }

  window.addEventListener("message", (event) => {
    if (event.source !== window) {
      return;
    }

    if (event.origin !== window.location.origin) {
      return;
    }

    const data = event.data;
    if (
      typeof data !== "object" ||
      data === null ||
      data.source !== CINEMA8_USCENE_INTERCEPTOR_EVENT
    ) {
      return;
    }

    const payload = "payload" in data ? data.payload : null;
    const url = "url" in data && typeof data.url === "string" ? data.url : undefined;

    logger.info("Uscene subtitle payload received from page context", { url });

    void chrome.runtime
      .sendMessage({
        type: "SUBTITLE_DATA",
        payload,
        url,
      })
      .catch((error: unknown) => {
        const message = error instanceof Error ? error.message : String(error);
        logger.error("Failed to forward SUBTITLE_DATA to background", { error: message });
      });
  });

  messageListenerAttached = true;
}

/**
 * Installs passive Cinema8 uscene response observer in the page MAIN world.
 * Does not create network traffic or modify responses.
 */
export function startUsceneInterceptor(): void {
  injectPageInterceptor();
  attachMessageListener();
  logger.info("Uscene response interceptor active");
}
