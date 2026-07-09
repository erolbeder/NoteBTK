import { EXTENSION_NAME, TARGET_HOST } from "@/utils/constants";

export function App(): React.ReactElement {
  return (
    <div className="panel panel--wide">
      <header className="panel__header">
        <span className="panel__icon" aria-hidden="true">
          🤖
        </span>
        <h1 className="panel__title">{EXTENSION_NAME}</h1>
      </header>

      <section className="panel__section">
        <h2 className="panel__subtitle">Status</h2>
        <p className="panel__description">
          Extension is active on{" "}
          <code className="panel__code">{TARGET_HOST}</code> pages.
        </p>
      </section>

      <section className="panel__section">
        <h2 className="panel__subtitle">Getting Started</h2>
        <p className="panel__description">
          Navigate to a BTK Akademi course page. The assistant badge will appear
          in the bottom-right corner when the page is ready.
        </p>
      </section>
    </div>
  );
}
