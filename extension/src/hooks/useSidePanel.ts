import { useCallback, useMemo } from "react";

interface UseSidePanelResult {
  isSupported: boolean;
  openSidePanel: () => Promise<void>;
}

/**
 * Hook for Side Panel API interactions from popup or other UI surfaces.
 */
export function useSidePanel(): UseSidePanelResult {
  const isSupported = useMemo(
    () => typeof chrome !== "undefined" && Boolean(chrome.sidePanel),
    [],
  );

  const openSidePanel = useCallback(async (): Promise<void> => {
    if (!isSupported) {
      return;
    }

    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.windowId !== undefined) {
      await chrome.sidePanel.open({ windowId: tab.windowId });
    }
  }, [isSupported]);

  return { isSupported, openSidePanel };
}
