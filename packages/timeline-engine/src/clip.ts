import {
  Clip,
  ClipType,
  Transform,
  TimePosition,
  Duration,
  createTimePosition,
  createDuration,
} from "@reel-composer/shared-types";

/**
 * Default transform for new clips
 */
const DEFAULT_TRANSFORM: Transform = {
  scaleX: 1,
  scaleY: 1,
  rotation: 0,
  translateX: 0,
  translateY: 0,
  opacity: 1,
};

/**
 * Creates a new clip
 * @pure
 */
export function createClip(options: {
  type: ClipType;
  assetId: string;
  startTime: TimePosition;
  duration: Duration;
  offset?: TimePosition;
  transform?: Partial<Transform>;
  content?: Record<string, unknown>;
}): Clip {
  return {
    id: generateId(),
    type: options.type,
    assetId: options.assetId,
    startTime: options.startTime,
    duration: options.duration,
    offset: options.offset ?? createTimePosition(0),
    transform: {
      ...DEFAULT_TRANSFORM,
      ...options.transform,
    },
    content: options.content,
  };
}

/**
 * Adds a clip to a clips array
 * @pure Returns new clips array with clip added
 */
export function addClip(clips: Clip[], clip: Clip): Clip[] {
  const allClips = [...clips, clip];
  return sortClipsByStartTime(allClips);
}

/**
 * Removes a clip by id
 * @pure Returns new clips array without the clip
 */
export function removeClip(clips: Clip[], clipId: string): Clip[] {
  return clips.filter((c) => c.id !== clipId);
}

/**
 * Moves a clip to a new start time
 * @pure Returns new clips array with reordered clips
 */
export function moveClip(
  clips: Clip[],
  clipId: string,
  newStartTime: TimePosition
): Clip[] {
  const clip = clips.find((c) => c.id === clipId);
  if (!clip) {
    throw new Error(`Clip ${clipId} not found`);
  }

  if (newStartTime < 0) {
    throw new Error("Clip start time cannot be negative");
  }

  const updated = clips.map((c) =>
    c.id === clipId ? { ...c, startTime: newStartTime } : c
  );

  return sortClipsByStartTime(updated);
}

/**
 * Splits a clip at a specific time
 * @pure Returns new clips array with the clip split into two clips
 */
export function splitClip(
  clips: Clip[],
  clipId: string,
  splitTime: TimePosition
): Clip[] {
  const clip = clips.find((c) => c.id === clipId);
  if (!clip) {
    throw new Error(`Clip ${clipId} not found`);
  }

  const clipEnd = (clip.startTime + clip.duration) as TimePosition;

  if (splitTime <= clip.startTime || splitTime >= clipEnd) {
    throw new Error(
      `Split time ${splitTime} is outside clip bounds [${clip.startTime}, ${clipEnd})`
    );
  }

  const timeSinceStart = (splitTime - clip.startTime) as number;

  // First part: original clip trimmed to split point
  const firstPart: Clip = {
    ...clip,
    duration: createDuration(timeSinceStart),
  };

  // Second part: new clip starting from split point
  const secondPart: Clip = {
    ...clip,
    id: generateId(),
    startTime: splitTime,
    duration: createDuration(clipEnd - splitTime),
    offset: createTimePosition(clip.offset + timeSinceStart),
  };

  const updated = clips.map((c) => (c.id === clipId ? firstPart : c));
  updated.push(secondPart);

  return sortClipsByStartTime(updated);
}

/**
 * Trims a clip by adjusting start time and/or duration
 * @pure Returns new clips array with trimmed clip
 */
