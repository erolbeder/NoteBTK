export function LoadingCard() {
  return (
    <div className="summary">
      <div className="loading-card">
        <div className="spinner" />

        <h3>AI özet hazırlanıyor...</h3>

        <p>
          Ders analiz ediliyor. Bu işlem birkaç saniye sürebilir.
        </p>
      </div>
    </div>
  );
}