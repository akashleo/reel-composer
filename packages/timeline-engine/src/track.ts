import {
  Track,
  TrackType,
  Clip,
  TimePosition,
} from "@reel-composer/shared-types";
import { addClip, removeClip, moveClip } from "./clip";

/**
 * Creates a new track
 * @pure
 */
export function createTrack(options: {
  type: TrackType;
  name?: string;
  index: number;
  volume?: number;
}): Track {
  return {
    id: generateId(),
    type: options.type,
    name: options.name ?? `${options.type} Track`,
    index: options.index,
    hidden: false,
    locked: false,
    clips: [],
    volume: options.volume ?? 1,
  };
}

/**
 * Adds a clip to a track
 * @pure Returns new track with clip added
 */
export function addClipToTrack(track: Track, clip: Clip): Track {
  if (track.locked) {
    throw new Error(`Track ${track.id} is locked`);
  }

  return {
    ...track,
    clips: addClip(track.clips, clip),
  };
}

/**
 * Removes a clip from a track
 * @pure Returns new track with clip removed
 */
export function removeClipFromTrack(track: Track, clipId: string): Track {
  if (track.locked) {
    throw new Error(`Track ${track.id} is locked`);
  }

  return {
    ...track,
    clips: removeClip(track.clips, clipId),
  };
}

/**
 * Moves a clip within a track
 * @pure Returns new track with clip moved
 */
export function moveClipInTrack(
  track: Track,
  clipId: string,
  newStartTime: TimePosition
): Track {
  if (track.locked) {
    throw new Error(`Track ${track.id} is locked`);
  }

  return {
    ...track,
    clips: moveClip(track.clips, clipId, newStartTime),
  };
}

/**
 * Adds a track to timeline
 * @pure Returns new timeline with track added
 */
export function addTrack(
  tracks: Track[],
  track: Track
): Track[] {
  return [...tracks, track];
}

/**
 * Removes a track by id
 * @pure Returns new tracks array without the track
 */
export function removeTrack(
  tracks: Track[],
  trackId: string
): Track[] {
  return tracks.filter((t) => t.id !== trackId);
}

/**
 * Moves a track to a new index
 * @pure Returns new tracks array with reordered tracks
 */
export function moveTrack(
  tracks: Track[],
  trackId: string,
  newIndex: number
): Track[] {
  const track = tracks.find((t) => t.id === trackId);
  if (!track) {
    throw new Error(`Track ${trackId} not found`);
  }

  if (newIndex < 0 || newIndex >= tracks.length) {
    throw new Error(
      `Invalid track index ${newIndex}. Must be between 0 and ${tracks.length - 1}`
    );
  }

  const filtered = tracks.filter((t) => t.id !== trackId);
  const reordered = [...filtered.slice(0, newIndex), track, ...filtered.slice(newIndex)];

  return reordered.map((t, idx) => ({ ...t, index: idx }));
}

/**
 * Updates track properties
 * @pure Returns new tracks array with updated track
 */
export function updateTrack(
  tracks: Track[],
  trackId: string,
  updates: Partial<Omit<Track, "id">>
): Track[] {
  return tracks.map((t) =>
    t.id === trackId ? { ...t, ...updates } : t
  );
}

/**
 * Toggles track visibility
 * @pure
 */
export function toggleTrackVisibility(
  tracks: Track[],
  trackId: string
): Track[] {
  return tracks.map((t) =>
    t.id === trackId ? { ...t, hidden: !t.hidden } : t
  );
}

/**
 * Toggles track lock state
 * @pure
 */
export function toggleTrackLock(
  tracks: Track[],
  trackId: string
): Track[] {
  return tracks.map((t) =>
    t.id === trackId ? { ...t, locked: !t.locked } : t
  );
}

/**
 * Sets track volume
 * @pure
 */
export function setTrackVolume(
  tracks: Track[],
  trackId: string,
  volume: number
): Track[] {
  if (volume < 0 || volume > 1) {
    throw new Error("Volume must be between 0 and 1");
  }

  return tracks.map((t) =>
    t.id === trackId ? { ...t, volume } : t
  );
}

/**
 * Generate a unique ID
 */
function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}
