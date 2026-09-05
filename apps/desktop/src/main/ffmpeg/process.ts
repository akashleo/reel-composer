import { spawn } from "node:child_process";
import { parseProgressLine } from "./progress";
import type { ExportProgress, ExportProgressCallback } from "./types";

export interface ProcessResult {
  exitCode: number;
  stdout: string;
  stderr: string;
}

export interface ProcessHandle {
  /** Kill the running process. */
  kill(): void;
  /** Promise that resolves when the process exits. */
  result: Promise<ProcessResult>;
}

export interface RunOptions {
  /** Called when FFmpeg emits a progress block on stdout via -progress pipe:1. */
  onProgress?: ExportProgressCallback;
  /** If provided, calling abort() will kill the process. */
  signal?: AbortSignal;
}

/**
 * Spawns a process without invoking a shell.
 * Uses argument arrays so paths with spaces/quotes are handled safely.
 */
export function runProcess(command: string, args: string[], options: RunOptions = {}): ProcessHandle {
  const child = spawn(command, args, {
    windowsHide: true,
  });

  let stdout = "";
  let stderr = "";

  const progressState: { currentTimeMs: number; percent: number } = {
    currentTimeMs: 0,
    percent: 0,
  };

  if (options.onProgress) {
    const decoder = new TextDecoder();
    let progressBuffer = "";

    child.stdout.on("data", (chunk: Buffer) => {
      progressBuffer += decoder.decode(chunk, { stream: true });
      const lines = progressBuffer.split("\n");
      progressBuffer = lines.pop() ?? "";

      for (const line of lines) {
        const event = parseProgressLine(line, progressState);
        options.onProgress!(event);
      }
    });
  } else {
    child.stdout.on("data", (chunk: Buffer) => {
      stdout += chunk.toString("utf-8");
    });
  }

  child.stderr.on("data", (chunk: Buffer) => {
    stderr += chunk.toString("utf-8");
  });

  const result = new Promise<ProcessResult>((resolve, reject) => {
    child.on("error", (error) => {
      reject(error);
    });

    child.on("close", (exitCode) => {
      resolve({
        exitCode: exitCode ?? -1,
        stdout,
        stderr,
      });
    });

    if (options.signal) {
      options.signal.addEventListener("abort", () => {
        killProcess(child);
      });
    }
  });

  return {
    kill: () => killProcess(child),
    result,
  };
}

function killProcess(child: ReturnType<typeof spawn>): void {
  try {
    if (!child.killed) {
      child.kill("SIGTERM");
      // Force kill after a short grace period if still running.
      setTimeout(() => {
        if (!child.killed) {
          child.kill("SIGKILL");
        }
      }, 2000);
    }
  } catch {
    // Ignore errors when killing an already-dead process.
  }
}

/**
 * Updates progress percent when the total duration is known.
 * Exported so higher-level services can bind total duration to progress parsing.
 */
export function createProgressCallback(
  totalDurationMs: number,
  onProgress: ExportProgressCallback
): ExportProgressCallback {
  return (progress: ExportProgress) => {
    const percent =
      totalDurationMs > 0
        ? Math.min(100, Math.max(0, (progress.currentTimeMs / totalDurationMs) * 100))
        : 0;

    onProgress({
      percent,
      currentTimeMs: progress.currentTimeMs,
    });
  };
}
