import { access } from "node:fs/promises";
import { join } from "node:path";

export interface FFmpegResolverOptions {
  /** Explicit ffmpeg executable path. */
  ffmpegPath?: string;
  /** Explicit ffprobe executable path. */
  ffprobePath?: string;
  /** Directories to search for bundled binaries, in order. */
  bundleSearchPaths?: string[];
}

/**
 * Resolves ffmpeg and ffprobe executables.
 *
 * Resolution order:
 * 1. Explicit configuration (FFMPEG_PATH / FFPROBE_PATH env vars)
 * 2. Explicit options passed to the resolver
 * 3. Bundled binaries in bundleSearchPaths
 * 4. System PATH (development fallback)
 */
export async function getFFmpegPath(options: FFmpegResolverOptions = {}): Promise<string> {
  return resolveExecutable({
    explicitEnv: process.env.FFMPEG_PATH,
    explicitOption: options.ffmpegPath,
    bundledNames: ["ffmpeg", "ffmpeg.exe"],
    bundleSearchPaths: options.bundleSearchPaths,
    systemName: "ffmpeg",
  });
}

export async function getFFprobePath(options: FFmpegResolverOptions = {}): Promise<string> {
  return resolveExecutable({
    explicitEnv: process.env.FFPROBE_PATH,
    explicitOption: options.ffprobePath,
    bundledNames: ["ffprobe", "ffprobe.exe"],
    bundleSearchPaths: options.bundleSearchPaths,
    systemName: "ffprobe",
  });
}

interface ResolveContext {
  explicitEnv?: string;
  explicitOption?: string;
  bundledNames: string[];
  bundleSearchPaths?: string[];
  systemName: string;
}

async function resolveExecutable(context: ResolveContext): Promise<string> {
  const candidates: string[] = [];

  if (context.explicitEnv) {
    candidates.push(context.explicitEnv);
  }

  if (context.explicitOption) {
    candidates.push(context.explicitOption);
  }

  if (context.bundleSearchPaths) {
    for (const dir of context.bundleSearchPaths) {
      for (const name of context.bundledNames) {
        candidates.push(join(dir, name));
      }
    }
  }

  for (const candidate of candidates) {
    if (await fileExists(candidate)) {
      return candidate;
    }
  }

  // Development/system fallback: rely on PATH.
  return context.systemName;
}

async function fileExists(filePath: string): Promise<boolean> {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}
