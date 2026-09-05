import { create } from "zustand";
import {
  createJSONStorage,
  persist,
  type StateStorage,
} from "zustand/middleware";
import {
  Timeline,
  Track,
  Clip,
  Asset,
  TimePosition,
  Duration,
  createTimePosition,
  createDuration,
} from "@reel-composer/shared-types";
import {
  // Timeline operations
  createTimeline,
  updateTimeline,
  extendTimelineDuration,
  // Track operations
  createTrack,
  addTrack,
  updateTrack,
  // Clip operations
  createClip,
  addClip,
  removeClip,
  reorderClipsSequentially,
  getTotalDuration,
} from "@reel-composer/timeline-engine";

export type ExportStatus = "idle" | "exporting" | "completed" | "failed" | "cancelled";

interface EditorState {
  timeline: Timeline | null;
  currentTime: TimePosition;
  isPlaying: boolean;
  selectedTrackId: string | null;
  selectedClipId: string | null;
  undoStack: EditorStateSnapshot[];
  redoStack: EditorStateSnapshot[];
  exportStatus: ExportStatus;
  exportProgress: number;
  exportOutputPath: string | null;
  exportError: string | null;
}

interface EditorStateSnapshot {
  timeline: Timeline | null;
  currentTime: TimePosition;
  isPlaying: boolean;
  selectedTrackId: string | null;
  selectedClipId: string | null;
}

interface TimelineState extends EditorState {
  // Project / timeline actions
  createProject: (name: string) => void;
  loadProject: (timeline: Timeline) => void;
  saveProject: () => Timeline | null;
  resetProject: () => void;

  // Asset actions
  addAsset: (asset: Asset) => void;
  removeAsset: (assetId: string) => void;

  // Clip actions
  addClip: (assetId: string) => void;
  removeClip: (clipId: string) => void;
  reorderClip: (clipId: string, newIndex: number) => void;

  // Selection actions
  selectTrack: (trackId: string | null) => void;
  selectClip: (clipId: string | null, trackId?: string) => void;

  // Playback actions
  setCurrentTime: (time: TimePosition) => void;
  play: () => void;
  pause: () => void;

  // Undo/redo actions
  undo: () => void;
  redo: () => void;

  // Export state actions
  startExport: () => void;
  updateExportProgress: (progress: number) => void;
  completeExport: (outputPath: string) => void;
  failExport: (error: string) => void;
  cancelExport: () => void;
  resetExport: () => void;
}

const DEFAULT_CLIP_DURATION_MS = 5000;

function createEmptyTimeline(name: string): Timeline {
  const timeline = createTimeline({
    name,
    duration: createDuration(0),
    frameRate: 30,
    width: 1920,
    height: 1080,
  });
  const videoTrack = createTrack({ type: "video", name: "Video", index: 0 });
  return updateTimeline(timeline, { tracks: addTrack(timeline.tracks, videoTrack) });
}

function findClipTrack(timeline: Timeline, clipId: string): Track | null {
  return timeline.tracks.find((track) => track.clips.some((clip) => clip.id === clipId)) ?? null;
}

function updateTrackClips(timeline: Timeline, trackId: string, clips: Clip[]): Timeline {
  const track = timeline.tracks.find((t) => t.id === trackId);
  if (!track) return timeline;
  const updatedTracks = timeline.tracks.map((t) =>
    t.id === trackId ? { ...t, clips } : t
  );
  return updateTimeline(timeline, { tracks: updatedTracks });
}

function updateTimelineDuration(timeline: Timeline): Timeline {
  const totalDuration = timeline.tracks.reduce((maxDuration, track) => {
    const trackDuration = getTotalDuration(track.clips);
    return trackDuration > maxDuration ? trackDuration : maxDuration;
  }, createDuration(0));
  return extendTimelineDuration(timeline, totalDuration);
}

