interface Props {
  mode: "short" | "detailed";
}

export function SummaryInfo({ mode }: Props) {
  return (
    <div className="summary-info">
      <span>
        {mode === "short"
          ? "⚡ Akıllı Özet"
          : "📚 Ders Notu"}
      </span>

      <span>GPT-5.5</span>

      <span>
        {new Date().toLocaleTimeString("tr-TR", {
          hour: "2-digit",
          minute: "2-digit",
        })}
      </span>
    </div>
  );
}