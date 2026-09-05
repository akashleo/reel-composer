import { describe, it, expect } from "vitest";
import { getFFmpegPath, getFFprobePath } from "../ffmpeg-resolver";

describe("ffmpeg-resolver", () => {
  it("returns explicit ffmpeg path when provided", async () => {
    const path = await getFFmpegPath({ ffmpegPath: "/custom/ffmpeg" });
    expect(path).toBe("/custom/ffmpeg");
  });

  it("returns explicit ffprobe path when provided", async () => {
    const path = await getFFprobePath({ ffprobePath: "/custom/ffprobe" });
    expect(path).toBe("/custom/ffprobe");
  });

  it("falls back to system name when no explicit path exists", async () => {
    const path = await getFFmpegPath();
    expect(path).toBe("ffmpeg");
  });

  it("prefers explicit path over system fallback even if file does not exist", async () => {
    // The resolver does not validate existence for explicit options.
    const path = await getFFmpegPath({ ffmpegPath: "/definitely/not/exists/ffmpeg" });
    expect(path).toBe("/definitely/not/exists/ffmpeg");
  });
});
