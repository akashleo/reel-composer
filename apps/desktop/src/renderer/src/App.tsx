import { useMemo, useState } from "react";
import { createDuration, createTimePosition } from "@reel-composer/shared-types";
import { useActions, useTimelineStore } from "@reel-composer/state";

export function App(): JSX.Element {
  const { timeline, tracks, selectedTrackId } = useTimelineStore();
  const {
    createProject,
    createTrack,
    createClip,
    loadProject,
    resetProject,
    selectTrack,
  } = useActions();

  const [status, setStatus] = useState<string>("Ready");

  const selectedTrack = useMemo(
    () => tracks.find((track) => track.id === selectedTrackId) ?? null,
    [tracks, selectedTrackId]
  );

  const ensureProject = (): void => {
    if (!timeline) {
      createProject("New Reel Composer Project");
      setStatus("Created a new project");
    }
  };

  const handleNew = async (): Promise<void> => {
    createProject("New Reel Composer Project");
    await window.desktopAPI.newProject();
    setStatus("New project initialized");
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

    const result = await window.desktopAPI.exportProject({ timeline });

    if (result.canceled) {
      setStatus("Export canceled");
      return;
    }

    if (result.error) {
      setStatus(`Export failed: ${result.error}`);
      return;
    }

    setStatus(`Exported snapshot to ${result.outputPath ?? "file"}`);
  };

  const handleAddTrack = (): void => {
    ensureProject();
    const index = tracks.length;
    createTrack({ type: index % 2 === 0 ? "video" : "audio", index });
    setStatus("Track added");
  };

  const handleAddClip = (): void => {
    if (!selectedTrack) {
      setStatus("Select a track first");
      return;
    }

    createClip({
      type: selectedTrack.type === "audio" ? "audio" : "video",
      assetId: `asset-${Date.now()}`,
      startTime: createTimePosition(0),
      duration: createDuration(5000),
      trackId: selectedTrack.id,
    });
    setStatus("Clip added to selected track");
  };

  return (
    <div className="app-shell">
      <header className="toolbar">
        <h1>Reel Composer</h1>
        <div className="toolbar-actions">
          <button onClick={handleNew}>New</button>
          <button onClick={handleOpen}>Open</button>
          <button onClick={handleSave}>Save</button>
          <button onClick={handleExport}>Export</button>
          <button onClick={resetProject}>Reset</button>
        </div>
      </header>

      <main className="workspace">
        <section className="panel project-panel">
          <h2>Project</h2>
          {timeline ? (
            <dl>
              <dt>Name</dt>
              <dd>{timeline.name}</dd>
              <dt>Resolution</dt>
              <dd>
                {timeline.width} x {timeline.height}
              </dd>
              <dt>Frame Rate</dt>
              <dd>{timeline.frameRate} fps</dd>
            </dl>
          ) : (
            <p>No project loaded.</p>
          )}
        </section>

        <section className="panel tracks-panel">
          <div className="panel-header">
            <h2>Tracks</h2>
            <button onClick={handleAddTrack}>Add Track</button>
          </div>

          <ul>
            {tracks.map((track) => {
              const isSelected = selectedTrackId === track.id;
              return (
                <li key={track.id}>
                  <button
                    className={isSelected ? "track-item selected" : "track-item"}
                    onClick={() => selectTrack(track.id)}
                  >
                    <span>{track.name}</span>
                    <span>{track.type}</span>
                    <span>{track.clips.length} clips</span>
                  </button>
                </li>
              );
            })}
          </ul>

          {tracks.length === 0 && <p>Start by adding a track.</p>}
        </section>

        <section className="panel timeline-panel">
          <div className="panel-header">
            <h2>Timeline</h2>
            <button onClick={handleAddClip}>Add Clip</button>
          </div>

          {selectedTrack ? (
            <div className="selected-track">
              <p>
                Selected track: <strong>{selectedTrack.name}</strong>
              </p>
              <ul>
                {selectedTrack.clips.map((clip) => (
                  <li key={clip.id}>
                    {clip.type} clip ({clip.duration} ms)
                  </li>
                ))}
              </ul>
              {selectedTrack.clips.length === 0 && <p>No clips in this track yet.</p>}
            </div>
          ) : (
            <p>Select a track to inspect and add clips.</p>
          )}
        </section>
      </main>

      <footer className="status-bar">{status}</footer>
    </div>
  );
}
