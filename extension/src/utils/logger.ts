type LogLevel = "debug" | "info" | "warn" | "error";

const LOG_PREFIX = "[BTK AI]";

function log(level: LogLevel, message: string, meta?: unknown): void {
  const payload = meta !== undefined ? [message, meta] : [message];

  switch (level) {
    case "debug":
      console.debug(LOG_PREFIX, ...payload);
      break;
    case "info":
      console.info(LOG_PREFIX, ...payload);
      break;
    case "warn":
      console.warn(LOG_PREFIX, ...payload);
      break;
    case "error":
      console.error(LOG_PREFIX, ...payload);
      break;
  }
}

export const logger = {
  debug: (message: string, meta?: unknown) => log("debug", message, meta),
  info: (message: string, meta?: unknown) => log("info", message, meta),
  warn: (message: string, meta?: unknown) => log("warn", message, meta),
  error: (message: string, meta?: unknown) => log("error", message, meta),
};
