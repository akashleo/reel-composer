import { describe, it, expect, beforeEach } from "vitest";
import {
  createTimeline,
  updateTimeline,
  extendTimelineDuration,
  addClipToTimeline,
  removeClipFromTimeline,
  moveClipInTimeline,
  createTrack,
  addTrack,
  addClipToTrack,
  removeClipFromTrack,
  moveClipInTrack,
  removeTrack,
  moveTrack,
  updateTrack,
  toggleTrackVisibility,
  toggleTrackLock,
  setTrackVolume,
  createClip,
  addClip,
  removeClip,
  moveClip,
  splitClip,
  trimClip,
  updateClip,
  detectOverlaps,
} from "../index";
import {
  createTimePosition,
  createDuration,
  Timeline,
  Track,
} from "@reel-composer/shared-types";

describe("Timeline Operations", () => {
  it("creates a new timeline with default values", () => {
    const timeline = createTimeline({
      name: "New Project",
      duration: createDuration(10000),
    });

    expect(timeline.name).toBe("New Project");
    expect(timeline.duration).toBe(10000);
    expect(timeline.frameRate).toBe(30);
    expect(timeline.width).toBe(1920);
    expect(timeline.height).toBe(1080);
    expect(timeline.tracks).toEqual([]);
    expect(timeline.assets).toEqual([]);
  });

  it("creates a timeline with custom properties", () => {
    const timeline = createTimeline({
      name: "Custom Timeline",
      duration: createDuration(60000),
      frameRate: 60,
      width: 3840,
      height: 2160,
    });

    expect(timeline.frameRate).toBe(60);
    expect(timeline.width).toBe(3840);
    expect(timeline.height).toBe(2160);
  });

  it("generates unique IDs for timelines", () => {
    const timeline1 = createTimeline({
      name: "Project 1",
      duration: createDuration(10000),
    });
    const timeline2 = createTimeline({
      name: "Project 2",
      duration: createDuration(10000),
    });

    expect(timeline1.id).not.toBe(timeline2.id);
  });

  it("updates timeline metadata without mutating original", () => {
    const original = createTimeline({
      name: "Original",
      duration: createDuration(10000),
    });

    const updated = updateTimeline(original, {
      name: "Updated",
      frameRate: 60,
    });

    expect(original.name).toBe("Original");
    expect(original.frameRate).toBe(30);
    expect(updated.name).toBe("Updated");
    expect(updated.frameRate).toBe(60);
    expect(updated.id).toBe(original.id);
    expect(updated.createdAt).toBe(original.createdAt);
  });

  it("extends timeline duration", () => {
    const original = createTimeline({
      name: "Project",
      duration: createDuration(10000),
    });

    const extended = extendTimelineDuration(
      original,
      createDuration(20000)
    );

    expect(original.duration).toBe(10000);
    expect(extended.duration).toBe(20000);
    expect(extended.id).toBe(original.id);
  });
});

