interface Props {
  copied: boolean;
  onCopy: () => void;
  onRegenerate: () => void;
  disabled: boolean;
}

export function ActionBar({
  copied,
  onCopy,
  onRegenerate,
  disabled,
}: Props) {
  return (
    <div className="action-bar">
      <button
        className="secondary-btn"
        onClick={onCopy}
        disabled={disabled}
      >
        {copied ? "✅ Kopyalandı" : "📋 Kopyala"}
      </button>

      <button
        className="secondary-btn"
        onClick={onRegenerate}
        disabled={disabled}
      >
        🔄 Yeniden Oluştur
      </button>
    </div>
  );
}