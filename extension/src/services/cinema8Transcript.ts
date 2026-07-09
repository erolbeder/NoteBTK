export interface TranscriptResponse {
  subtitle?: unknown;
}

export async function fetchTranscript(videoId: string) {
  const response = await fetch(
    `https://cinema8.com/api/v1/uscene/${videoId}?sub=tr`,
  );

  if (!response.ok) {
    throw new Error(
      `Cinema8 API returned ${response.status}`,
    );
  }

  const json: TranscriptResponse = await response.json();

  return json;
}
export function subtitleToText(subtitle: any[]): string {
  if (!Array.isArray(subtitle)) {
    return "";
  }

  return subtitle
    .map((segment) => {
      if (!Array.isArray(segment.words)) {
        return "";
      }

      return segment.words
        .map((word: any) => word.word)
        .join(" ");
    })
    .join("\n");
}