describe("Track Operations", () => {
  let timeline: Timeline;

  beforeEach(() => {
    timeline = createTimeline({
      name: "Test Project",
      duration: createDuration(60000),
    });
  });

  it("creates a new track with default values", () => {
    const track = createTrack({
      type: "video",
      index: 0,
    });

    expect(track.type).toBe("video");
    expect(track.name).toBe("video Track");
    expect(track.index).toBe(0);
    expect(track.hidden).toBe(false);
    expect(track.locked).toBe(false);
    expect(track.clips).toEqual([]);
    expect(track.volume).toBe(1);
  });

  it("creates a track with custom name", () => {
    const track = createTrack({
      type: "audio",
      name: "Background Music",
      index: 0,
    });

    expect(track.name).toBe("Background Music");
    expect(track.type).toBe("audio");
  });

  it("adds a track to timeline", () => {
    const track = createTrack({ type: "video", index: 0 });
    const updated = addTrack(timeline.tracks, track);

    expect(timeline.tracks).toEqual([]);
    expect(updated).toHaveLength(1);
    expect(updated[0]).toEqual(track);
  });

  it("removes a track by id", () => {
    const track1 = createTrack({ type: "video", index: 0 });
    const track2 = createTrack({ type: "audio", index: 1 });

    let tracks = addTrack(timeline.tracks, track1);
    tracks = addTrack(tracks, track2);

    const updated = removeTrack(tracks, track1.id);

    expect(tracks).toHaveLength(2);
    expect(updated).toHaveLength(1);
    expect(updated[0].id).toBe(track2.id);
  });

  it("moves track to new index", () => {
    const track1 = createTrack({ type: "video", index: 0 });
    const track2 = createTrack({ type: "video", index: 1 });
    const track3 = createTrack({ type: "audio", index: 2 });

    let tracks = addTrack(timeline.tracks, track1);
    tracks = addTrack(tracks, track2);
    tracks = addTrack(tracks, track3);

    const updated = moveTrack(tracks, track1.id, 2);

    expect(updated[0].id).toBe(track2.id);
    expect(updated[0].index).toBe(0);
    expect(updated[1].id).toBe(track3.id);
    expect(updated[1].index).toBe(1);
    expect(updated[2].id).toBe(track1.id);
    expect(updated[2].index).toBe(2);
  });

  it("throws error when moving track to invalid index", () => {
    const track = createTrack({ type: "video", index: 0 });
    const tracks = addTrack(timeline.tracks, track);

    expect(() => moveTrack(tracks, track.id, -1)).toThrow();
    expect(() => moveTrack(tracks, track.id, 5)).toThrow();
  });

  it("updates track properties", () => {
    const track = createTrack({ type: "video", index: 0 });
    let tracks = addTrack(timeline.tracks, track);

    const updated = updateTrack(tracks, track.id, {
      name: "Updated Track",
      hidden: true,
    });

    expect(tracks[0].name).toBe("video Track");
    expect(tracks[0].hidden).toBe(false);
    expect(updated[0].name).toBe("Updated Track");
    expect(updated[0].hidden).toBe(true);
  });

  it("toggles track visibility", () => {
    const track = createTrack({ type: "video", index: 0 });
    let tracks = addTrack(timeline.tracks, track);

    expect(tracks[0].hidden).toBe(false);

    tracks = toggleTrackVisibility(tracks, track.id);
    expect(tracks[0].hidden).toBe(true);

    tracks = toggleTrackVisibility(tracks, track.id);
    expect(tracks[0].hidden).toBe(false);
  });

  it("toggles track lock state", () => {
    const track = createTrack({ type: "video", index: 0 });
    let tracks = addTrack(timeline.tracks, track);

    expect(tracks[0].locked).toBe(false);

    tracks = toggleTrackLock(tracks, track.id);
    expect(tracks[0].locked).toBe(true);

    tracks = toggleTrackLock(tracks, track.id);
    expect(tracks[0].locked).toBe(false);
  });

  it("sets track volume", () => {
    const track = createTrack({ type: "audio", index: 0 });
    let tracks = addTrack(timeline.tracks, track);

    tracks = setTrackVolume(tracks, track.id, 0.5);
    expect(tracks[0].volume).toBe(0.5);

    tracks = setTrackVolume(tracks, track.id, 0);
    expect(tracks[0].volume).toBe(0);

    tracks = setTrackVolume(tracks, track.id, 1);
    expect(tracks[0].volume).toBe(1);
  });

  it("throws error when setting invalid volume", () => {
    const track = createTrack({ type: "audio", index: 0 });
    const tracks = addTrack(timeline.tracks, track);

    expect(() => setTrackVolume(tracks, track.id, -0.1)).toThrow();
    expect(() => setTrackVolume(tracks, track.id, 1.1)).toThrow();
  });
});

