import { z } from "zod";
import type { TimePosition, Duration } from "./types";

/**
 * Zod schema for branded TimePosition type
 */
export const TimePositionSchema = z
  .number()
  .nonnegative()
  .transform((val) => val as TimePosition);

/**
 * Zod schema for branded Duration type
 */
export const DurationSchema = z
  .number()
  .nonnegative()
  .transform((val) => val as Duration);

/**
 * Zod schema for TrackType
 */
export const TrackTypeSchema = z.enum(["video", "audio", "overlay", "text"]);

/**
 * Zod schema for ClipType
 */
export const ClipTypeSchema = z.enum([
  "video",
  "image",
  "audio",
  "text",
  "graphic",
]);

/**
 * Zod schema for Transform
 */
export const TransformSchema = z.object({
  scaleX: z.number(),
  scaleY: z.number(),
  rotation: z.number(),
  translateX: z.number(),
  translateY: z.number(),
  opacity: z.number().min(0).max(1),
});

/**
 * Zod schema for AssetProbeMetadata
 */
export const AssetProbeMetadataSchema = z.object({
  duration: z.number().nonnegative(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  frameRate: z.number().positive(),
  videoCodec: z.string().nullable(),
  audioCodec: z.string().nullable(),
  hasVideo: z.boolean(),
  hasAudio: z.boolean(),
  pixelFormat: z.string().nullable().optional(),
  sampleRate: z.number().int().positive().nullable().optional(),
  channelLayout: z.string().nullable().optional(),
});

/**
 * Zod schema for Asset
 */
export const AssetSchema = z.object({
  id: z.string(),
  type: z.enum(["video", "image", "audio", "font", "effect"]),
  path: z.string(),
  name: z.string(),
  duration: DurationSchema.optional(),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  frameRate: z.number().positive().optional(),
  probe: AssetProbeMetadataSchema.optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

/**
 * Zod schema for Clip
 */
export const ClipSchema = z.object({
  id: z.string(),
  type: ClipTypeSchema,
  assetId: z.string(),
  startTime: TimePositionSchema,
  duration: DurationSchema,
  offset: TimePositionSchema,
  transform: TransformSchema,
  content: z.record(z.string(), z.unknown()).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

/**
 * Zod schema for Track
 */
export const TrackSchema = z.object({
  id: z.string(),
  type: TrackTypeSchema,
  name: z.string(),
  index: z.number().int().nonnegative(),
  hidden: z.boolean(),
  locked: z.boolean(),
  clips: z.array(ClipSchema),
  volume: z.number().min(0).max(1),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

/**
 * Zod schema for Timeline
 */
export const TimelineSchema = z.object({
  id: z.string(),
  name: z.string(),
  duration: DurationSchema,
  frameRate: z.number().positive(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  tracks: z.array(TrackSchema),
  assets: z.array(AssetSchema),
  createdAt: z.number(),
  updatedAt: z.number(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

/**
 * Zod schema for Project settings
 */
export const ProjectSettingsSchema = z.object({
  fps: z.number().positive(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  audioChannels: z.number().int().positive(),
  audioSampleRate: z.number().int().positive(),
});

/**
 * Zod schema for Project
 */
export const ProjectSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  timeline: TimelineSchema,
  settings: ProjectSettingsSchema,
  createdAt: z.number(),
  updatedAt: z.number(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});