function takeSnapshot(state: TimelineState): EditorStateSnapshot {
  return {
    timeline: state.timeline,
    currentTime: state.currentTime,
    isPlaying: state.isPlaying,
    selectedTrackId: state.selectedTrackId,
    selectedClipId: state.selectedClipId,
  };
}

const INITIAL_EXPORT_STATE = {
  exportStatus: "idle" as ExportStatus,
  exportProgress: 0,
  exportOutputPath: null as string | null,
  exportError: null as string | null,
};

function restoreSnapshot(snapshot: EditorStateSnapshot): Partial<TimelineState> {
  return {
    timeline: snapshot.timeline,
    currentTime: snapshot.currentTime,
    isPlaying: snapshot.isPlaying,
    selectedTrackId: snapshot.selectedTrackId,
    selectedClipId: snapshot.selectedClipId,
  };
}

const noopStorage: StateStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};

const resolveStorage = (): StateStorage => {
  const maybeGlobal = globalThis as { localStorage?: StateStorage };
  return maybeGlobal.localStorage ?? noopStorage;
};

function boundTime(time: TimePosition, duration: Duration): TimePosition {
  if (time < 0) return createTimePosition(0);
  if (time > duration) return createTimePosition(duration);
  return time;
}

const timelineStore = create<TimelineState>()(
  persist(
    (set, get) => ({
      timeline: null,
      currentTime: createTimePosition(0),
      isPlaying: false,
      selectedTrackId: null,
      selectedClipId: null,
      undoStack: [],
      redoStack: [],
      ...INITIAL_EXPORT_STATE,

      createProject: (name: string) => {
        const timeline = createEmptyTimeline(name);
        set({
          timeline,
          currentTime: createTimePosition(0),
          isPlaying: false,
          selectedTrackId: timeline.tracks[0]?.id ?? null,
          selectedClipId: null,
          undoStack: [],
          redoStack: [],
        });
      },

      loadProject: (timeline: Timeline) => {
        set((state) => ({
          timeline,
          currentTime: createTimePosition(0),
          isPlaying: false,
          selectedTrackId: timeline.tracks[0]?.id ?? null,
          selectedClipId: null,
          undoStack: [...state.undoStack, takeSnapshot(state)],
          redoStack: [],
          ...INITIAL_EXPORT_STATE,
        }));
      },

      saveProject: () => {
        return get().timeline;
      },

      resetProject: () => {
        set({
          timeline: null,
          currentTime: createTimePosition(0),
          isPlaying: false,
          selectedTrackId: null,
          selectedClipId: null,
          undoStack: [],
          redoStack: [],
          ...INITIAL_EXPORT_STATE,
        });
      },

      addAsset: (asset: Asset) => {
        const { timeline } = get();
        if (!timeline) return;
        const updatedAssets = [...timeline.assets, asset];
        set({ timeline: updateTimeline(timeline, { assets: updatedAssets }) });
      },

      removeAsset: (assetId: string) => {
        const { timeline } = get();
        if (!timeline) return;
        const updatedAssets = timeline.assets.filter((asset) => asset.id !== assetId);
        set({ timeline: updateTimeline(timeline, { assets: updatedAssets }) });
      },

      addClip: (assetId: string) => {
        const { timeline } = get();
        if (!timeline) return;

        const asset = timeline.assets.find((a) => a.id === assetId);
        if (!asset) return;

        const videoTrack = timeline.tracks.find((track) => track.type === "video");
        if (!videoTrack) return;

        const startTime = createTimePosition(getTotalDuration(videoTrack.clips));
        const duration = asset.duration ?? createDuration(DEFAULT_CLIP_DURATION_MS);
        const clipType = asset.type === "audio" ? "audio" : asset.type === "image" ? "image" : "video";
        const newClip = createClip({
          type: clipType,
          assetId: asset.id,
          startTime,
          duration,
        });

        const updatedClips = addClip(videoTrack.clips, newClip);
        const timelineWithClip = updateTrackClips(timeline, videoTrack.id, updatedClips);
        const timelineWithDuration = updateTimelineDuration(timelineWithClip);

        set({
          timeline: timelineWithDuration,
          selectedTrackId: videoTrack.id,
          selectedClipId: newClip.id,
        });
      },

      removeClip: (clipId: string) => {
        const { timeline, selectedClipId } = get();
        if (!timeline) return;

        const track = findClipTrack(timeline, clipId);
        if (!track) return;

        const updatedClips = removeClip(track.clips, clipId);
        const resequencedClips = updatedClips.length > 0
          ? reorderClipsSequentially(updatedClips, updatedClips[0].id, 0)
          : updatedClips;
        const timelineWithoutClip = updateTrackClips(timeline, track.id, resequencedClips);
        const timelineWithDuration = updateTimelineDuration(timelineWithoutClip);

        set({
          timeline: timelineWithDuration,
          selectedClipId: selectedClipId === clipId ? null : selectedClipId,
        });
      },

      reorderClip: (clipId: string, newIndex: number) => {
        const { timeline } = get();
        if (!timeline) return;

        const track = findClipTrack(timeline, clipId);
        if (!track) return;

        const updatedClips = reorderClipsSequentially(track.clips, clipId, newIndex);
        const timelineWithReorder = updateTrackClips(timeline, track.id, updatedClips);
        const timelineWithDuration = updateTimelineDuration(timelineWithReorder);

        set({ timeline: timelineWithDuration });
      },

      selectTrack: (trackId: string | null) => {
        set({ selectedTrackId: trackId, selectedClipId: null });
      },

      selectClip: (clipId: string | null, trackId?: string) => {
        set({ selectedClipId: clipId, selectedTrackId: trackId ?? null });
      },

      setCurrentTime: (time: TimePosition) => {
        const { timeline } = get();
        const bounded = timeline
          ? boundTime(time, timeline.duration)
          : createTimePosition(Math.max(0, time));
        set({ currentTime: bounded });
      },

      play: () => {
        set({ isPlaying: true });
      },

      pause: () => {
        set({ isPlaying: false });
      },

      undo: () => {
        set((state) => {
          if (state.undoStack.length === 0) return state;
          const previous = state.undoStack[state.undoStack.length - 1];
          return {
            ...restoreSnapshot(previous),
            undoStack: state.undoStack.slice(0, -1),
            redoStack: [...state.redoStack, takeSnapshot(state)],
          };
        });
      },

      redo: () => {
        set((state) => {
          if (state.redoStack.length === 0) return state;
          const next = state.redoStack[state.redoStack.length - 1];
          return {
            ...restoreSnapshot(next),
            undoStack: [...state.undoStack, takeSnapshot(state)],
            redoStack: state.redoStack.slice(0, -1),
          };
        });
      },

      startExport: () => {
        set({
          exportStatus: "exporting",
          exportProgress: 0,
          exportOutputPath: null,
          exportError: null,
        });
      },

      updateExportProgress: (progress: number) => {
        set({ exportProgress: progress });
      },

      completeExport: (outputPath: string) => {
        set({
          exportStatus: "completed",
          exportProgress: 100,
          exportOutputPath: outputPath,
          exportError: null,
        });
      },

      failExport: (error: string) => {
        set({
          exportStatus: "failed",
          exportProgress: 0,
          exportError: error,
        });
      },

      cancelExport: () => {
        set({
          exportStatus: "cancelled",
          exportProgress: 0,
          exportError: null,
        });
      },

      resetExport: () => {
        set(INITIAL_EXPORT_STATE);
      },
    }),
    {
      name: "reel-composer-state",
      storage: createJSONStorage(resolveStorage),
      partialize: (state) => ({
        timeline: state.timeline,
        currentTime: state.currentTime,
        isPlaying: state.isPlaying,
        selectedTrackId: state.selectedTrackId,
        selectedClipId: state.selectedClipId,
        exportStatus: state.exportStatus,
        exportProgress: state.exportProgress,
        exportOutputPath: state.exportOutputPath,
        exportError: state.exportError,
      }),
    }
  )
);

