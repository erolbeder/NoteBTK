import { summarize } from "@/services/summaryApi";
import { useEffect, useState } from "react";
import "./App.css";
import { VideoCard } from "./components/VideoCard";
import type { LessonData } from "@/types/lesson";
import { Header } from "./components/Header";
import {
  Sparkles,
  LoaderCircle,
} from "lucide-react";
import { ActionBar } from "./components/ActionBar";
import { SummaryCard } from "./components/SummaryCard";
import { TranscriptAccordion } from "./components/TranscriptAccordion";
import { ModeSelector } from "./components/ModeSelector";
import { LoadingCard } from "./components/LoadingCard";
import { SummaryInfo } from "./components/SummaryInfo";

type SummaryMode = "short" | "detailed";

export function App(): React.ReactElement {
  const [data, setData] = useState<LessonData | null>(null);
  const [mode, setMode] = useState<SummaryMode>("short");
  const [summary, setSummary] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<"summary" | "transcript">("summary");

  useEffect(() => {
  chrome.storage.session.get("lesson").then((result) => {
    if (result.lesson) {
      setData(result.lesson as LessonData);
    }
  });

  const listener = (
    changes: { [key: string]: chrome.storage.StorageChange },
    areaName: string,
  ) => {
    if (areaName !== "session") return;

    if (changes.lesson?.newValue) {
      setData(changes.lesson.newValue as LessonData);
    }
  };

  chrome.storage.onChanged.addListener(listener);

  return () => {
    chrome.storage.onChanged.removeListener(listener);
  };
}, []);

  async function handleGenerate() {
  if (!data) return;

  try {
    setLoading(true);
    setSummary("");

    const result = await summarize(data.transcript, mode);

    setSummary(result);
  } catch (err) {
    console.error(err);
    setSummary("Özet oluşturulamadı.");
  } finally {
    setLoading(false);
  }
  } 


async function handleCopy() {
  if (!summary) return;

  await navigator.clipboard.writeText(summary);

  setCopied(true);

  setTimeout(() => setCopied(false), 2000);
}
  return (
    <div className="container">
    <Header />

      {!data ? (
        <p>Transcript bulunamadı.</p>
      ) : (
        <>
          <VideoCard lesson={data} />

          <ModeSelector
  mode={mode}
  onChange={setMode}
  disabled={loading}
/>

          <button
  className="generate-btn"
  onClick={handleGenerate}
  disabled={loading}
>
            {loading ? (
  <>
    <LoaderCircle size={18} className="spin" />
    Oluşturuluyor...
  </>
) : (
  <>
    <Sparkles size={18} />
    AI Özet Oluştur
  </>
)}
          </button>
          {summary && (
  <ActionBar
    copied={copied}
    onCopy={handleCopy}
    onRegenerate={handleGenerate}
    disabled={loading}
  />
)}
<div className="tabs">
  <button
    className={`tab ${activeTab === "summary" ? "active" : ""}`}
    onClick={() => setActiveTab("summary")}
  >
    📝 Özet
  </button>

  <button
    className={`tab ${activeTab === "transcript" ? "active" : ""}`}
    onClick={() => setActiveTab("transcript")}
  >
    📄 Transcript
  </button>
</div>
{summary && (
    <SummaryInfo mode={mode} />
)}
         {activeTab === "summary" &&
(
    loading
    ? <LoadingCard/>
    : <SummaryCard
        loading={false}
        summary={summary}
      />
)}
          {activeTab === "transcript" && (
  <TranscriptAccordion transcript={data.transcript} />
)}
        </>
      )}
    </div>
  );
}