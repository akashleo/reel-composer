import { writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import type { AssetProbeMetadata } from "@reel-composer/shared-types";

/**
 * Input descriptor for a concat manifest.
 */
export interface ConcatInput {
  filePath: string;
  probe: AssetProbeMetadata;
}

/**
 * Builds a concat demuxer manifest file.
 * Paths are escaped according to FFmpeg concat demuxer requirements.
 */
export async function writeConcatManifest(
  inputs: ConcatInput[],
  manifestPath: string
): Promise<void> {
  const lines = inputs.map((input) => `file '${escapeConcatPath(input.filePath)}'`);
  await writeFile(manifestPath, lines.join("\n") + "\n", "utf-8");
}

/**
 * Escapes a path for FFmpeg's concat demuxer.
 * Single quotes within paths are escaped by ending the quoted string,
 * inserting an escaped single quote, and starting a new quoted string.
 */
export function escapeConcatPath(filePath: string): string {
  return filePath.replace(/'/g, "'\"'\"'");
}

/**
 * Determines whether a list of media sources can be concatenated
 * with stream copy using the concat demuxer.
 *
 * For the first implementation, compatibility requires matching:
 * - video codec
 * - audio codec
 * - resolution
 * - frame rate
 * - pixel format
 * - audio sample rate
 * - audio channel layout
 */
export function canDirectConcat(probes: AssetProbeMetadata[]): boolean {
  if (probes.length === 0) return false;

  const [first, ...rest] = probes;

  for (const probe of rest) {
    if (!areCompatible(first, probe)) {
      return false;
    }
  }

  return true;
}

function areCompatible(a: AssetProbeMetadata, b: AssetProbeMetadata): boolean {
  return (
    a.videoCodec === b.videoCodec &&
    a.audioCodec === b.audioCodec &&
    a.width === b.width &&
    a.height === b.height &&
    frameRatesEqual(a.frameRate, b.frameRate) &&
    a.pixelFormat === b.pixelFormat &&
    a.sampleRate === b.sampleRate &&
    a.channelLayout === b.channelLayout
  );
}

function frameRatesEqual(a: number, b: number): boolean {
  // Allow small floating-point differences.
  return Math.abs(a - b) < 0.001;
}

/**
 * Builds ffmpeg arguments for direct concat with stream copy.
 */
export function buildDirectConcatArgs(
  manifestPath: string,
  outputPath: string,
  hasAudio: boolean
): string[] {
  const args = [
    "-y",
    "-progress",
    "pipe:1",
    "-f",
    "concat",
    "-safe",
    "0",
    "-i",
    manifestPath,
  ];

  if (!hasAudio) {
    args.push("-an");
  } else {
    args.push("-c:a", "copy");
  }

  args.push("-c:v", "copy", outputPath);
  return args;
}

export interface NormalizeInput {
  path: string;
  durationMs: number;
  hasAudio: boolean;
}

/**
 * Builds ffmpeg arguments for the normalization/re-encode path.
 *
 * Each input is normalized to the project resolution and frame rate,
 * using H.264 video and AAC audio, with a silent audio track for inputs
 * that have no audio so the concat filter can produce a consistent output.
 */
export function buildNormalizeArgs(options: {
  inputs: NormalizeInput[];
  outputPath: string;
  width: number;
  height: number;
  frameRate: number;
}): string[] {
  const { inputs, outputPath, width, height, frameRate } = options;

  const args: string[] = ["-y", "-progress", "pipe:1"];
  for (const input of inputs) {
    args.push("-i", input.path);
  }

  const filters: string[] = [];
  const videoLabels: string[] = [];
  const audioLabels: string[] = [];

  for (let i = 0; i < inputs.length; i++) {
    filters.push(
      `[${i}:v]fps=${frameRate},scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2,format=yuv420p[v${i}]`
    );
    videoLabels.push(`[v${i}]`);

    if (inputs[i].hasAudio) {
      filters.push(
        `[${i}:a]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo[a${i}]`
      );
    } else {
      const durationSeconds = Math.max(inputs[i].durationMs / 1000, 0.001);
      filters.push(`aevalsrc=0:d=${durationSeconds}[a${i}]`);
    }
    audioLabels.push(`[a${i}]`);
  }

  filters.push(
    `${videoLabels.join("")}${audioLabels.join("")}concat=n=${inputs.length}:v=1:a=1[outv][outa]`
  );

  args.push("-filter_complex", filters.join(";"));
  args.push("-map", "[outv]", "-map", "[outa]");
  args.push("-c:v", "libx264", "-preset", "ultrafast", "-crf", "23");
  args.push("-c:a", "aac", "-b:a", "128k", "-ar", "48000", "-ac", "2");
  args.push("-pix_fmt", "yuv420p");
  args.push("-r", String(frameRate));
  args.push(outputPath);

  return args;
}

/**
 * Creates a temporary export workspace directory.
 */
export async function createExportWorkspace(baseDir: string, id: string): Promise<string> {
  const workspacePath = join(baseDir, `export-${id}`);
  await mkdir(workspacePath, { recursive: true });
  return workspacePath;
}