describe("Clip Operations", () => {
  const assetId = "asset-1";

  it("creates a new clip with default transform", () => {
    const clip = createClip({
      type: "video",
      assetId,
      startTime: createTimePosition(0),
      duration: createDuration(5000),
    });

    expect(clip.type).toBe("video");
    expect(clip.assetId).toBe(assetId);
    expect(clip.startTime).toBe(0);
    expect(clip.duration).toBe(5000);
    expect(clip.offset).toBe(0);
    expect(clip.transform.scaleX).toBe(1);
    expect(clip.transform.scaleY).toBe(1);
    expect(clip.transform.opacity).toBe(1);
  });

  it("creates a clip with custom transform", () => {
    const clip = createClip({
      type: "video",
      assetId,
      startTime: createTimePosition(0),
      duration: createDuration(5000),
      transform: {
        scaleX: 0.5,
        opacity: 0.8,
      },
    });

    expect(clip.transform.scaleX).toBe(0.5);
    expect(clip.transform.opacity).toBe(0.8);
    expect(clip.transform.scaleY).toBe(1); // default value
  });

  it("adds a clip to track", () => {
    const clip = createClip({
      type: "video",
      assetId,
      startTime: createTimePosition(0),
      duration: createDuration(5000),
    });

    const clips = addClip([], clip);

    expect(clips).toHaveLength(1);
    expect(clips[0]).toEqual(clip);
  });

  it("removes a clip by id", () => {
    const clip1 = createClip({
      type: "video",
      assetId,
      startTime: createTimePosition(0),
      duration: createDuration(5000),
    });
    const clip2 = createClip({
      type: "audio",
      assetId,
      startTime: createTimePosition(5000),
      duration: createDuration(3000),
    });

    let clips = addClip([], clip1);
    clips = addClip(clips, clip2);

    const updated = removeClip(clips, clip1.id);

    expect(clips).toHaveLength(2);
    expect(updated).toHaveLength(1);
    expect(updated[0].id).toBe(clip2.id);
  });

  it("moves a clip to new start time", () => {
    const clip = createClip({
      type: "video",
      assetId,
      startTime: createTimePosition(0),
      duration: createDuration(5000),
    });

    let clips = addClip([], clip);
    clips = moveClip(clips, clip.id, createTimePosition(10000));

    expect(clips[0].startTime).toBe(10000);
  });

  it("throws error when moving clip to negative time", () => {
    const clip = createClip({
      type: "video",
      assetId,
      startTime: createTimePosition(0),
      duration: createDuration(5000),
    });

    const clips = addClip([], clip);

    expect(() =>
      moveClip(clips, clip.id, createTimePosition(-1000))
    ).toThrow();
  });

  it("splits a clip at a given time", () => {
    const clip = createClip({
      type: "video",
      assetId,
      startTime: createTimePosition(0),
      duration: createDuration(10000),
    });

    let clips = addClip([], clip);
    clips = splitClip(clips, clip.id, createTimePosition(5000));

    expect(clips).toHaveLength(2);

    // First part
    expect(clips[0].startTime).toBe(0);
    expect(clips[0].duration).toBe(5000);
    expect(clips[0].offset).toBe(0);

    // Second part
    expect(clips[1].startTime).toBe(5000);
    expect(clips[1].duration).toBe(5000);
    expect(clips[1].offset).toBe(5000);
  });

  it("throws error when splitting at invalid time", () => {
    const clip = createClip({
      type: "video",
      assetId,
      startTime: createTimePosition(5000),
      duration: createDuration(10000),
    });

    const clips = addClip([], clip);

    // Before clip start
    expect(() =>
      splitClip(clips, clip.id, createTimePosition(0))
    ).toThrow();

    // At clip start
    expect(() =>
      splitClip(clips, clip.id, createTimePosition(5000))
    ).toThrow();

    // After clip end
    expect(() =>
      splitClip(clips, clip.id, createTimePosition(20000))
    ).toThrow();
  });

  it("trims clip from start", () => {
    const clip = createClip({
      type: "video",
      assetId,
      startTime: createTimePosition(0),
      duration: createDuration(10000),
    });

    let clips = addClip([], clip);
    clips = trimClip(clips, clip.id, {
      startTrim: createTimePosition(2000),
    });

    expect(clips[0].startTime).toBe(2000);
    expect(clips[0].duration).toBe(8000);
    expect(clips[0].offset).toBe(2000);
  });

  it("trims clip from end", () => {
    const clip = createClip({
      type: "video",
      assetId,
      startTime: createTimePosition(0),
      duration: createDuration(10000),
    });

    let clips = addClip([], clip);
    clips = trimClip(clips, clip.id, {
      endTrim: createTimePosition(3000),
    });

    expect(clips[0].startTime).toBe(0);
    expect(clips[0].duration).toBe(7000);
    expect(clips[0].offset).toBe(0);
  });

  it("trims clip from both start and end", () => {
    const clip = createClip({
      type: "video",
      assetId,
      startTime: createTimePosition(0),
      duration: createDuration(10000),
    });

    let clips = addClip([], clip);
    clips = trimClip(clips, clip.id, {
      startTrim: createTimePosition(2000),
      endTrim: createTimePosition(3000),
    });

    expect(clips[0].startTime).toBe(2000);
    expect(clips[0].duration).toBe(5000);
    expect(clips[0].offset).toBe(2000);
  });

  it("throws error when trimming creates invalid duration", () => {
    const clip = createClip({
      type: "video",
      assetId,
      startTime: createTimePosition(0),
      duration: createDuration(10000),
    });

    const clips = addClip([], clip);

    // Start trim >= duration
    expect(() =>
      trimClip(clips, clip.id, {
        startTrim: createTimePosition(10000),
      })
    ).toThrow();

    // End trim >= duration
    expect(() =>
      trimClip(clips, clip.id, {
        endTrim: createTimePosition(10000),
      })
    ).toThrow();

    // Combined trims exceed duration
    expect(() =>
      trimClip(clips, clip.id, {
        startTrim: createTimePosition(5000),
        endTrim: createTimePosition(5000),
      })
    ).toThrow();
  });

  it("updates clip properties", () => {
    const clip = createClip({
      type: "video",
      assetId,
      startTime: createTimePosition(0),
      duration: createDuration(5000),
    });

    let clips = addClip([], clip);
    clips = updateClip(clips, clip.id, {
      transform: {
        opacity: 0.5,
      },
    });

    expect(clips[0].transform.opacity).toBe(0.5);
    expect(clips[0].transform.scaleX).toBe(1); // unchanged
  });

  it("maintains clip sort order by start time", () => {
    const clip1 = createClip({
      type: "video",
      assetId,
      startTime: createTimePosition(5000),
      duration: createDuration(5000),
    });
    const clip2 = createClip({
      type: "video",
      assetId,
      startTime: createTimePosition(0),
      duration: createDuration(3000),
    });
    const clip3 = createClip({
      type: "video",
      assetId,
      startTime: createTimePosition(10000),
      duration: createDuration(2000),
    });

    let clips = addClip([], clip1);
    clips = addClip(clips, clip2);
    clips = addClip(clips, clip3);

    expect(clips[0].startTime).toBe(0);
    expect(clips[1].startTime).toBe(5000);
    expect(clips[2].startTime).toBe(10000);
  });

  it("detects overlapping clips", () => {
    const clip1 = createClip({
      type: "video",
      assetId,
      startTime: createTimePosition(0),
      duration: createDuration(5000),
    });
    const clip2 = createClip({
      type: "video",
      assetId,
      startTime: createTimePosition(3000),
      duration: createDuration(5000),
    });
    const clip3 = createClip({
      type: "video",
      assetId,
      startTime: createTimePosition(10000),
      duration: createDuration(2000),
    });

    let clips = addClip([], clip1);
    clips = addClip(clips, clip2);
    clips = addClip(clips, clip3);

    const overlaps = detectOverlaps(clips);

    expect(overlaps).toHaveLength(1);
    expect(overlaps[0]).toContain(clip1.id);
    expect(overlaps[0]).toContain(clip2.id);
  });

  it("detects no overlaps for adjacent clips", () => {
    const clip1 = createClip({
      type: "video",
      assetId,
      startTime: createTimePosition(0),
      duration: createDuration(5000),
    });
    const clip2 = createClip({
      type: "video",
      assetId,
      startTime: createTimePosition(5000),
      duration: createDuration(5000),
    });

    let clips = addClip([], clip1);
    clips = addClip(clips, clip2);

    const overlaps = detectOverlaps(clips);

    expect(overlaps).toHaveLength(0);
  });
});

