import React from "react";
import { useActions, useAssets } from "@reel-composer/state";
import { createDuration, type AssetProbeMetadata } from "@reel-composer/shared-types";

interface ImportingFile {
  path: string;
  name: string;
  status: "pending" | "probing" | "done" | "error";
  error?: string;
}

export function MediaPanel(): JSX.Element {
  const assets = useAssets();
  const { addAsset, addClip } = useActions();
  const [importing, setImporting] = React.useState(false);
  const [files, setFiles] = React.useState<ImportingFile[]>([]);

  const handleImport = async (): Promise<void> => {
    const result = await window.desktopAPI.selectMediaFiles();

    if (result.canceled || !result.files) {
      return;
    }

    if (result.error) {
      console.error("Media import error:", result.error);
      return;
    }

    const importingFiles: ImportingFile[] = result.files.map((file) => ({
      ...file,
      status: "pending",
    }));

    setImporting(true);
    setFiles(importingFiles);

    try {
      await Promise.all(
        importingFiles.map(async (file, index) => {
          updateFileStatus(index, { status: "probing" });

          const probeResult = await window.desktopAPI.probeMedia(file.path);

          if (!probeResult.success || !probeResult.metadata) {
            updateFileStatus(index, {
              status: "error",
              error: probeResult.error ?? "Failed to probe media",
            });
            return;
          }

          const metadata = probeResult.metadata;
          const assetId = `asset-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

          addAsset(buildAsset(file, assetId, metadata));
          updateFileStatus(index, { status: "done" });
        })
      );
    } finally {
      setImporting(false);
    }
  };

  const updateFileStatus = (index: number, update: Partial<ImportingFile>): void => {
    setFiles((current) =>
      current.map((file, i) => (i === index ? { ...file, ...update } : file))
    );
  };

  const handleAssetClick = (assetId: string): void => {
    addClip(assetId);
  };

  const formatDuration = (ms: number): string => {
    const seconds = Math.floor(ms / 1000);
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <div className="media-panel">
      <div className="media-header">
        <h2>Media</h2>
        <button onClick={handleImport} disabled={importing} className="import-btn">
          {importing ? "Importing..." : "+ Import"}
        </button>
      </div>

      {importing && files.length > 0 && (
        <div className="import-status">
          {files.map((file, index) => (
            <div key={index} className={`import-file import-file--${file.status}`}>
              <span className="import-file-name">{file.name}</span>
              <span className="import-file-badge">
                {file.status === "done" && "✓"}
                {file.status === "error" && "✕"}
                {(file.status === "pending" || file.status === "probing") && "..."}
              </span>
              {file.error && <span className="import-file-error">{file.error}</span>}
            </div>
          ))}
        </div>
      )}

      <div className="media-list">
        {assets.length === 0 ? (
          <p className="empty-state">No media imported. Click "+ Import" to add video files.</p>
        ) : (
          assets.map((asset) => (
            <div
              key={asset.id}
              className="media-item"
              onClick={() => handleAssetClick(asset.id)}
              title={`${asset.name} - Click to add to timeline`}
            >
              <div className="media-thumbnail">
                <div className="thumbnail-placeholder">🎬</div>
              </div>
              <div className="media-info">
                <div className="media-name">{asset.name}</div>
                <div className="media-duration">
                  {asset.duration ? formatDuration(asset.duration) : "--:--"}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function buildAsset(
  file: { path: string; name: string },
  assetId: string,
  metadata: AssetProbeMetadata
): {
  id: string;
  type: "video";
  path: string;
  name: string;
  duration: ReturnType<typeof createDuration>;
  width: number;
  height: number;
  frameRate: number;
  probe: AssetProbeMetadata;
} {
  return {
    id: assetId,
    type: "video",
    path: file.path,
    name: file.name,
    duration: createDuration(metadata.duration),
    width: metadata.width,
    height: metadata.height,
    frameRate: metadata.frameRate,
    probe: metadata,
  };
}
