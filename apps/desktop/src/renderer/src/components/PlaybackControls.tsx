import React from "react";
import { useActions, useCurrentTime, useIsPlaying, useTimelineDuration } from "@reel-composer/state";
import { createTimePosition } from "@reel-composer/shared-types";

export function PlaybackControls(): JSX.Element {
  const { play, pause, setCurrentTime } = useActions();
  const isPlaying = useIsPlaying();
  const currentTime = useCurrentTime();
  const duration = useTimelineDuration();

  const handlePlayPause = (): void => {
    if (isPlaying) {
      pause();
    } else {
      play();
    }
  };

  const handleTimelineClick = (e: React.MouseEvent<HTMLDivElement>): void => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percent = Math.max(0, Math.min(1, x / rect.width));
    const newTime = Math.floor(percent * duration);
    setCurrentTime(createTimePosition(newTime));
  };

  const formatTime = (ms: number): string => {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  };

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className="playback-controls">
      <button onClick={handlePlayPause} className="play-button" title={isPlaying ? "Pause" : "Play"}>
        {isPlaying ? "⏸" : "▶"}
      </button>

      <div className="time-display">
        <span>{formatTime(currentTime)}</span>
        <span className="separator">/</span>
        <span>{formatTime(duration)}</span>
      </div>

      <div className="timeline-scrub" onClick={handleTimelineClick}>
        <div className="scrub-progress" style={{ width: `${progress}%` }} />
        <div className="scrub-handle" style={{ left: `${progress}%` }} />
      </div>
    </div>
  );
}
