interface Props {
  transcript: string;
}

export function TranscriptAccordion({
  transcript,
}: Props) {
  return (
    <details>
      <summary>Transcript</summary>

      <pre>{transcript}</pre>
    </details>
  );
}