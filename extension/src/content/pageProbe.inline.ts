import {
  CINEMA8_WINDOW_OBJECT_NAMES,
  CINEMA8_WINDOW_PROBE_EVENT,
} from "@/utils/constants";

/**
 * Injected into the page MAIN world to inspect host-window globals.
 * Must stay free of imports at runtime — bundled as an inline string for injection.
 */
export const PAGE_PROBE_SCRIPT = `(function () {
  var EVENT = ${JSON.stringify(CINEMA8_WINDOW_PROBE_EVENT)};
  var KNOWN = ${JSON.stringify([...CINEMA8_WINDOW_OBJECT_NAMES])};

  var knownObjects = {};
  for (var i = 0; i < KNOWN.length; i++) {
    var key = KNOWN[i];
    if (Object.prototype.hasOwnProperty.call(window, key)) {
      try {
        knownObjects[key] = typeof window[key];
      } catch (err) {
        knownObjects[key] = "restricted";
      }
    }
  }

  var matchingWindowKeys = [];
  try {
    matchingWindowKeys = Object.keys(window).filter(function (key) {
      return /cinema8|ivideo/i.test(key);
    });
  } catch (err) {
    matchingWindowKeys = [];
  }

  window.postMessage(
    {
      source: EVENT,
      knownObjects: knownObjects,
      matchingWindowKeys: matchingWindowKeys,
    },
    window.location.origin,
  );
})();`;
