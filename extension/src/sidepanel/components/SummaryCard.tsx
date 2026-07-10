import ReactMarkdown from "react-markdown";

interface SummaryCardProps {
  loading: boolean;
  summary: string;
}

export function SummaryCard({
  loading,
  summary,
}: SummaryCardProps) {
  return (
    <div className="summary">
      {loading ? (
        <div className="skeleton" />
      ) : summary ? (
        <ReactMarkdown>{summary}</ReactMarkdown>
      ) : (
        "Henüz özet oluşturulmadı."
      )}
    </div>
  );
}