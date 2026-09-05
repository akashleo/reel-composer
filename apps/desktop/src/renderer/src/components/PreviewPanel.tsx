import React from "react";
import { useSelectedClip, useCurrentTime, useTimelineStore } from "@reel-composer/state";

export function PreviewPanel(): JSX.Element {
  const selectedClip = useSelectedClip();
  const currentTime = useCurrentTime();
  const { timeline } = useTimelineStore();
  const videoRef = React.useRef<HTMLVideoElement>(null);

  const asset = React.useMemo(() => {
    if (!selectedClip || !timeline) return null;
    return timeline.assets.find((a) => a.id === selectedClip.assetId) ?? null;
  }, [selectedClip, timeline]);

  const mediaUrl = React.useMemo(() => {
    if (!asset || asset.type !== "video") return null;
    return window.desktopAPI.getMediaUrl(asset.path);
  }, [asset]);

  React.useEffect(() => {
    if (videoRef.current && mediaUrl) {
      videoRef.current.currentTime = currentTime / 1000;
    }
  }, [currentTime, mediaUrl]);

  const formatTime = (ms: number): string => {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    const milliseconds = ms % 1000;
    return `${minutes.toString().padStart(2, "0")}:${seconds
      .toString()
      .padStart(2, "0")}.${Math.floor(milliseconds / 10)
      .toString()
      .padStart(2, "0")}`;
  };

  return (
    <div className="preview-panel">
      <div className="preview-container">
        {mediaUrl ? (
          <video
            ref={videoRef}
            className="preview-video"
            src={mediaUrl}
            controls
            muted
            preload="metadata"
          />
        ) : (
          <div className="preview-placeholder">
            <div className="preview-icon">🎥</div>
            <div className="preview-text">
              {selectedClip ? `Preview: ${selectedClip.type}` : "No clip selected"}
            </div>
          </div>
        )}
      </div>
      <div className="preview-info">
        <div className="info-row">
          <span className="info-label">Current Time:</span>
          <span className="info-value">{formatTime(currentTime)}</span>
        </div>
        {selectedClip && (
          <>
            <div className="info-row">
              <span className="info-label">Selected Clip:</span>
              <span className="info-value">{selectedClip.type}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Duration:</span>
              <span className="info-value">{formatTime(selectedClip.duration)}</span>
            </div>
            {asset && (
              <div className="info-row">
                <span className="info-label">Asset:</span>
                <span className="info-value">{asset.name}</span>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