describe("Integration Tests", () => {
  it("builds a complete timeline with multiple tracks and clips", () => {
    const timeline = createTimeline({
      name: "Video Project",
      duration: createDuration(30000),
    });

    // Add tracks
    const videoTrack = createTrack({ type: "video", index: 0 });
    const audioTrack = createTrack({ type: "audio", index: 1 });

    let tracks = addTrack(timeline.tracks, videoTrack);
    tracks = addTrack(tracks, audioTrack);

    // Add clips to video track
    const videoClip1 = createClip({
      type: "video",
      assetId: "video-1",
      startTime: createTimePosition(0),
      duration: createDuration(5000),
    });
    const videoClip2 = createClip({
      type: "video",
      assetId: "video-2",
      startTime: createTimePosition(5000),
      duration: createDuration(5000),
    });

    let videoClips = addClip([], videoClip1);
    videoClips = addClip(videoClips, videoClip2);

    // Add audio clip
    const audioClip = createClip({
      type: "audio",
      assetId: "audio-1",
      startTime: createTimePosition(0),
      duration: createDuration(10000),
    });

    const audioClips = addClip([], audioClip);

    // Update tracks with clips
    tracks = updateTrack(tracks, videoTrack.id, { clips: videoClips });
    tracks = updateTrack(tracks, audioTrack.id, { clips: audioClips });

    expect(tracks).toHaveLength(2);
    expect(tracks[0].clips).toHaveLength(2);
    expect(tracks[1].clips).toHaveLength(1);
  });

  it("performs complex clip editing workflow", () => {
    const clip = createClip({
      type: "video",
      assetId: "video-1",
      startTime: createTimePosition(0),
      duration: createDuration(30000),
    });

    let clips = addClip([], clip);

    // Split at 10 seconds
    clips = splitClip(clips, clip.id, createTimePosition(10000));
    expect(clips).toHaveLength(2);

    // Trim first part from end
    clips = trimClip(clips, clips[0].id, {
      endTrim: createTimePosition(2000),
    });
    expect(clips[0].duration).toBe(8000);

    // Move second part
    clips = moveClip(clips, clips[1].id, createTimePosition(15000));
    expect(clips[1].startTime).toBe(15000);

    // Remove first part
    clips = removeClip(clips, clips[0].id);
    expect(clips).toHaveLength(1);
    expect(clips[0].startTime).toBe(15000);
  });

  it("ensures immutability throughout operations", () => {
    const originalClip = createClip({
      type: "video",
      assetId: "video-1",
      startTime: createTimePosition(0),
      duration: createDuration(10000),
    });

    const clips1 = addClip([], originalClip);
    const clips2 = moveClip(clips1, originalClip.id, createTimePosition(5000));
    const clips3 = trimClip(clips2, originalClip.id, {
      startTrim: createTimePosition(1000),
    });

    // Verify original clip is unchanged
    expect(originalClip.startTime).toBe(0);
    expect(originalClip.duration).toBe(10000);
    expect(originalClip.offset).toBe(0);

    // Verify intermediate array is unchanged
    expect(clips1[0].startTime).toBe(0);
    expect(clips1[0].duration).toBe(10000);

    // Verify final array has changes
    expect(clips3[0].startTime).toBe(6000);
    expect(clips3[0].duration).toBe(9000);
  });
});

