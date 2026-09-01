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
  removeTrack,
  moveTrack,
  updateTrack,
  toggleTrackVisibility,
  toggleTrackLock,
  setTrackVolume,
  // Clip operations
  createClip,
  addClip,
  removeClip,
  moveClip,
  splitClip,
  trimClip,
  updateClip,
  detectOverlaps,
} from "@reel-composer/timeline-engine";

interface TimelineState {
  timeline: Timeline | null;
  tracks: Track[];
  clips: Record<string, Clip[]>;
  selectedTrackId: string | null;
  selectedClipId: string | null;
  undoStack: TimelineState[];
  redoStack: TimelineState[];

  // Timeline actions
  createProject: (name: string) => void;
  setTimeline: (updates: Partial<Timeline>) => void;
  updateTimelineProperty: <K extends keyof Timeline>(
    key: K,
    value: Timeline[K]
  ) => void;
  extendTimeline: (newDuration: Duration) => void;

  // Track actions
  createTrack: (trackOptions: {
    type: "video" | "audio" | "overlay" | "text";
    name?: string;
    index: number;
    volume?: number;
  }) => void;
  removeTrack: (trackId: string) => void;
  moveTrack: (trackId: string, newIndex: number) => void;
  updateTrack: (trackId: string, updates: Partial<Track>) => void;
  toggleTrackVisibility: (trackId: string) => void;
  toggleTrackLock: (trackId: string) => void;
  setTrackVolume: (trackId: string, volume: number) => void;

  // Clip actions
  createClip: (clipOptions: {
    type: "video" | "image" | "audio" | "text" | "graphic";
    assetId: string;
    startTime: TimePosition;
    duration: Duration;
    offset?: TimePosition;
    transform?: Partial<{
      scaleX: number;
      scaleY: number;
      rotation: number;
      translateX: number;
      translateY: number;
      opacity: number;
    }>;
    content?: Record<string, unknown>;
    trackId: string;
  }) => void;
  removeClip: (clipId: string, trackId?: string) => void;
  moveClip: (clipId: string, newStartTime: TimePosition, trackId: string) => void;
  splitClip: (clipId: string, splitTime: TimePosition, trackId: string) => void;
  trimClip: (
    clipId: string,
    options: {
      startTrim?: TimePosition;
      endTrim?: TimePosition;
    },
    trackId: string
  ) => void;
  updateClip: (
    clipId: string,
    updates: Partial<Clip> & {
      transform?: Partial<{
        scaleX: number;
        scaleY: number;
        rotation: number;
        translateX: number;
        translateY: number;
        opacity: number;
      }>;
    },
    trackId: string
  ) => void;

  // Selection actions
  selectTrack: (trackId: string | null) => void;
  selectClip: (clipId: string | null, trackId?: string) => void;

  // Undo/redo actions
  undo: () => void;
  redo: () => void;

  // Utility actions
  saveProject: () => Timeline | null;
  loadProject: (project: Timeline) => void;
  resetProject: () => void;
}

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

function createEmptyTimeline(name: string = "Untitled Project"): Timeline {
  return createTimeline({
    name,
    duration: createDuration(0),
    frameRate: 30,
    width: 1920,
    height: 1080,
  });
}

function addTimelineToState(state: TimelineState) {
  const newTimeline = createEmptyTimeline();
  return {
    ...state,
    timeline: newTimeline,
    tracks: [],
    clips: {},
    selectedTrackId: null,
    selectedClipId: null,
  };
}

const getClipMapFromTracks = (tracks: Track[]): Record<string, Clip[]> => {
  const clipMap: Record<string, Clip[]> = {};
  tracks.forEach((track) => {
    clipMap[track.id] = track.clips;
  });
  return clipMap;
};

const getTracksFromClipMap = (clipMap: Record<string, Clip[]>, tracks: Track[]): Track[] => {
  return tracks.map((track) => ({
    ...track,
    clips: clipMap[track.id] || [],
  }));
};

const noopStorage: StateStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};

