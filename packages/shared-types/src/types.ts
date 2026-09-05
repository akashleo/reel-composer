/**
 * Track types available in the timeline
 */
export type TrackType = "video" | "audio" | "overlay" | "text";

/**
 * Clip types available in tracks
 */
export type ClipType = "video" | "image" | "audio" | "text" | "graphic";

/**
 * Represents a point in time (in milliseconds)
 */
export type TimePosition = number & { readonly __brand: "TimePosition" };

/**
 * Represents a duration (in milliseconds)
 */
export type Duration = number & { readonly __brand: "Duration" };

/**
 * 2D transformation for visual elements
 */
export interface Transform {
  /** Horizontal scale (1 = 100%) */
  scaleX: number;
  /** Vertical scale (1 = 100%) */
  scaleY: number;
  /** Rotation in degrees (0-360) */
  rotation: number;
  /** Horizontal position in pixels */
  translateX: number;
  /** Vertical position in pixels */
  translateY: number;
  /** Opacity (0-1) */
  opacity: number;
}

/**
 * Probe metadata derived from FFprobe for video/audio assets.
 * Kept on the Asset so export services can make compatibility decisions.
 */
export interface AssetProbeMetadata {
  duration: number;
  width: number;
  height: number;
  frameRate: number;
  videoCodec: string | null;
  audioCodec: string | null;
  hasVideo: boolean;
  hasAudio: boolean;
  pixelFormat?: string | null;
  sampleRate?: number | null;
  channelLayout?: string | null;
}

/**
 * Asset reference used in clips
 */
export interface Asset {
  id: string;
  type: "video" | "image" | "audio" | "font" | "effect";
  path: string;
  name: string;
  /** Duration for video/audio assets (in ms), undefined for static assets */
  duration?: Duration;
  /** Width in pixels for image/video assets */
  width?: number;
  /** Height in pixels for image/video assets */
  height?: number;
  /** Frame rate for video assets */
  frameRate?: number;
  /** FFprobe-derived metadata used by export services */
  probe?: AssetProbeMetadata;
  /** Metadata for extensibility */
  metadata?: Record<string, unknown>;
}

/**
 * Represents a single media or content clip in a track
 */
export interface Clip {
  id: string;
  type: ClipType;
  /** Asset this clip references */
  assetId: string;
  /** Start time in the timeline */
  startTime: TimePosition;
  /** Duration of the clip */
  duration: Duration;
  /** In-clip start offset (for trimming) */
  offset: TimePosition;
  /** Visual transformation */
  transform: Transform;
  /** Track-specific content (e.g., text content for text clips) */
  content?: Record<string, unknown>;
  /** Custom metadata */
  metadata?: Record<string, unknown>;
}

/**
 * Represents a single track in the timeline
 */
export interface Track {
  id: string;
  type: TrackType;
  name: string;
  /** Index position in timeline */
  index: number;
  /** Is the track hidden? */
  hidden: boolean;
  /** Is the track locked? */
  locked: boolean;
  /** Clips in this track (should be kept sorted by startTime) */
  clips: Clip[];
  /** Track-level volume (0-1) */
  volume: number;
  /** Custom metadata */
  metadata?: Record<string, unknown>;
}

/**
 * Represents the entire timeline and project composition
 */
export interface Timeline {
  id: string;
  name: string;
  /** Duration of the entire timeline */
  duration: Duration;
  /** Frame rate (fps) */
  frameRate: number;
  /** Video width in pixels */
  width: number;
  /** Video height in pixels */
  height: number;
  /** All tracks in the timeline */
  tracks: Track[];
  /** Reference to all assets used in the project */
  assets: Asset[];
  /** Timeline creation timestamp */
  createdAt: number;
  /** Last modified timestamp */
  updatedAt: number;
  /** Custom metadata */
  metadata?: Record<string, unknown>;
}

/**
 * Represents a complete project
 */
export interface Project {
  id: string;
  name: string;
  description?: string;
  /** Primary timeline */
  timeline: Timeline;
  /** Project settings */
  settings: {
    fps: number;
    width: number;
    height: number;
    audioChannels: number;
    audioSampleRate: number;
  };
  /** Project creation timestamp */
  createdAt: number;
  /** Last modified timestamp */
  updatedAt: number;
  /** Custom metadata */
  metadata?: Record<string, unknown>;
}

/**
 * Helper function to create a branded TimePosition
 */
export function createTimePosition(ms: number): TimePosition {
  return ms as TimePosition;
}

/**
 * Helper function to create a branded Duration
 */
export function createDuration(ms: number): Duration {
  return ms as Duration;
}
