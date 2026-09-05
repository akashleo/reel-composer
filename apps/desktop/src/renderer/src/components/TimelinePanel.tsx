import React from "react";
import {
  useTracks,
  useSelectedClip,
  useSelectedTrackId,
  useActions,
  useCurrentTime,
} from "@reel-composer/state";

export function TimelinePanel(): JSX.Element {
  const tracks = useTracks();
  const selectedTrackId = useSelectedTrackId();
  const selectedClip = useSelectedClip();
  const { selectTrack, selectClip, removeClip, reorderClip } = useActions();
  const currentTime = useCurrentTime();

  const selectedTrack = React.useMemo(
    () => tracks.find((t) => t.id === selectedTrackId),
    [tracks, selectedTrackId]
  );

  const videoTrack = React.useMemo(() => tracks.find((t) => t.type === "video"), [tracks]);

  const totalDuration = React.useMemo(
    () => videoTrack?.clips.reduce((sum, clip) => sum + clip.duration, 0) ?? 0,
    [videoTrack]
  );

  const handleClipClick = (clipId: string, trackId: string): void => {
    selectTrack(trackId);
    selectClip(clipId, trackId);
  };

  const handleDeleteClip = (clipId: string, e: React.MouseEvent): void => {
    e.stopPropagation();
    removeClip(clipId);
  };

  const handleClipReorder = (clipId: string, direction: "left" | "right"): void => {
    if (!videoTrack) return;
    const currentIndex = videoTrack.clips.findIndex((c) => c.id === clipId);
    if (currentIndex === -1) return;

    const newIndex = direction === "left" ? currentIndex - 1 : currentIndex + 1;

    if (newIndex < 0 || newIndex >= videoTrack.clips.length) return;

    reorderClip(clipId, newIndex);
  };

  const formatTime = (ms: number): string => {
    const seconds = Math.floor(ms / 1000);
    return `${seconds}s`;
  };

  return (
    <div className="timeline-panel">
      {videoTrack ? (
        <div className="timeline-container">
          <div className="timeline-ruler">
            <div className="ruler-track">
              <div className="ruler-labels">
                {[0, 5, 10, 15, 20, 25, 30].map((time) => {
                  const position = totalDuration > 0 ? (time * 1000 * 100) / totalDuration : 0;
                  if (position > 100) return null;
                  return (
                    <div key={time} className="ruler-label" style={{ left: `${position}%` }}>
                      {formatTime(time * 1000)}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="timeline-track">
            <div className="track-label">Video</div>
            <div className="track-clips">
              {videoTrack.clips.map((clip, index) => {
                const clipStart = clip.startTime;
                const clipEnd = clip.startTime + clip.duration;
                const startPercent = totalDuration > 0 ? (clipStart / totalDuration) * 100 : 0;
                const widthPercent = totalDuration > 0 ? (clip.duration / totalDuration) * 100 : 0;
                const isSelected =
                  selectedTrackId === videoTrack.id && selectedClip?.id === clip.id;

                return (
                  <div
                    key={clip.id}
                    className={`clip ${isSelected ? "selected" : ""}`}
                    style={{
                      left: `${startPercent}%`,
                      width: `${widthPercent}%`,
                    }}
                    onClick={() => handleClipClick(clip.id, videoTrack.id)}
                    title={`${clip.type} - ${formatTime(clip.duration)}`}
                  >
                    <div className="clip-content">
                      <span className="clip-label">{clip.type}</span>
                      {isSelected && (
                        <div className="clip-controls">
                          <button
                            className="clip-btn reorder-btn"
                            onClick={() => handleClipReorder(clip.id, "left")}
                            disabled={index === 0}
                            title="Move left"
                          >
                            ←
                          </button>
                          <button
                            className="clip-btn delete-btn"
                            onClick={(e) => handleDeleteClip(clip.id, e)}
                            title="Delete clip"
                          >
                            ✕
                          </button>
                          <button
                            className="clip-btn reorder-btn"
                            onClick={() => handleClipReorder(clip.id, "right")}
                            disabled={index === videoTrack.clips.length - 1}
                            title="Move right"
                          >
                            →
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              <div
                className="playhead"
                style={{
                  left: totalDuration > 0 ? `${(currentTime / totalDuration) * 100}%` : "0%",
                }}
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="empty-timeline">
          <p>No video track. Create a new project to get started.</p>
        </div>
      )}
    </div>
  );
}