export function trimClip(
  clips: Clip[],
  clipId: string,
  options: {
    startTrim?: TimePosition; // Remove from the start (offset increases)
    endTrim?: TimePosition; // Remove from the end (duration decreases)
  }
): Clip[] {
  const clip = clips.find((c) => c.id === clipId);
  if (!clip) {
    throw new Error(`Clip ${clipId} not found`);
  }

  let newOffset = clip.offset;
  let newDuration = clip.duration;
  let newStartTime = clip.startTime;

  // Trim from start
  if (options.startTrim !== undefined) {
    if (options.startTrim < 0) {
      throw new Error("Start trim cannot be negative");
    }
    if (options.startTrim >= clip.duration) {
      throw new Error("Start trim cannot be >= clip duration");
    }

    newOffset = createTimePosition(clip.offset + options.startTrim);
    newStartTime = createTimePosition(clip.startTime + options.startTrim);
    newDuration = createDuration(clip.duration - options.startTrim);
  }

  // Trim from end
  if (options.endTrim !== undefined) {
    if (options.endTrim < 0) {
      throw new Error("End trim cannot be negative");
    }
    if (options.endTrim >= newDuration) {
      throw new Error("End trim cannot be >= remaining clip duration");
    }

    newDuration = createDuration(newDuration - options.endTrim);
  }

  if (newDuration <= 0) {
    throw new Error("Clip duration must be positive after trimming");
  }

  const updated: Clip = {
    ...clip,
    offset: newOffset,
    duration: newDuration,
    startTime: newStartTime,
  };

  return clips.map((c) => (c.id === clipId ? updated : c));
}

/**
 * Updates clip properties
 * @pure Returns new clips array with updated clip
 */
export function updateClip(
  clips: Clip[],
  clipId: string,
  updates: Partial<Omit<Clip, "id" | "transform">> & { transform?: Partial<Transform> }
): Clip[] {
  return clips.map((c) =>
    c.id === clipId
      ? {
          ...c,
          ...updates,
          transform: updates.transform
            ? { ...c.transform, ...updates.transform }
            : c.transform,
        }
      : c
  );
}

/**
 * Detects clip overlaps in a track
 */
export function detectOverlaps(clips: Clip[]): Array<[string, string]> {
  const overlaps: Array<[string, string]> = [];

  for (let i = 0; i < clips.length; i++) {
    for (let j = i + 1; j < clips.length; j++) {
      if (clipsOverlap(clips[i], clips[j])) {
        overlaps.push([clips[i].id, clips[j].id]);
      }
    }
  }

  return overlaps;
}

/**
 * Check if two clips overlap in time
 */
function clipsOverlap(clip1: Clip, clip2: Clip): boolean {
  const clip1End = clip1.startTime + clip1.duration;
  const clip2End = clip2.startTime + clip2.duration;

  return !(clip1End <= clip2.startTime || clip2End <= clip1.startTime);
}

/**
 * Sort clips by start time
 */
function sortClipsByStartTime(clips: Clip[]): Clip[] {
  return [...clips].sort((a, b) => a.startTime - b.startTime);
}

/**
 * Reorders clips sequentially by index, maintaining back-to-back arrangement
 * @pure Returns new clips array reordered with recalculated startTimes
 */
export function reorderClipsSequentially(
  clips: Clip[],
  clipId: string,
  newIndex: number
): Clip[] {
  const clipToMove = clips.find((c) => c.id === clipId);
  if (!clipToMove) {
    throw new Error(`Clip ${clipId} not found`);
  }

  if (newIndex < 0 || newIndex >= clips.length) {
    throw new Error(
      `Invalid clip index ${newIndex}. Must be between 0 and ${clips.length - 1}`
    );
  }

  // Remove clip from its current position
  const filtered = clips.filter((c) => c.id !== clipId);

  // Insert at new position
  const reordered = [
    ...filtered.slice(0, newIndex),
    clipToMove,
    ...filtered.slice(newIndex),
  ];

  // Recalculate startTimes so clips are back-to-back
  let currentStartTime = createTimePosition(0);
  const resequenced = reordered.map((clip) => {
    const updated = { ...clip, startTime: currentStartTime };
    currentStartTime = createTimePosition(currentStartTime + clip.duration);
    return updated;
  });

  return resequenced;
}

/**
 * Calculates the total duration of all clips
 * @pure
 */
export function getTotalDuration(clips: Clip[]): Duration {
  const total = clips.reduce((sum, clip) => sum + clip.duration, 0);
  return createDuration(total);
}

/**
 * Generate a unique ID
 */
function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}
