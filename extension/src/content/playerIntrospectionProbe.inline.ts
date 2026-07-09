import {
  CINEMA8_INTROSPECTION_PROBE_EVENT,
  CINEMA8_WINDOW_OBJECT_NAMES,
} from "@/utils/constants";

/**
 * MAIN-world introspection probe.
 * Read-only reflection — does not call methods or mutate the page.
 */
export const PLAYER_INTROSPECTION_PROBE_SCRIPT = `(function () {
  var EVENT = ${JSON.stringify(CINEMA8_INTROSPECTION_PROBE_EVENT)};
  var KNOWN_GLOBALS = ${JSON.stringify([...CINEMA8_WINDOW_OBJECT_NAMES])};

  var CONTENT_FLAGS = {
    subtitles: /subtitle|subtitles|texttrack|texttracks/i,
    transcript: /transcript/i,
    captions: /caption|captions|\\bcc\\b/i,
    metadata: /metadata|meta\\b|getmeta|getinfo|getvariable|getvariables|properties|config/i,
    videoInfo: /duration|currenttime|quality|audiotrack|videoinfo|watchtime|getauthenticateduser|paused|volume/i,
  };

  var MAX_DEPTH = 4;
  var MAX_OBJECTS = 40;
  var seen = typeof WeakSet !== "undefined" ? new WeakSet() : null;
  var objectCount = 0;
  var scanNotes = [];

  function isCinema8Name(name) {
    return /cinema8|ivideo/i.test(name || "");
  }

  function describeType(value) {
    if (value === null) return "null";
    if (value === undefined) return "undefined";
    var kind = typeof value;
    if (kind === "function") {
      return "function:" + (value.name || "anonymous");
    }
    if (kind !== "object") return kind;
    if (Array.isArray(value)) return "array";
    if (value instanceof Date) return "date";
    if (value instanceof RegExp) return "regexp";
    return (value.constructor && value.constructor.name) || "object";
  }

  function safePreview(value) {
    var kind = typeof value;
    if (kind === "string") {
      return value.length > 120 ? value.slice(0, 120) + "…" : value;
    }
    if (kind === "number" || kind === "boolean" || kind === "bigint") {
      return String(value);
    }
    if (value === null || value === undefined) {
      return String(value);
    }
    return null;
  }

  function flagMethod(name) {
    var flags = [];
    for (var key in CONTENT_FLAGS) {
      if (CONTENT_FLAGS.hasOwnProperty(key) && CONTENT_FLAGS[key].test(name)) {
        flags.push(key);
      }
    }
    return flags;
  }

  function inferReturnType(name, kind) {
    if (kind === "getter") {
      if (/subtitles?|captions?|transcript|tracks?/i.test(name)) return "array|string|object (getter)";
      if (/duration|currenttime|volume|watchtime|qualitylevel/i.test(name)) return "number|string (getter)";
      if (/metadata|variables|info|config/i.test(name)) return "object (getter)";
      return "unknown (getter)";
    }

    if (/^get[A-Z]/.test(name)) return "unknown (get*)";
    if (/subtitles?$/i.test(name)) return "array|object";
    if (/subtitle$/i.test(name)) return "string|object";
    if (/transcript$/i.test(name)) return "string|array|object";
    if (/duration|currenttime|watchtime|volume/i.test(name)) return "number";
    if (/metadata|variables|info/i.test(name)) return "object";
    if (/^is[A-Z]|paused|muted|loop/i.test(name)) return "boolean";
    return null;
  }

  function getSignature(fn) {
    try {
      var text = Function.prototype.toString.call(fn);
      var match = text.match(/^\\s*(?:function\\s*)?([\\w$]*)\\s*\\(([^)]*)\\)/);
      if (match) {
        return (match[1] || "anonymous") + "(" + (match[2] || "") + ")";
      }
      return text.slice(0, 120);
    } catch (err) {
      return "unavailable";
    }
  }

  function collectOwnProperties(obj) {
    var props = [];
    var names;

    try {
      names = Object.getOwnPropertyNames(obj);
    } catch (err) {
      scanNotes.push("Could not read own properties: " + err);
      return props;
    }

    for (var i = 0; i < names.length; i++) {
      var name = names[i];
      var desc;
      try {
        desc = Object.getOwnPropertyDescriptor(obj, name);
      } catch (err) {
        continue;
      }
      if (!desc) continue;

      if (typeof desc.value === "function") {
        props.push({
          name: name,
          kind: "method",
          type: "function",
          enumerable: !!desc.enumerable,
          valuePreview: getSignature(desc.value),
        });
        continue;
      }

      if (typeof desc.get === "function") {
        props.push({
          name: name,
          kind: "accessor-get",
          type: "accessor",
          enumerable: !!desc.enumerable,
          valuePreview: getSignature(desc.get),
        });
        continue;
      }

      if (typeof desc.set === "function") {
        props.push({
          name: name,
          kind: "accessor-set",
          type: "accessor",
          enumerable: !!desc.enumerable,
          valuePreview: getSignature(desc.set),
        });
        continue;
      }

      var preview = null;
      try {
        preview = safePreview(desc.value);
      } catch (err) {
        preview = "restricted";
      }

      props.push({
        name: name,
        kind: "data",
        type: describeType(desc.value),
        enumerable: !!desc.enumerable,
        valuePreview: preview,
      });
    }

    return props;
  }

  function collectPrototypeMethods(obj) {
    var methods = [];
    var chain = new Set();
    var proto;

    try {
      proto = Object.getPrototypeOf(obj);
    } catch (err) {
      return methods;
    }

    while (proto && proto !== Object.prototype) {
      var owner = (proto.constructor && proto.constructor.name) || "prototype";
      if (chain.has(proto)) break;
      chain.add(proto);

      var names;
      try {
        names = Object.getOwnPropertyNames(proto);
      } catch (err) {
        break;
      }

      for (var i = 0; i < names.length; i++) {
        var name = names[i];
        if (name === "constructor") continue;

        var desc;
        try {
          desc = Object.getOwnPropertyDescriptor(proto, name);
        } catch (err) {
          continue;
        }
        if (!desc) continue;

        if (typeof desc.value === "function") {
          methods.push({
            name: name,
            owner: owner,
            kind: "method",
            arity: desc.value.length,
            signature: getSignature(desc.value),
            inferredReturnType: inferReturnType(name, "method"),
            contentFlags: flagMethod(name),
          });
        } else if (typeof desc.get === "function") {
          methods.push({
            name: name,
            owner: owner,
            kind: "getter",
            arity: desc.get.length,
            signature: getSignature(desc.get),
            inferredReturnType: inferReturnType(name, "getter"),
            contentFlags: flagMethod(name),
          });
        } else if (typeof desc.set === "function") {
          methods.push({
            name: name,
            owner: owner,
            kind: "setter",
            arity: desc.set.length,
            signature: getSignature(desc.set),
            inferredReturnType: null,
            contentFlags: flagMethod(name),
          });
        }
      }

      try {
        proto = Object.getPrototypeOf(proto);
      } catch (err) {
        break;
      }
    }

    return methods;
  }

  function classifyObject(value) {
    if (typeof value === "function") return "constructor";
    if (value && typeof value === "object") {
      if (value.constructor && isCinema8Name(value.constructor.name)) return "instance";
      return "object";
    }
    return "unknown";
  }

  function isRelatedObject(path, value) {
    if (!value) return false;
    if (isCinema8Name(path)) return true;
    if (typeof value === "function" && isCinema8Name(value.name)) return true;
    if (value.constructor && isCinema8Name(value.constructor.name)) return true;
    return false;
  }

  function introspectObject(path, value) {
    var methods = collectPrototypeMethods(value);
    var flagged = methods.filter(function (m) {
      return m.contentFlags.length > 0;
    });

    return {
      path: path,
      name: path.split(".").pop() || path,
      kind: classifyObject(value),
      typeof: typeof value,
      constructorName:
        value && value.constructor ? value.constructor.name || null : null,
      ownProperties: collectOwnProperties(value),
      prototypeMethods: methods,
      flaggedMethods: flagged,
    };
  }

  function remember(value) {
    if (!seen) return true;
    if (value === null || (typeof value !== "object" && typeof value !== "function")) {
      return true;
    }
    if (seen.has(value)) return false;
    seen.add(value);
    return true;
  }

  function walk(root, path, depth) {
    var results = [];
    if (objectCount >= MAX_OBJECTS || depth > MAX_DEPTH) return results;
    if (!remember(root)) return results;

    if (isRelatedObject(path, root)) {
      results.push(introspectObject(path, root));
      objectCount += 1;
    }

    if (root === null || (typeof root !== "object" && typeof root !== "function")) {
      return results;
    }

    var keys = [];
    try {
      keys = Object.keys(root);
    } catch (err) {
      return results;
    }

    for (var i = 0; i < keys.length; i++) {
      if (objectCount >= MAX_OBJECTS) break;
      var key = keys[i];
      if (!isCinema8Name(key)) continue;

      var childPath = path + "." + key;
      var child;
      try {
        child = root[key];
      } catch (err) {
        scanNotes.push("Access denied: " + childPath);
        continue;
      }

      if (child == null) continue;
      if (typeof child === "object" || typeof child === "function") {
        results = results.concat(walk(child, childPath, depth + 1));
        if (isRelatedObject(childPath, child) && !results.some(function (r) { return r.path === childPath; })) {
          results.push(introspectObject(childPath, child));
          objectCount += 1;
        }
      }
    }

    return results;
  }

  function findInstancesOf(Constructor, label) {
    var found = [];
    if (typeof Constructor !== "function") return found;

    function scan(node, path, depth) {
      if (depth > 3 || found.length >= 10) return;
      if (!node || (typeof node !== "object" && typeof node !== "function")) return;
      if (!remember(node)) return;

      try {
        if (typeof node === "object" && node instanceof Constructor) {
          found.push({ path: path, value: node });
        }
      } catch (err) {}

      var keys = [];
      try {
        keys = Object.keys(node);
      } catch (err) {
        return;
      }

      for (var i = 0; i < keys.length; i++) {
        var key = keys[i];
        var child;
        try {
          child = node[key];
        } catch (err) {
          continue;
        }
        if (child && (typeof child === "object" || typeof child === "function")) {
          scan(child, path + "." + key, depth + 1);
        }
      }
    }

    scan(window, "window", 0);
    if (found.length > 0) {
      scanNotes.push("Found " + found.length + " instance(s) of " + label);
    }
    return found;
  }

  function probeIframeWindow(iframe, index) {
    var notes = [];
    try {
      var frameWindow = iframe.contentWindow;
      if (!frameWindow) {
        return { objects: [], notes: ["iframe[" + index + "]: no contentWindow"] };
      }

      var keys = [];
      try {
        keys = Object.keys(frameWindow).filter(isCinema8Name);
      } catch (err) {
        return {
          objects: [],
          notes: ["iframe[" + index + "]: cross-origin — cannot access window (" + err + ")"],
        };
      }

      if (keys.length === 0) {
        notes.push("iframe[" + index + "]: accessible but no cinema8 window keys");
        return { objects: [], notes: notes };
      }

      var objects = [];
      for (var i = 0; i < keys.length; i++) {
        var key = keys[i];
        var value = frameWindow[key];
        if (value && (typeof value === "object" || typeof value === "function")) {
          objects.push(introspectObject("iframe[" + index + "].contentWindow." + key, value));
        }
      }
      notes.push("iframe[" + index + "]: introspected " + objects.length + " object(s)");
      return { objects: objects, notes: notes };
    } catch (err) {
      return {
        objects: [],
        notes: ["iframe[" + index + "]: cross-origin — " + String(err)],
      };
    }
  }

  function detectPlayerReady(objects) {
    for (var i = 0; i < objects.length; i++) {
      var obj = objects[i];
      var methodNames = obj.prototypeMethods.map(function (m) { return m.name; });
      var hasPlayback = methodNames.some(function (n) {
        return /^(play|pause|duration|currentTime|onReady)$/i.test(n);
      });
      var hasSubtitles = methodNames.some(function (n) {
        return /subtitle|caption|transcript/i.test(n);
      });
      if (hasPlayback || hasSubtitles) {
        return "Prototype exposes player API on " + obj.path;
      }
    }

    var cinema8Iframe = false;
    var iframes = document.querySelectorAll("iframe");
    for (var j = 0; j < iframes.length; j++) {
      var src = iframes[j].src || iframes[j].getAttribute("src") || "";
      if (/cinema8/i.test(src)) {
        cinema8Iframe = true;
        break;
      }
    }

    if (cinema8Iframe && objects.length === 0) {
      return "Cinema8 iframe present (player likely inside cross-origin frame)";
    }

    if (objects.length > 0) {
      return "Cinema8-related globals discovered";
    }

    return null;
  }

  // --- Run introspection ---

  var objects = [];
  var dedupe = {};

  // 1. Known globals on window
  for (var g = 0; g < KNOWN_GLOBALS.length; g++) {
    var globalName = KNOWN_GLOBALS[g];
    if (!Object.prototype.hasOwnProperty.call(window, globalName)) continue;
    var globalValue = window[globalName];
    if (globalValue == null) continue;
    var entry = introspectObject("window." + globalName, globalValue);
    objects.push(entry);
    dedupe[entry.path] = true;
    objectCount += 1;

    if (typeof globalValue === "function") {
      var instances = findInstancesOf(globalValue, globalName);
      for (var ins = 0; ins < instances.length; ins++) {
        var inst = instances[ins];
        if (dedupe[inst.path]) continue;
        var instEntry = introspectObject(inst.path, inst.value);
        objects.push(instEntry);
        dedupe[instEntry.path] = true;
      }
    }
  }

  // 2. Any other cinema8/ivideo window keys
  var windowKeys = [];
  try {
    windowKeys = Object.keys(window).filter(isCinema8Name);
  } catch (err) {
    scanNotes.push("Could not enumerate window keys");
  }

  for (var w = 0; w < windowKeys.length; w++) {
    var wKey = windowKeys[w];
    var wPath = "window." + wKey;
    if (dedupe[wPath]) continue;
    var wValue = window[wKey];
    if (wValue == null || (typeof wValue !== "object" && typeof wValue !== "function")) continue;
    var wEntry = introspectObject(wPath, wValue);
    objects.push(wEntry);
    dedupe[wPath] = true;
    objectCount += 1;
  }

  // 3. Shallow walk of window for nested cinema8 properties
  var walked = walk(window, "window", 0);
  for (var x = 0; x < walked.length; x++) {
    if (!dedupe[walked[x].path]) {
      objects.push(walked[x]);
      dedupe[walked[x].path] = true;
    }
  }

  // 4. Probe cinema8 iframes (same-origin only)
  var iframes = document.querySelectorAll("iframe");
  for (var f = 0; f < iframes.length; f++) {
    var src = iframes[f].src || iframes[f].getAttribute("src") || "";
    if (!/cinema8/i.test(src)) continue;
    var frameResult = probeIframeWindow(iframes[f], f);
    scanNotes = scanNotes.concat(frameResult.notes);
    for (var fr = 0; fr < frameResult.objects.length; fr++) {
      if (!dedupe[frameResult.objects[fr].path]) {
        objects.push(frameResult.objects[fr]);
        dedupe[frameResult.objects[fr].path] = true;
      }
    }
  }

  var readyReason = detectPlayerReady(objects);

  window.postMessage(
    {
      source: EVENT,
      url: window.location.href,
      timestamp: new Date().toISOString(),
      playerReady: readyReason !== null,
      readyReason: readyReason,
      objects: objects,
      scanNotes: scanNotes,
    },
    window.location.origin,
  );
})();`;
