import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import {
  Project,
  createTimePosition,
  createDuration,
} from "@reel-composer/shared-types";
import {
  createTimeline,
  createTrack,
  addTrack,
  createClip,
  addClip,
} from "@reel-composer/timeline-engine";
import {
  serializeProject,
  deserializeProject,
  saveProjectToFile,
  loadProjectFromFile,
} from "../project";

function createSampleProject(): Project {
  const timeline = createTimeline({
    name: "Sample Project",
    duration: createDuration(30000),
    frameRate: 30,
    width: 1920,
    height: 1080,
  });

  const track = createTrack({ type: "video", index: 0 });
  const tracks = addTrack(timeline.tracks, track);

  const clip = createClip({
    type: "video",
    assetId: "asset-1",
    startTime: createTimePosition(0),
    duration: createDuration(5000),
  });
  const clips = addClip([], clip);

  const timelineWithClips = {
    ...timeline,
    tracks: tracks.map((t) => (t.id === track.id ? { ...t, clips } : t)),
  };

  return {
    id: "project-1",
    name: "Test Project",
    description: "A test project",
    timeline: timelineWithClips,
    settings: {
      fps: 30,
      width: 1920,
      height: 1080,
      audioChannels: 2,
      audioSampleRate: 48000,
    },
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

describe("Project Serialization", () => {
  it("serializes a project to JSON", () => {
    const project = createSampleProject();
    const json = serializeProject(project);

    expect(typeof json).toBe("string");
    expect(json).toContain("Test Project");
    expect(JSON.parse(json).id).toBe(project.id);
  });

  it("deserializes a valid project JSON", () => {
    const project = createSampleProject();
    const json = serializeProject(project);
    const restored = deserializeProject(json);

    expect(restored.id).toBe(project.id);
    expect(restored.name).toBe(project.name);
    expect(restored.timeline.name).toBe(project.timeline.name);
    expect(restored.timeline.tracks).toHaveLength(1);
    expect(restored.timeline.tracks[0].clips).toHaveLength(1);
    expect(restored.timeline.tracks[0].clips[0].startTime).toBe(0);
    expect(restored.timeline.tracks[0].clips[0].duration).toBe(5000);
  });

  it("throws on invalid JSON", () => {
    expect(() => deserializeProject("not json")).toThrow();
  });

  it("throws on project with missing required fields", () => {
    const invalid = JSON.stringify({ name: "Incomplete" });
    expect(() => deserializeProject(invalid)).toThrow("Invalid project data");
  });

  it("throws on project with invalid data types", () => {
    const invalid = JSON.stringify({
      id: "project-1",
      name: "Test",
      timeline: {
        id: "timeline-1",
        name: "Timeline",
        duration: -100,
        frameRate: 30,
        width: 1920,
        height: 1080,
        tracks: [],
        assets: [],
        createdAt: 0,
        updatedAt: 0,
      },
      settings: {
        fps: 30,
        width: 1920,
        height: 1080,
        audioChannels: 2,
        audioSampleRate: 48000,
      },
      createdAt: 0,
      updatedAt: 0,
    });

    expect(() => deserializeProject(invalid)).toThrow("Invalid project data");
  });
});

describe("Project File I/O", () => {
  let tempDir: string;

  beforeEach(async () => {
    tempDir = await mkdtemp(join(tmpdir(), "reel-composer-"));
  });

  afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  it("saves and loads a project from a file", async () => {
    const project = createSampleProject();
    const filePath = join(tempDir, "project.json");

    await saveProjectToFile(project, filePath);
    const loaded = await loadProjectFromFile(filePath);

    expect(loaded.id).toBe(project.id);
    expect(loaded.timeline.tracks[0].clips).toHaveLength(1);
  });

  it("throws when loading a missing file", async () => {
    const filePath = join(tempDir, "missing.json");
    await expect(loadProjectFromFile(filePath)).rejects.toThrow();
  });

  it("throws when loading an invalid project file", async () => {
    const filePath = join(tempDir, "invalid.json");
    await writeFile(filePath, JSON.stringify({ foo: "bar" }), "utf-8");

    await expect(loadProjectFromFile(filePath)).rejects.toThrow(
      "Invalid project data"
    );
  });
});