const resolveStorage = (): StateStorage => {
  const maybeGlobal = globalThis as { localStorage?: StateStorage };
  return maybeGlobal.localStorage ?? noopStorage;
};

const timelineStore = create<TimelineState>()(
  persist(
    (set, get) => ({
      timeline: null,
      tracks: [],
      clips: {},
      selectedTrackId: null,
      selectedClipId: null,
      undoStack: [],
      redoStack: [],

      // Timeline actions
      createProject: (name: string) => {
        const emptyTimeline = createEmptyTimeline(name);
        set({ timeline: emptyTimeline, tracks: [], clips: {}, selectedTrackId: null, selectedClipId: null });
      },

      setTimeline: (updates: Partial<Timeline>) => {
        const { timeline } = get();
        if (!timeline) return;
        const updatedTimeline = updateTimeline(timeline, updates as Partial<Timeline>);
        set({ timeline: updatedTimeline });
      },

      updateTimelineProperty: <K extends keyof Timeline>(
        key: K,
        value: Timeline[K]
      ) => {
        const { timeline } = get();
        if (!timeline) return;
        const updates: Partial<Timeline> = { [key]: value };
        const updatedTimeline = updateTimeline(timeline, updates);
        set({ timeline: updatedTimeline });
      },

      extendTimeline: (newDuration: Duration) => {
        const { timeline } = get();
        if (!timeline) return;
        const updatedTimeline = extendTimelineDuration(timeline, newDuration);
        set({ timeline: updatedTimeline });
      },

      // Track actions
      createTrack: (trackOptions: {
        type: "video" | "audio" | "overlay" | "text";
        name?: string;
        index: number;
        volume?: number;
      }) => {
        const { tracks } = get();
        const newTrack = createTrack(trackOptions);
        const updatedTracks = addTrack(tracks, newTrack);
        const clipMap = getClipMapFromTracks(updatedTracks);
        set({ tracks: updatedTracks, clips: clipMap });
      },

      removeTrack: (trackId: string) => {
        const { tracks, clips, selectedTrackId } = get();
        if (selectedTrackId === trackId) {
          set({ selectedTrackId: null, selectedClipId: null });
        }
        const updatedTracks = removeTrack(tracks, trackId);
        const updatedClips = { ...clips };
        delete updatedClips[trackId];
        set({ tracks: updatedTracks, clips: updatedClips });
      },

      moveTrack: (trackId: string, newIndex: number) => {
        const { tracks } = get();
        const updatedTracks = moveTrack(tracks, trackId, newIndex);
        const clipMap = getClipMapFromTracks(updatedTracks);
        set({ tracks: updatedTracks, clips: clipMap });
      },

      updateTrack: (
        trackId: string,
        updates: Partial<Track>
      ) => {
        const { tracks } = get();
        const updatedTracks = updateTrack(tracks, trackId, updates);
        const clipMap = getClipMapFromTracks(updatedTracks);
        set({ tracks: updatedTracks, clips: clipMap });
      },

      toggleTrackVisibility: (trackId: string) => {
        const { tracks } = get();
        const updatedTracks = toggleTrackVisibility(tracks, trackId);
        const clipMap = getClipMapFromTracks(updatedTracks);
        set({ tracks: updatedTracks, clips: clipMap });
      },

      toggleTrackLock: (trackId: string) => {
        const { tracks } = get();
        const updatedTracks = toggleTrackLock(tracks, trackId);
        const clipMap = getClipMapFromTracks(updatedTracks);
        set({ tracks: updatedTracks, clips: clipMap });
      },

      setTrackVolume: (trackId: string, volume: number) => {
        const { tracks } = get();
        const updatedTracks = setTrackVolume(tracks, trackId, volume);
        const clipMap = getClipMapFromTracks(updatedTracks);
        set({ tracks: updatedTracks, clips: clipMap });
      },

      // Clip actions
      createClip: (clipOptions: {
        type: "video" | "image" | "audio" | "text" | "graphic";
        assetId: string;
        startTime: TimePosition;
        duration: Duration;
        offset?: TimePosition;
        transform?: Partial<{
          scaleX: number;
          scaleY: number;
          rotation: number;
          translateX: number;
          translateY: number;
          opacity: number;
        }>;
        content?: Record<string, unknown>;
        trackId: string;
      }) => {
        const { tracks, clips, selectedTrackId } = get();
        const { trackId } = clipOptions;
        const track = tracks.find((t) => t.id === trackId);
        if (!track) return;
        const newClip = createClip(clipOptions);
        const updatedTracks = updateTrack(tracks, trackId, {
          clips: addClip(track.clips, newClip),
        });
        const clipMap = getClipMapFromTracks(updatedTracks);
        set({ tracks: updatedTracks, clips: clipMap, selectedTrackId });
      },

      removeClip: (clipId: string, trackId?: string) => {
        const { tracks, clips, selectedClipId, selectedTrackId } = get();
        if (selectedClipId === clipId && selectedTrackId === trackId) {
          set({ selectedClipId: null });
        }
        let updatedTracks: Track[];
        if (trackId) {
          updatedTracks = updateTrack(tracks, trackId, {
            clips: removeClip(tracks.find((t) => t.id === trackId)!.clips, clipId),
          });
        } else {
          updatedTracks = tracks.map((track) => ({
            ...track,
            clips: removeClip(track.clips, clipId),
          }));
        }
        const clipMap = getClipMapFromTracks(updatedTracks);
        set({ tracks: updatedTracks, clips: clipMap });
      },

      moveClip: (clipId: string, newStartTime: TimePosition, trackId: string) => {
        const { tracks } = get();
        const track = tracks.find((t) => t.id === trackId);
        if (!track) return;
        const updatedClips = moveClip(track.clips, clipId, newStartTime);
        const updatedTracks = updateTrack(tracks, trackId, { clips: updatedClips });
        const clipMap = getClipMapFromTracks(updatedTracks);
        set({ tracks: updatedTracks, clips: clipMap });
      },

      splitClip: (clipId: string, splitTime: TimePosition, trackId: string) => {
        const { tracks } = get();
        const track = tracks.find((t) => t.id === trackId);
        if (!track) return;
        const updatedClips = splitClip(track.clips, clipId, splitTime);
        const updatedTracks = updateTrack(tracks, trackId, { clips: updatedClips });
        const clipMap = getClipMapFromTracks(updatedTracks);
        set({ tracks: updatedTracks, clips: clipMap });
      },

      trimClip: (
        clipId: string,
        options: {
          startTrim?: TimePosition;
          endTrim?: TimePosition;
        },
        trackId: string
      ) => {
        const { tracks } = get();
        const track = tracks.find((t) => t.id === trackId);
        if (!track) return;
        const updatedClips = trimClip(track.clips, clipId, options);
        const updatedTracks = updateTrack(tracks, trackId, { clips: updatedClips });
        const clipMap = getClipMapFromTracks(updatedTracks);
        set({ tracks: updatedTracks, clips: clipMap });
      },

      updateClip: (
        clipId: string,
        updates: Partial<Clip> & { transform?: Partial<{
          scaleX: number;
          scaleY: number;
          rotation: number;
          translateX: number;
          translateY: number;
          opacity: number;
        }> },
        trackId: string
      ) => {
        const { tracks } = get();
        const track = tracks.find((t) => t.id === trackId);
        if (!track) return;
        const updatedClips = updateClip(track.clips, clipId, updates as any);
        const updatedTracks = updateTrack(tracks, trackId, { clips: updatedClips });
        const clipMap = getClipMapFromTracks(updatedTracks);
        set({ tracks: updatedTracks, clips: clipMap });
      },

      // Selection actions
      selectTrack: (trackId: string | null) => set({ selectedTrackId: trackId, selectedClipId: null }),
      selectClip: (clipId: string | null, trackId?: string) => set({ selectedClipId: clipId, selectedTrackId: trackId ?? null }),

      // Undo/redo actions
      undo: () => {
        const { undoStack, redoStack } = get();
        if (undoStack.length === 0) return;
        const previousState = undoStack[undoStack.length - 1];
        const updatedRedoStack = [...redoStack, get()];
        const updatedUndoStack = undoStack.slice(0, -1);
        set({ ...previousState, undoStack: updatedUndoStack, redoStack: updatedRedoStack });
      },

      redo: () => {
        const { redoStack, undoStack } = get();
        if (redoStack.length === 0) return;
        const nextState = redoStack[redoStack.length - 1];
        const updatedUndoStack = [...undoStack, get()];
        const updatedRedoStack = redoStack.slice(0, -1);
        set({ ...nextState, undoStack: updatedUndoStack, redoStack: updatedRedoStack });
      },

      // Utility actions
      saveProject: () => {
        const { timeline } = get();
        return timeline;
      },

      loadProject: (project: Timeline) => {
        const { timeline, tracks, clips, selectedTrackId, selectedClipId } = get();
        const clipMap = getClipMapFromTracks(project.tracks);
        const updatedUndoStack = [...get().undoStack, get()];
        set({
          timeline: project,
          tracks: project.tracks,
          clips: clipMap,
          selectedTrackId: null,
          selectedClipId: null,
          undoStack: updatedUndoStack,
        });
      },

      resetProject: () => {
        const { timeline } = get();
        if (!timeline) return;
        set({ timeline, tracks: [], clips: {}, selectedTrackId: null, selectedClipId: null, undoStack: [], redoStack: [] });
      },
    }),
    {
      name: "reel-composer-state",
      storage: createJSONStorage(resolveStorage),
    }
  )
);

