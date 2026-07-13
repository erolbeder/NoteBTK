import type { LessonData } from "@/types/lesson";
import { BookOpen, Clock } from "lucide-react";

interface Props {
  lesson: LessonData;
}

export function VideoCard({ lesson }: Props) {
  const duration = lesson.duration
    ? `${Math.round(lesson.duration / 60)} dk`
    : "Süre bilinmiyor";

  return (
    <div className="video-card">
      <div className="video-title">
        <BookOpen size={18} />
        <span>{lesson.title || "BTK Akademi Dersi"}</span>
      </div>

      <div className="video-subtitle">
        <Clock size={15} />
        <span>{duration}</span>
      </div>
    </div>
  );
}