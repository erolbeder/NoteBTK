interface Props {
  summary: string;
}

export function SummaryCard({ summary }: Props) {
  if (!summary) {
    return (
      <div className="summary-card">
        <p>Henüz özet oluşturulmadı.</p>
    </div>
    );
  }

  return (
    <div className="summary-card">
      {summary}
    </div>
  );
}