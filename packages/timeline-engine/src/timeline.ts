import {
  Timeline,
  Duration,
  Track,
  createDuration,
  createTimePosition,
} from "@reel-composer/shared-types";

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
