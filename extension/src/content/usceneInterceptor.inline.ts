import {
  CINEMA8_USCENE_INTERCEPTOR_EVENT,
  CINEMA8_USCENE_URL_FRAGMENT,
} from "@/utils/constants";

/**
 * Injected into page MAIN world at document_start.
 * Passive fetch/XHR monkey patch — never blocks, modifies, or reissues requests.
 */
export const USCENE_INTERCEPTOR_SCRIPT = `(function () {
  if (window.__btkUsceneInterceptorInstalled) {
    return;
  }
  window.__btkUsceneInterceptorInstalled = true;

  var EVENT = ${JSON.stringify(CINEMA8_USCENE_INTERCEPTOR_EVENT)};
  var URL_FRAGMENT = ${JSON.stringify(CINEMA8_USCENE_URL_FRAGMENT)};

  function isUsceneUrl(url) {
    return typeof url === "string" && url.indexOf(URL_FRAGMENT) !== -1;
  }

  function resolveFetchUrl(input) {
    if (typeof input === "string") {
      return input;
    }
    if (input && typeof input === "object" && typeof input.url === "string") {
      return input.url;
    }
    return "";
  }

  function hasSubtitleField(value) {
    return (
      value !== null &&
      typeof value === "object" &&
      Object.prototype.hasOwnProperty.call(value, "subtitle") &&
      value.subtitle != null
    );
  }

  function notifyContentScript(url, payload) {
    window.postMessage(
      {
        source: EVENT,
        url: url,
        payload: payload,
      },
      window.location.origin,
    );
  }

function observeJsonResponse(url, jsonPromise) {
  jsonPromise
    .then(function (json) {

      console.log("[BTK AI TEST] uscene json", json);

      if (hasSubtitleField(json)) {

        console.log("[BTK AI TEST] subtitle bulundu");

        notifyContentScript(url, json);
      } else {

        console.log("[BTK AI TEST] subtitle YOK");

      }
    })
    .catch(function (err) {

      console.error("[BTK AI TEST] json parse hatası", err);

    });
}

  var originalFetch = window.fetch;
  console.log("[BTK AI TEST] Original fetch:", typeof originalFetch);
  if (typeof originalFetch === "function") {
    window.fetch = function (input, init) {
  var requestUrl = resolveFetchUrl(input);

  console.log("[BTK AI TEST] fetch called", requestUrl);

  var matches = isUsceneUrl(requestUrl);
      return originalFetch.call(this, input, init).then(function (response) {
        if (matches) {
          observeJsonResponse(requestUrl, response.clone().json());
        }
        return response;
      });
    };
  }

  var originalOpen = XMLHttpRequest.prototype.open;
  console.log("[BTK AI TEST] XHR available");
  var originalSend = XMLHttpRequest.prototype.send;

  XMLHttpRequest.prototype.open = function (method, url) {
  console.log("[BTK AI TEST] xhr open", url);
    this.__btkRequestUrl = typeof url === "string" ? url : String(url);
    return originalOpen.apply(this, arguments);
  };

  XMLHttpRequest.prototype.send = function () {
    var xhr = this;
    var requestUrl = xhr.__btkRequestUrl || "";

    if (isUsceneUrl(requestUrl)) {
      xhr.addEventListener("load", function () {
        try {
          var json = JSON.parse(xhr.responseText);
          if (hasSubtitleField(json)) {
            notifyContentScript(requestUrl, json);
          }
        } catch (err) {}
      });
    }

    return originalSend.apply(this, arguments);
  };
})();`;

declare global {
  interface Window {
    __btkUsceneInterceptorInstalled?: boolean;
  }
}
