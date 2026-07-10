import { Sparkles, FileText } from "lucide-react";

interface Props {
  mode: "short" | "detailed";
  onChange(mode: "short" | "detailed"): void;
  disabled: boolean;
}

export function ModeSelector({
  mode,
  onChange,
  disabled,
}: Props) {
  return (
    <div className="mode-group">
      <button
        className={`mode-btn ${mode === "short" ? "active" : ""}`}
        onClick={() => onChange("short")}
        disabled={disabled}
      >
        <Sparkles size={16} />
        Akıllı Özet
      </button>

      <button
        className={`mode-btn ${mode === "detailed" ? "active" : ""}`}
        onClick={() => onChange("detailed")}
        disabled={disabled}
      >
        <FileText size={16} />
        Ders Notu
      </button>
    </div>
  );
}