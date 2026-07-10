export interface TranscriptState {
  videoId: string;
  transcript: string;
}

let currentTranscript: TranscriptState | null = null;

export function setTranscript(state: TranscriptState): void {
  currentTranscript = state;
}

export function getTranscript(): TranscriptState | null {
  return currentTranscript;
}