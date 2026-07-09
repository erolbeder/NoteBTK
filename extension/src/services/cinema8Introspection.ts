import { CINEMA8_INTROSPECTION_PROBE_EVENT, type Cinema8ContentFlag } from "@/utils/constants";
import { logger } from "@/utils/logger";

export interface IntrospectedProperty {
  name: string;
  kind: "data" | "accessor-get" | "accessor-set" | "method";
  type: string;
  enumerable: boolean;
  valuePreview: string | null;
}

export interface IntrospectedMethod {
  name: string;
  owner: string;
  kind: "method" | "getter" | "setter";
  arity: number;
  signature: string;
  inferredReturnType: string | null;
  contentFlags: Cinema8ContentFlag[];
}

export interface IntrospectedObject {
  path: string;
  name: string;
  kind: "constructor" | "instance" | "namespace" | "object" | "unknown";
  typeof: string;
  constructorName: string | null;
  ownProperties: IntrospectedProperty[];
  prototypeMethods: IntrospectedMethod[];
  flaggedMethods: IntrospectedMethod[];
}

export interface Cinema8IntrospectionReport {
  url: string;
  timestamp: string;
  playerReady: boolean;
  readyReason: string | null;
  objects: IntrospectedObject[];
  scanNotes: string[];
}

export function parseIntrospectionProbeMessage(data: unknown): Cinema8IntrospectionReport | null {
  if (
    typeof data !== "object" ||
    data === null ||
    !("source" in data) ||
    data.source !== CINEMA8_INTROSPECTION_PROBE_EVENT
  ) {
    return null;
  }

  const payload = data as Partial<Cinema8IntrospectionReport>;
  if (!Array.isArray(payload.objects)) {
    return null;
  }

  return {
    url: payload.url ?? "",
    timestamp: payload.timestamp ?? new Date().toISOString(),
    playerReady: payload.playerReady ?? false,
    readyReason: payload.readyReason ?? null,
    objects: payload.objects,
    scanNotes: payload.scanNotes ?? [],
  };
}

export function logIntrospectionReport(report: Cinema8IntrospectionReport): void {
  logger.info("Cinema8 player introspection started", {
    url: report.url,
    playerReady: report.playerReady,
    readyReason: report.readyReason,
  });

  if (report.scanNotes.length > 0) {
    for (const note of report.scanNotes) {
      logger.info(`Scan note: ${note}`);
    }
  }

  if (report.objects.length === 0) {
    logger.info("No Cinema8-related JavaScript objects found on page");
    logger.info("Cinema8 player introspection complete");
    return;
  }

  for (const object of report.objects) {
    logger.info(`Object: ${object.path}`, {
      name: object.name,
      kind: object.kind,
      typeof: object.typeof,
      constructor: object.constructorName,
    });

    if (object.ownProperties.length > 0) {
      logger.info(`Own properties [${object.path}]:`, object.ownProperties);
    } else {
      logger.info(`Own properties [${object.path}]: none`);
    }

    if (object.prototypeMethods.length > 0) {
      logger.info(`Prototype methods [${object.path}]:`, object.prototypeMethods);
    } else {
      logger.info(`Prototype methods [${object.path}]: none`);
    }

    if (object.flaggedMethods.length > 0) {
      logger.info(`Candidate content/metadata methods [${object.path}]:`, object.flaggedMethods);
    }
  }

  const allFlagged = report.objects.flatMap((object) =>
    object.flaggedMethods.map((method) => ({
      object: object.path,
      method: method.name,
      flags: method.contentFlags,
      inferredReturnType: method.inferredReturnType,
      signature: method.signature,
    })),
  );

  if (allFlagged.length > 0) {
    logger.info("Summary — methods that may return subtitles / transcript / metadata:", allFlagged);
  } else {
    logger.info("Summary — no subtitle/transcript/metadata candidate methods found");
  }

  logger.info("Cinema8 player introspection complete", {
    objectCount: report.objects.length,
    flaggedMethodCount: allFlagged.length,
  });
}
