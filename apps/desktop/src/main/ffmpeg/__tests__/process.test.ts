import { describe, it, expect } from "vitest";
import { runProcess, createProgressCallback } from "../process";

describe("runProcess", () => {
  it("runs a command with argument array and returns stdout", async () => {
    const handle = runProcess("node", ["--version"]);
    const result = await handle.result;

    expect(result.exitCode).toBe(0);
    expect(result.stdout).toMatch(/^v\d+\.\d+\.\d+/);
  });

  it("returns non-zero exit code for invalid arguments", async () => {
    const handle = runProcess("node", ["--invalid-flag-that-does-not-exist"]);
    const result = await handle.result;

    expect(result.exitCode).not.toBe(0);
  });

  it("kills a long-running process", async () => {
    const handle = runProcess("node", ["-e", "setTimeout(() => {}, 10000)"]);

    // Give it a moment to start, then kill.
    setTimeout(() => handle.kill(), 50);

    const result = await handle.result;
    // The exit code after a kill is typically non-zero.
    expect(result.exitCode).not.toBe(0);
  });

  it("emits progress lines when onProgress is provided", async () => {
    const progressEvents: { percent: number; currentTimeMs: number }[] = [];

    // Simulate ffmpeg progress output with a Node script.
    const script = `
      console.log("out_time_ms=1000");
      console.log("out_time_ms=2500");
      console.log("out_time_ms=5000");
    `;
    const handle = runProcess("node", ["-e", script], {
      onProgress: (progress) => progressEvents.push(progress),
    });

    await handle.result;

    // The progress parser should have captured the last value at minimum.
    expect(progressEvents.length).toBeGreaterThan(0);
    expect(progressEvents[progressEvents.length - 1].currentTimeMs).toBe(5000);
  });
});

describe("createProgressCallback", () => {
  it("calculates percent for a known total duration", () => {
    const events: { percent: number; currentTimeMs: number }[] = [];
    const callback = createProgressCallback(10000, (p) => events.push(p));

    callback({ percent: 0, currentTimeMs: 2500 });
    callback({ percent: 0, currentTimeMs: 5000 });

    expect(events).toEqual([
      { percent: 25, currentTimeMs: 2500 },
      { percent: 50, currentTimeMs: 5000 },
    ]);
  });
});