export default timelineStore;

export const useTimelineStore = () => {
  return timelineStore((state) => ({
    timeline: state.timeline,
    currentTime: state.currentTime,
    isPlaying: state.isPlaying,
    selectedTrackId: state.selectedTrackId,
    selectedClipId: state.selectedClipId,
    undoStack: state.undoStack,
    redoStack: state.redoStack,
    exportStatus: state.exportStatus,
    exportProgress: state.exportProgress,
    exportOutputPath: state.exportOutputPath,
    exportError: state.exportError,
  }));
};

export const useActions = () => {
  return timelineStore((state) => ({
    createProject: state.createProject,
    loadProject: state.loadProject,
    saveProject: state.saveProject,
    resetProject: state.resetProject,
    addAsset: state.addAsset,
    removeAsset: state.removeAsset,
    addClip: state.addClip,
    removeClip: state.removeClip,
    reorderClip: state.reorderClip,
    selectTrack: state.selectTrack,
    selectClip: state.selectClip,
    setCurrentTime: state.setCurrentTime,
    play: state.play,
    pause: state.pause,
    undo: state.undo,
    redo: state.redo,
    startExport: state.startExport,
    updateExportProgress: state.updateExportProgress,
    completeExport: state.completeExport,
    failExport: state.failExport,
    cancelExport: state.cancelExport,
    resetExport: state.resetExport,
  }));
};

