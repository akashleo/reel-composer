import { describe, it, expect } from "vitest";
import type { Timeline, Asset, Track, Clip } from "@reel-composer/shared-types";
import {
  createTimeline,
  createTrack,
  addTrack,
  createClip,
  addClip,
} from "@reel-composer/timeline-engine";
import { createDuration, createTimePosition } from "@reel-composer/shared-types";

// Re-implement the private helper logic from ffmpeg-service.ts for testing.
// This mirrors how the service selects video clips from the timeline.
interface ExportInput {
  filePath: string;
  probe: NonNullable<Asset["probe"]>;
}

function findVideoTrack(timeline: Timeline): Track | undefined {
  return timeline.tracks.find((track) => track.type === "video" && !track.hidden);
}

function collectExportInputs(timeline: Timeline, videoTrack: Track): ExportInput[] {
  const inputs: ExportInput[] = [];

  for (const clip of videoTrack.clips) {
    const asset = timeline.assets.find((a) => a.id === clip.assetId);
    if (!asset || asset.type !== "video" || !asset.probe) {
      continue;
    }
    inputs.push({
      filePath: asset.path,
      probe: asset.probe,
    });
  }

  return inputs;
}

function makeAsset(id: string, path: string, overrides: Partial<Asset> = {}): Asset {
  return {
    id,
    type: "video",
    path,
    name: path,
    duration: createDuration(5000),
    width: 1920,
    height: 1080,
    frameRate: 30,
    probe: {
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
    },
    ...overrides,
  };
}

describe("Timeline export preparation", () => {
  it("preserves clip order when building export inputs", () => {
    const timeline = createTimeline({
      name: "Test",
      duration: createDuration(15000),
    });
    const track = createTrack({ type: "video", name: "Video", index: 0 });
    const timelineWithTrack = { ...timeline, tracks: addTrack(timeline.tracks, track) };

    const assetA = makeAsset("asset-a", "/videos/a.mp4");
    const assetB = makeAsset("asset-b", "/videos/b.mp4");
    const assetC = makeAsset("asset-c", "/videos/c.mp4");

    timelineWithTrack.assets = [assetA, assetB, assetC];

    const clipA = createClip({
      type: "video",
      assetId: assetA.id,
      startTime: createTimePosition(0),
      duration: createDuration(5000),
    });
    const clipB = createClip({
      type: "video",
      assetId: assetB.id,
      startTime: createTimePosition(5000),
      duration: createDuration(5000),
    });
    const clipC = createClip({
      type: "video",
      assetId: assetC.id,
      startTime: createTimePosition(10000),
      duration: createDuration(5000),
    });

    let clips = addClip([], clipA);
    clips = addClip(clips, clipB);
    clips = addClip(clips, clipC);

    const videoTrack = findVideoTrack(timelineWithTrack)!;
    videoTrack.clips = clips;

    const inputs = collectExportInputs(timelineWithTrack, videoTrack);

    expect(inputs.map((input) => input.filePath)).toEqual([
      "/videos/a.mp4",
      "/videos/b.mp4",
      "/videos/c.mp4",
    ]);
  });

  it("skips clips without probe metadata", () => {
    const timeline = createTimeline({
      name: "Test",
      duration: createDuration(5000),
    });
    const track = createTrack({ type: "video", name: "Video", index: 0 });
    const timelineWithTrack = { ...timeline, tracks: addTrack(timeline.tracks, track) };

    const validAsset = makeAsset("valid", "/videos/valid.mp4");
    const invalidAsset = makeAsset("invalid", "/videos/invalid.mp4", { probe: undefined });

    timelineWithTrack.assets = [validAsset, invalidAsset];

    const validClip = createClip({
      type: "video",
      assetId: validAsset.id,
      startTime: createTimePosition(0),
      duration: createDuration(5000),
    });
    const invalidClip = createClip({
      type: "video",
      assetId: invalidAsset.id,
      startTime: createTimePosition(5000),
      duration: createDuration(5000),
    });

    let clips = addClip([], validClip);
    clips = addClip(clips, invalidClip);

    const videoTrack = findVideoTrack(timelineWithTrack)!;
    videoTrack.clips = clips;

    const inputs = collectExportInputs(timelineWithTrack, videoTrack);

    expect(inputs).toHaveLength(1);
    expect(inputs[0].filePath).toBe("/videos/valid.mp4");
  });
});
