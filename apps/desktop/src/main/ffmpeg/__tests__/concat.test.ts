import { describe, it, expect } from "vitest";
import {
  canDirectConcat,
  escapeConcatPath,
  buildDirectConcatArgs,
  buildNormalizeArgs,
} from "../concat";
import type { AssetProbeMetadata } from "@reel-composer/shared-types";

function makeProbe(overrides: Partial<AssetProbeMetadata> = {}): AssetProbeMetadata {
  return {
    duration: 5000,
    width: 1920,
    height: 1080,
    frameRate: 30,
    videoCodec: "h264",
    audioCodec: "aac",
    hasVideo: true,
    hasAudio: true,
    pixelFormat: "yuv420p",
    sampleRate: 48000,
    channelLayout: "stereo",
    ...overrides,
  };
}

describe("canDirectConcat", () => {
  it("returns true for identical formats", () => {
    const probes = [makeProbe(), makeProbe(), makeProbe()];
    expect(canDirectConcat(probes)).toBe(true);
  });

  it("returns false for different resolutions", () => {
    const probes = [makeProbe(), makeProbe({ width: 1280, height: 720 })];
    expect(canDirectConcat(probes)).toBe(false);
  });

  it("returns false for different codecs", () => {
    const probes = [makeProbe(), makeProbe({ videoCodec: "hevc" })];
    expect(canDirectConcat(probes)).toBe(false);
  });

  it("returns false for different frame rates", () => {
    const probes = [makeProbe(), makeProbe({ frameRate: 60 })];
    expect(canDirectConcat(probes)).toBe(false);
  });

  it("returns false for different pixel formats", () => {
    const probes = [makeProbe(), makeProbe({ pixelFormat: "yuv422p" })];
    expect(canDirectConcat(probes)).toBe(false);
  });

  it("returns false for different audio sample rates", () => {
    const probes = [makeProbe(), makeProbe({ sampleRate: 44100 })];
    expect(canDirectConcat(probes)).toBe(false);
  });

  it("returns false when no probes are provided", () => {
    expect(canDirectConcat([])).toBe(false);
  });
});

describe("escapeConcatPath", () => {
  it("leaves normal paths unchanged", () => {
    expect(escapeConcatPath("/home/user/clip.mp4")).toBe("/home/user/clip.mp4");
  });

  it("escapes single quotes", () => {
    expect(escapeConcatPath("/user's video/clip.mp4")).toBe(
      "/user'\"'\"'s video/clip.mp4"
    );
  });
});

describe("buildDirectConcatArgs", () => {
  it("generates concat demuxer arguments with stream copy", () => {
    const args = buildDirectConcatArgs("/tmp/concat.txt", "/tmp/output.mp4", true);

    expect(args).toContain("-progress");
    expect(args).toContain("pipe:1");
    expect(args).toContain("-f");
    expect(args).toContain("concat");
    expect(args).toContain("-safe");
    expect(args).toContain("0");
    expect(args).toContain("-i");
    expect(args).toContain("/tmp/concat.txt");
    expect(args).toContain("-c:v");
    expect(args).toContain("copy");
    expect(args).toContain("-c:a");
    expect(args).toContain("copy");
    expect(args).toContain("/tmp/output.mp4");
  });

  it("disables audio when sources have no audio", () => {
    const args = buildDirectConcatArgs("/tmp/concat.txt", "/tmp/output.mp4", false);
    expect(args).toContain("-an");
    expect(args).not.toContain("-c:a");
  });
});

describe("buildNormalizeArgs", () => {
  it("generates normalization args for multiple inputs", () => {
    const args = buildNormalizeArgs({
      inputs: [
        { path: "/tmp/a.mp4", durationMs: 5000, hasAudio: true },
        { path: "/tmp/b.mp4", durationMs: 3000, hasAudio: false },
      ],
      outputPath: "/tmp/output.mp4",
      width: 1920,
      height: 1080,
      frameRate: 30,
    });

    expect(args).toContain("-progress");
    expect(args).toContain("pipe:1");
    expect(args).toContain("-i");
    expect(args).toContain("/tmp/a.mp4");
    expect(args).toContain("/tmp/b.mp4");
    expect(args).toContain("-filter_complex");
    expect(args).toContain("-c:v");
    expect(args).toContain("libx264");
    expect(args).toContain("-c:a");
    expect(args).toContain("aac");
    expect(args).toContain("/tmp/output.mp4");
  });

  it("generates silent audio for inputs without audio", () => {
    const args = buildNormalizeArgs({
      inputs: [{ path: "/tmp/b.mp4", durationMs: 3000, hasAudio: false }],
      outputPath: "/tmp/output.mp4",
      width: 1920,
      height: 1080,
      frameRate: 30,
    });

    const filterComplex = args[args.indexOf("-filter_complex") + 1];
    expect(filterComplex).toContain("aevalsrc=0:d=3");
  });
});
