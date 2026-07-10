interface Props {
  transcript: string;
}

export function TranscriptAccordion({
  transcript,
}: Props) {
  return (
    <div className="summary">
      <pre className="transcript-content">
        {transcript}
      </pre>
    </div>
  );
}