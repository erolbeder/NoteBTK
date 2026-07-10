import { useEffect, useState } from "react";

import { EXTENSION_NAME } from "@/utils/constants";

interface TranscriptData {
  videoId: string;
  transcript: string;
}

export function App(): React.ReactElement {
  const [data, setData] = useState<TranscriptData | null>(null);

  useEffect(() => {
    chrome.storage.session.get("transcript").then((result) => {
      if (result.transcript) {
        setData(result.transcript as TranscriptData);
      }
    });

    const listener = (
      changes: { [key: string]: chrome.storage.StorageChange },
      areaName: string,
    ) => {
      if (areaName !== "session") {
        return;
      }

      if (changes.transcript?.newValue) {
        setData(changes.transcript.newValue as TranscriptData);
      }
    };

    chrome.storage.onChanged.addListener(listener);

    return () => {
      chrome.storage.onChanged.removeListener(listener);
    };
  }, []);

  return (
    <div className="panel panel--wide">
      <header className="panel__header">
        <span className="panel__icon">🤖</span>

        <h1 className="panel__title">{EXTENSION_NAME}</h1>
      </header>

      {!data ? (
        <p>Henüz transcript bulunamadı.</p>
      ) : (
        <>
          <h2>Video</h2>

          <code>{data.videoId}</code>

          <h2 style={{ marginTop: 20 }}>Transcript</h2>

          <pre
            style={{
              whiteSpace: "pre-wrap",
              fontSize: 13,
              lineHeight: 1.5,
              maxHeight: 500,
              overflowY: "auto",
            }}
          >
            {data.transcript}
          </pre>
        </>
      )}
    </div>
  );
}