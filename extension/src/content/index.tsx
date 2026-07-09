import { createRoot } from "react-dom/client";

import { Badge } from "./Badge";
import badgeStyles from "./badge.css?inline";
import { startCinema8Diagnostics } from "./runCinema8Diagnostics";
import { startCinema8IframeSrcWatcher } from "./runCinema8IframeSrc";
import { BADGE_HOST_ID, BADGE_SHADOW_ROOT_ID } from "@/utils/constants";
import { logger } from "@/utils/logger";

/**
 * Content script entry — injected only on btkakademi.gov.tr pages.
 * Mounts an isolated Shadow DOM badge and runs Cinema8 embed diagnostics.
 */
function mountBadge(): void {
  if (document.getElementById(BADGE_HOST_ID)) {
    return;
  }

  const host = document.createElement("div");
  host.id = BADGE_HOST_ID;
  host.setAttribute("aria-live", "polite");
  document.body.appendChild(host);

  const shadow = host.attachShadow({ mode: "closed" });
  shadow.innerHTML = `<div id="${BADGE_SHADOW_ROOT_ID}"></div>`;

  const style = document.createElement("style");
  style.textContent = badgeStyles;
  shadow.appendChild(style);

  const mountPoint = shadow.getElementById(BADGE_SHADOW_ROOT_ID);
  if (!mountPoint) {
    logger.error("Badge mount point not found");
    return;
  }

  createRoot(mountPoint).render(<Badge />);
  logger.info("Content script badge mounted");
}

function initialize(): void {
  mountBadge();
  startCinema8Diagnostics();
  startCinema8IframeSrcWatcher();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initialize, { once: true });
} else {
  initialize();
}