describe("Track-Level Clip Operations", () => {
  const assetId = "asset-1";

  it("adds a clip to a track", () => {
    const track = createTrack({ type: "video", index: 0 });
    const clip = createClip({
      type: "video",
      assetId,
      startTime: createTimePosition(0),
      duration: createDuration(5000),
    });

    const updated = addClipToTrack(track, clip);

    expect(updated.id).toBe(track.id);
    expect(updated.clips).toHaveLength(1);
    expect(updated.clips[0].id).toBe(clip.id);
  });

  it("removes a clip from a track", () => {
    const track = createTrack({ type: "video", index: 0 });
    const clip = createClip({
      type: "video",
      assetId,
      startTime: createTimePosition(0),
      duration: createDuration(5000),
    });

    let updated = addClipToTrack(track, clip);
    updated = removeClipFromTrack(updated, clip.id);

    expect(updated.clips).toHaveLength(0);
  });

  it("moves a clip within a track", () => {
    const track = createTrack({ type: "video", index: 0 });
    const clip = createClip({
      type: "video",
      assetId,
      startTime: createTimePosition(0),
      duration: createDuration(5000),
    });

    let updated = addClipToTrack(track, clip);
    updated = moveClipInTrack(updated, clip.id, createTimePosition(10000));

    expect(updated.clips[0].startTime).toBe(10000);
  });

  it("throws when modifying a locked track", () => {
    const track = createTrack({ type: "video", index: 0 });
    const clip = createClip({
      type: "video",
      assetId,
      startTime: createTimePosition(0),
      duration: createDuration(5000),
    });

    const lockedTrack = { ...track, locked: true };

    expect(() => addClipToTrack(lockedTrack, clip)).toThrow();
    expect(() => removeClipFromTrack(lockedTrack, "any-id")).toThrow();
    expect(() =>
      moveClipInTrack(lockedTrack, "any-id", createTimePosition(1000))
    ).toThrow();
  });
});

