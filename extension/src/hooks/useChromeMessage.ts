import { useCallback, useEffect, useState } from "react";

import { messagingService } from "@/services/messaging";
import type { MessagePayload, MessageResponse } from "@/services/messaging";

interface UseChromeMessageResult<T extends MessagePayload> {
  sendMessage: (payload: T) => Promise<MessageResponse>;
  lastResponse: MessageResponse | null;
  isLoading: boolean;
  error: Error | null;
}

/**
 * Generic hook for typed runtime messaging between extension contexts.
 */
export function useChromeMessage<T extends MessagePayload>(): UseChromeMessageResult<T> {
  const [lastResponse, setLastResponse] = useState<MessageResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const sendMessage = useCallback(async (payload: T): Promise<MessageResponse> => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await messagingService.send(payload);
      setLastResponse(response);
      return response;
    } catch (err) {
      const normalized = err instanceof Error ? err : new Error(String(err));
      setError(normalized);
      throw normalized;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    return () => {
      setLastResponse(null);
      setError(null);
    };
  }, []);

  return { sendMessage, lastResponse, isLoading, error };
}
