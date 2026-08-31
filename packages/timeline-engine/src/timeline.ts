import {
  Timeline,
  Duration,
  Track,
  Clip,
  TimePosition,
  createDuration,
  createTimePosition,
} from "@reel-composer/shared-types";
import {
  addClipToTrack,
  removeClipFromTrack,
  moveClipInTrack,
} from "./track";

/**
 * Creates a new timeline with the specified properties
 * @pure
 */
export function createTimeline(options: {
  name: string;
  duration: Duration;
  frameRate?: number;
  width?: number;
  height?: number;
}): Timeline {
  return {
    id: generateId(),
    name: options.name,
    duration: options.duration,
    frameRate: options.frameRate ?? 30,
    width: options.width ?? 1920,
    height: options.height ?? 1080,
    tracks: [],
    assets: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

/**
 * Adds a clip to a specific track in the timeline
 * @pure
 */
export function addClipToTimeline(
  timeline: Timeline,
  trackId: string,
  clip: Clip
): Timeline {
  const track = timeline.tracks.find((t) => t.id === trackId);
  if (!track) {
    throw new Error(`Track ${trackId} not found`);
  }

  return {
    ...timeline,
    tracks: timeline.tracks.map((t) =>
      t.id === trackId ? addClipToTrack(t, clip) : t
    ),
    updatedAt: Date.now(),
  };
}

/**
 * Removes a clip from a specific track in the timeline
 * @pure
 */
export function removeClipFromTimeline(
  timeline: Timeline,
  trackId: string,
  clipId: string
): Timeline {
  const track = timeline.tracks.find((t) => t.id === trackId);
  if (!track) {
    throw new Error(`Track ${trackId} not found`);
  }

  return {
    ...timeline,
    tracks: timeline.tracks.map((t) =>
      t.id === trackId ? removeClipFromTrack(t, clipId) : t
    ),
    updatedAt: Date.now(),
  };
}

/**
 * Moves a clip within a specific track in the timeline
 * @pure
 */
export function moveClipInTimeline(
  timeline: Timeline,
  trackId: string,
  clipId: string,
  newStartTime: TimePosition
): Timeline {
  const track = timeline.tracks.find((t) => t.id === trackId);
  if (!track) {
    throw new Error(`Track ${trackId} not found`);
  }

  return {
    ...timeline,
    tracks: timeline.tracks.map((t) =>
      t.id === trackId ? moveClipInTrack(t, clipId, newStartTime) : t
    ),
    updatedAt: Date.now(),
  };
}

/**
 * Updates timeline metadata
 * @pure
 */
export function updateTimeline(
  timeline: Timeline,
  updates: Partial<Omit<Timeline, "id" | "createdAt">>
): Timeline {
  return {
    ...timeline,
    ...updates,
    id: timeline.id,
    createdAt: timeline.createdAt,
    updatedAt: Date.now(),
  };
}

/**
 * Extends timeline duration
 * @pure
 */
export function extendTimelineDuration(
  timeline: Timeline,
  newDuration: Duration
): Timeline {
  return {
    ...timeline,
    duration: newDuration,
    updatedAt: Date.now(),
  };
}

/**
 * Generate a unique ID
 */
function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}
