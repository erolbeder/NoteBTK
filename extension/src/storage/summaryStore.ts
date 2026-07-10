export interface SummaryState {
  status: "idle" | "loading" | "success" | "error";
  mode: "short" | "detailed";
  summary: string;
  error?: string;
}

export const EMPTY_SUMMARY: SummaryState = {
  status: "idle",
  mode: "short",
  summary: "",
};

export async function setSummary(state: SummaryState) {
  await chrome.storage.session.set({
    summary: state,
  });
}

export async function getSummary(): Promise<SummaryState> {
  const result = await chrome.storage.session.get("summary");

  return result.summary ?? EMPTY_SUMMARY;
}