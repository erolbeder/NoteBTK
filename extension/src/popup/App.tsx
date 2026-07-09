import { useSidePanel } from "@/hooks/useSidePanel";
import { EXTENSION_NAME } from "@/utils/constants";

export function App(): React.ReactElement {
  const { openSidePanel, isSupported } = useSidePanel();

  return (
    <div className="panel">
      <header className="panel__header">
        <span className="panel__icon" aria-hidden="true">
          🤖
        </span>
        <h1 className="panel__title">{EXTENSION_NAME}</h1>
      </header>

      <p className="panel__description">
        Your assistant for the BTK Akademi learning platform.
      </p>

      {isSupported ? (
        <button
          type="button"
          className="panel__button"
          onClick={() => void openSidePanel()}
        >
          Open Side Panel
        </button>
      ) : (
        <p className="panel__note">Side Panel is not supported in this browser.</p>
      )}
    </div>
  );
}