export default timelineStore;

export const useTimelineStore = () => {
  return timelineStore((state) => ({
    timeline: state.timeline,
    tracks: state.tracks,
    clips: state.clips,
    selectedTrackId: state.selectedTrackId,
    selectedClipId: state.selectedClipId,
    undoStack: state.undoStack,
    redoStack: state.redoStack,
  }));
};

export const useActions = () => {
  return timelineStore((state) => ({
    // Timeline actions
    createProject: state.createProject,
    setTimeline: state.setTimeline,
    updateTimelineProperty: state.updateTimelineProperty,
    extendTimeline: state.extendTimeline,

    // Track actions
    createTrack: state.createTrack,
    removeTrack: state.removeTrack,
    moveTrack: state.moveTrack,
    updateTrack: state.updateTrack,
    toggleTrackVisibility: state.toggleTrackVisibility,
    toggleTrackLock: state.toggleTrackLock,
    setTrackVolume: state.setTrackVolume,

    // Clip actions
    createClip: state.createClip,
    removeClip: state.removeClip,
    moveClip: state.moveClip,
    splitClip: state.splitClip,
    trimClip: state.trimClip,
    updateClip: state.updateClip,

    // Selection actions
    selectTrack: state.selectTrack,
    selectClip: state.selectClip,

    // Undo/redo actions
    undo: state.undo,
    redo: state.redo,

    // Utility actions
    saveProject: state.saveProject,
    loadProject: state.loadProject,
    resetProject: state.resetProject,
  }));
};

export const useProject = () => {
  return timelineStore((state) => state.timeline);
};

export const useTracks = () => {
  return timelineStore((state) => state.tracks);
};

export const useClips = () => {
  return timelineStore((state) => state.clips);
};

export const useSelectedTrack = () => {
  return timelineStore((state) => {
    if (!state.selectedTrackId) return null;
    return state.tracks.find((track) => track.id === state.selectedTrackId) || null;
  });
};

export const useSelectedClip = () => {
  return timelineStore((state) => {
    if (!state.selectedClipId || !state.selectedTrackId) return null;
    const track = state.tracks.find((track) => track.id === state.selectedTrackId);
    if (!track) return null;
    return track.clips.find((clip) => clip.id === state.selectedClipId) || null;
  });
};

export const useCanUndo = () => {
  return timelineStore((state) => state.undoStack.length > 0);
};

export const useCanRedo = () => {
  return timelineStore((state) => state.redoStack.length > 0);
};

export const useTimelineDuration = () => {
  return timelineStore((state) => (state.timeline ? state.timeline.duration : 0));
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
