import React from "react";
import { useActions, useTimelineStore, useExportState } from "@reel-composer/state";

export function Header(): JSX.Element {
  const { timeline } = useTimelineStore();
  const exportState = useExportState();
  const {
    createProject,
    loadProject,
    resetProject,
    startExport,
    completeExport,
    failExport,
    cancelExport,
    resetExport,
    updateExportProgress,
  } = useActions();
  const [status, setStatus] = React.useState<string>("Ready");

  React.useEffect(() => {
    const unsubscribe = window.desktopAPI.onExportProgress((event) => {
      updateExportProgress(event.percent);
    });
    return unsubscribe;
  }, [updateExportProgress]);

  const handleNew = async (): Promise<void> => {
    createProject("New Reel Composer Project");
    await window.desktopAPI.newProject();
    setStatus("New project created");
  };

  const handleOpen = async (): Promise<void> => {
    const result = await window.desktopAPI.openProject();

    if (result.canceled) {
      setStatus("Open canceled");
      return;
    }

    if (result.error) {
      setStatus(`Open failed: ${result.error}`);
      return;
    }

    if (result.timeline) {
      loadProject(result.timeline);
      setStatus(`Loaded project from ${result.filePath ?? "file"}`);
    }
  };

  const handleSave = async (): Promise<void> => {
    if (!timeline) {
      setStatus("Create a project first");
      return;
    }

    const result = await window.desktopAPI.saveProject({ timeline });

    if (result.canceled) {
      setStatus("Save canceled");
      return;
    }

    if (result.error) {
      setStatus(`Save failed: ${result.error}`);
      return;
    }

    setStatus(`Saved project to ${result.filePath ?? "file"}`);
  };

  const handleExport = async (): Promise<void> => {
    if (!timeline) {
      setStatus("Create a project first");
      return;
    }

    const videoTrack = timeline.tracks.find((t) => t.type === "video");
    if (!videoTrack || videoTrack.clips.length === 0) {
      setStatus("Add at least one video clip before exporting.");
      return;
    }

    // Use the Electron file dialog through the snapshot export handler.
    // We only need the path; if cancelled, the user selected nothing.
    const pickResult = await window.desktopAPI.exportProject({ timeline });

    if (pickResult.canceled || !pickResult.outputPath) {
      setStatus("Export canceled");
      return;
    }

    const outputPath = pickResult.outputPath.endsWith(".mp4")
      ? pickResult.outputPath
      : `${pickResult.outputPath}.mp4`;

    startExport();
    setStatus("Exporting...");

    try {
      const result = await window.desktopAPI.exportTimeline({ timeline, outputPath });

      if (result.status === "cancelled") {
        cancelExport();
        setStatus("Export cancelled");
        return;
      }

      if (!result.success || result.status === "failed") {
        failExport(result.error ?? "Export failed");
        setStatus(`Export failed: ${result.error ?? "unknown error"}`);
        return;
      }

      completeExport(result.outputPath ?? outputPath);
      setStatus(`Exported to ${result.outputPath ?? outputPath}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Export failed";
      failExport(message);
      setStatus(`Export failed: ${message}`);
    }
  };

  const handleCancelExport = (): void => {
    window.desktopAPI.cancelExport();
  };

  const handleReset = (): void => {
    resetProject();
    resetExport();
    setStatus("Project reset");
  };

  const isExporting = exportState.status === "exporting";

  return (
    <header className="header">
      <div className="header-left">
        <h1>Reel Composer</h1>
      </div>
      <div className="header-center">
        {isExporting ? (
          <div className="export-status">
            <span className="status-text">Exporting... {Math.round(exportState.progress)}%</span>
            <div className="export-progress-bar">
              <div
                className="export-progress-fill"
                style={{ width: `${exportState.progress}%` }}
              />
            </div>
          </div>
        ) : (
          <span className="status-text">{status}</span>
        )}
      </div>
      <div className="header-right">
        <button onClick={handleNew} title="New project">
          New
        </button>
        <button onClick={handleOpen} title="Open project">
          Open
        </button>
        <button onClick={handleSave} title="Save project" disabled={!timeline || isExporting}>
          Save
        </button>
        {isExporting ? (
          <button onClick={handleCancelExport} title="Cancel export">
            Cancel
          </button>
        ) : (
          <button onClick={handleExport} title="Export video" disabled={!timeline}>
            Export
          </button>
        )}
        <button onClick={handleReset} title="Reset project" disabled={!timeline || isExporting}>
          Reset
        </button>
      </div>
    </header>
  );
}
