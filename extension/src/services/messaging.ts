export type MessageType =
  | "PING"
  | "SUBTITLE_DATA"
  | "VIDEO_ID_FOUND"
  | "SUMMARY_REQUEST"
  | "SUMMARY_RESPONSE";
export interface PingMessage {
  type: "PING";
}

export interface SubtitleDataMessage {
  
  type: "SUBTITLE_DATA";
  payload: unknown;
  url?: string;
}
export interface VideoIdMessage {
  type: "VIDEO_ID_FOUND";
  videoId: string;
}
export interface SummaryRequestMessage {
  type: "SUMMARY_REQUEST";
  mode: "short" | "detailed";
}

export interface SummaryResponseMessage {
  type: "SUMMARY_RESPONSE";
  summary: string;
}
export type MessagePayload =
  | PingMessage
  | SubtitleDataMessage
  | VideoIdMessage
  | SummaryRequestMessage
  | SummaryResponseMessage;
export interface MessageResponse {
  ok: boolean;
  source?: string;
}

/**
 * Typed messaging layer between extension contexts (popup, content, background).
 * Centralizes error handling and response normalization.
 */
class MessagingService {
  async send(payload: MessagePayload): Promise<MessageResponse> {
    try {
      const response = await chrome.runtime.sendMessage(payload);
      return (response ?? { ok: false }) as MessageResponse;
    } catch (error) {
      if (error instanceof Error && error.message.includes("Receiving end does not exist")) {
        return { ok: false };
      }
      throw error;
    }
  }
}

export const messagingService = new MessagingService();

function isSubtitleDataMessage(message: unknown): message is SubtitleDataMessage {
  return (
    typeof message === "object" &&
    message !== null &&
    "type" in message &&
    message.type === "SUBTITLE_DATA" &&
    "payload" in message
  );
}

function isVideoIdMessage(
  message: unknown,
): message is VideoIdMessage {
  return (
    typeof message === "object" &&
    message !== null &&
    "type" in message &&
    message.type === "VIDEO_ID_FOUND" &&
    "videoId" in message
  );
}
function isSummaryRequestMessage(
  message: unknown,
): message is SummaryRequestMessage {
  return (
    typeof message === "object" &&
    message !== null &&
    "type" in message &&
    message.type === "SUMMARY_REQUEST"
  );
}

export {
  isSubtitleDataMessage,
  isVideoIdMessage,
  isSummaryRequestMessage,
};