export const useProject = () => {
  return timelineStore((state) => state.timeline);
};

export const useAssets = () => {
  return timelineStore((state) => state.timeline?.assets ?? []);
};

export const useTracks = () => {
  return timelineStore((state) => state.timeline?.tracks ?? []);
};

export const useClips = (trackId?: string) => {
  return timelineStore((state) => {
    if (!state.timeline) return [];
    if (trackId) {
      return state.timeline.tracks.find((track) => track.id === trackId)?.clips ?? [];
    }
    return state.timeline.tracks.flatMap((track) => track.clips);
  });
};

export const useSelectedTrack = () => {
  return timelineStore((state) => {
    if (!state.timeline || !state.selectedTrackId) return null;
    return state.timeline.tracks.find((track) => track.id === state.selectedTrackId) ?? null;
  });
};

export const useSelectedTrackId = () => {
  return timelineStore((state) => state.selectedTrackId);
};

export const useSelectedClip = () => {
  return timelineStore((state) => {
    if (!state.timeline || !state.selectedClipId || !state.selectedTrackId) return null;
    const track = state.timeline.tracks.find((t) => t.id === state.selectedTrackId);
    if (!track) return null;
    return track.clips.find((clip) => clip.id === state.selectedClipId) ?? null;
  });
};

export const useCanUndo = () => {
  return timelineStore((state) => state.undoStack.length > 0);
};

export const useCanRedo = () => {
  return timelineStore((state) => state.redoStack.length > 0);
};

export const useTimelineDuration = () => {
  return timelineStore((state) => state.timeline?.duration ?? createDuration(0));
};

export const useIsPlaying = () => {
  return timelineStore((state) => state.isPlaying);
};

export const useCurrentTime = () => {
  return timelineStore((state) => state.currentTime);
};

export const useExportState = () => {
  return timelineStore((state) => ({
    status: state.exportStatus,
    progress: state.exportProgress,
    outputPath: state.exportOutputPath,
    error: state.exportError,
  }));
};

export function getSerializedProject(timeline: Timeline | null): string {
  if (!timeline) return "";
  return JSON.stringify(timeline);
}

export function parseSerializedProject(serialized: string): Timeline | null {
  try {
    return JSON.parse(serialized) as Timeline;
  } catch (e) {
    console.error("Failed to parse serialized project:", e);
    return null;
  }
}
