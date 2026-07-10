interface Props {
  mode: "short" | "detailed";
  onChange(mode: "short" | "detailed"): void;
}

export function ModeSelector({
  onChange,
}: Props) {
  return (
    <div>
      <button onClick={() => onChange("short")}>
        ⚡ Kısa Özet
      </button>

      <button onClick={() => onChange("detailed")}>
        📚 Detaylı Ders Notu
      </button>
    </div>
  );
}