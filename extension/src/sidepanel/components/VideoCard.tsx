import type { LessonData } from "@/types/lesson";

interface Props {
  lesson: LessonData;
}

export function VideoCard({ lesson }: Props) {
  return (
    <div className="video-card">
      <div className="video-title">
        📖 {lesson.title || "BTK Akademi Dersi"}
      </div>

      <div className="video-subtitle">
        {lesson.duration
          ? `⏱ ${Math.round(lesson.duration / 60)} dk`
          : `🆔 ${lesson.videoId}`}
      </div>
    </div>
  );
}