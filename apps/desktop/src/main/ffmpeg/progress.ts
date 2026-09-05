import type { ExportProgress } from "./types";

/**
 * Parses a raw FFmpeg progress line from -progress pipe:1 output.
 * Updates shared progress state.
 */
export function parseProgressLine(
  line: string,
  state: { currentTimeMs: number }
): ExportProgress {
  const trimmed = line.trim();
  if (!trimmed.includes("=")) return { percent: 0, currentTimeMs: state.currentTimeMs };

  const [key, value] = trimmed.split("=");
  if (!key || value === undefined) return { percent: 0, currentTimeMs: state.currentTimeMs };

  if (key === "out_time_ms") {
    const ms = Number.parseInt(value, 10);
    if (!Number.isNaN(ms)) {
      state.currentTimeMs = ms;
    }
  }

  return { percent: 0, currentTimeMs: state.currentTimeMs };
}

/**
 * Calculates a bounded progress percentage given total duration.
 */
export function calculatePercent(currentTimeMs: number, totalDurationMs: number): number {
  if (totalDurationMs <= 0) return 0;
  return Math.min(100, Math.max(0, (currentTimeMs / totalDurationMs) * 100));
}