describe("Timeline-Level Clip Operations", () => {
  const assetId = "asset-1";

  function createTestTimeline(): Timeline {
    const timeline = createTimeline({
      name: "Test",
      duration: createDuration(60000),
    });
    const track = createTrack({ type: "video", index: 0 });
    const tracks = addTrack(timeline.tracks, track);
    return { ...timeline, tracks };
  }

  it("adds a clip to a timeline track", () => {
    const timeline = createTestTimeline();
    const clip = createClip({
      type: "video",
      assetId,
      startTime: createTimePosition(0),
      duration: createDuration(5000),
    });

    const updated = addClipToTimeline(timeline, timeline.tracks[0].id, clip);

    expect(updated.tracks[0].clips).toHaveLength(1);
    expect(updated.updatedAt).toBeGreaterThanOrEqual(timeline.updatedAt);
  });

  it("removes a clip from a timeline track", () => {
    const timeline = createTestTimeline();
    const clip = createClip({
      type: "video",
      assetId,
      startTime: createTimePosition(0),
      duration: createDuration(5000),
    });

    let updated = addClipToTimeline(timeline, timeline.tracks[0].id, clip);
    updated = removeClipFromTimeline(updated, updated.tracks[0].id, clip.id);

    expect(updated.tracks[0].clips).toHaveLength(0);
  });

  it("moves a clip within a timeline track", () => {
    const timeline = createTestTimeline();
    const clip = createClip({
      type: "video",
      assetId,
      startTime: createTimePosition(0),
      duration: createDuration(5000),
    });

    let updated = addClipToTimeline(timeline, timeline.tracks[0].id, clip);
    updated = moveClipInTimeline(
      updated,
      updated.tracks[0].id,
      clip.id,
      createTimePosition(10000)
    );

    expect(updated.tracks[0].clips[0].startTime).toBe(10000);
  });

  it("throws when track is not found in timeline", () => {
    const timeline = createTestTimeline();
    const clip = createClip({
      type: "video",
      assetId,
      startTime: createTimePosition(0),
      duration: createDuration(5000),
    });

    expect(() => addClipToTimeline(timeline, "missing-track", clip)).toThrow();
    expect(() =>
      removeClipFromTimeline(timeline, "missing-track", "any-id")
    ).toThrow();
    expect(() =>
      moveClipInTimeline(
        timeline,
        "missing-track",
        "any-id",
        createTimePosition(1000)
      )
    ).toThrow();
  });
});
