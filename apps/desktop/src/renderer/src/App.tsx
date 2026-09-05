import React from "react";
import { useActions, useTimelineStore } from "@reel-composer/state";
import { Header } from "./components/Header";
import { MediaPanel } from "./components/MediaPanel";
import { PreviewPanel } from "./components/PreviewPanel";
import { TimelinePanel } from "./components/TimelinePanel";
import { PlaybackControls } from "./components/PlaybackControls";

export function App(): JSX.Element {
  const { timeline } = useTimelineStore();
  const { createProject } = useActions();

  React.useEffect(() => {
    if (!timeline) {
      createProject("New Reel Composer Project");
    }
  }, []);

  return (
    <div className="app-shell">
      <Header />
      <div className="workspace">
        <div className="panels-row">
          <MediaPanel />
          <PreviewPanel />
        </div>
        <TimelinePanel />
      </div>
      <PlaybackControls />
    </div>
  );
}
