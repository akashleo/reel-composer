import {
  createTimeline,
  createTrack,
  addTrack,
  createClip,
  addClip,
  splitClip,
  moveClip,
  trimClip,
  updateTrack,
  createTimePosition,
  createDuration,
} from "@reel-composer/timeline-engine";
import type { Timeline, Track } from "@reel-composer/shared-types";

// ============================================================================
// UTILITIES - Pretty Printing
// ============================================================================

const COLORS = {
  reset: "\x1b[0m",
  bright: "\x1b[1m",
  dim: "\x1b[2m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  magenta: "\x1b[35m",
  cyan: "\x1b[36m",
};

function heading(text: string, level: 1 | 2 | 3 = 1): void {
  const char = level === 1 ? "=" : level === 2 ? "-" : "•";
  const length = level === 1 ? 80 : 60;
  const line = char.repeat(length);

  console.log(`\n${COLORS.bright}${COLORS.cyan}${line}${COLORS.reset}`);
  console.log(`${COLORS.bright}${COLORS.cyan}${text}${COLORS.reset}`);
  console.log(`${COLORS.bright}${COLORS.cyan}${line}${COLORS.reset}\n`);
}

function section(text: string): void {
  console.log(
    `\n${COLORS.bright}${COLORS.yellow}► ${text}${COLORS.reset}\n`
  );
}

function success(text: string): void {
  console.log(`${COLORS.green}✓${COLORS.reset} ${text}`);
}

function info(text: string): void {
  console.log(`${COLORS.blue}ℹ${COLORS.reset} ${text}`);
}

function timeline(text: string): void {
  console.log(`${COLORS.dim}${text}${COLORS.reset}`);
}

function showTimelineState(timelineData: Timeline): void {
  console.log();
  section("TIMELINE STATE");

  info(`Timeline: ${COLORS.bright}"${timelineData.name}"${COLORS.reset}`);
  timeline(`  ID: ${timelineData.id}`);
  timeline(`  Duration: ${timelineData.duration}ms`);
  timeline(`  Resolution: ${timelineData.width}x${timelineData.height}@${timelineData.frameRate}fps`);

  console.log();
  info(`Tracks: ${COLORS.bright}${timelineData.tracks.length}${COLORS.reset}`);

  timelineData.tracks.forEach((track) => {
    const visibility = track.hidden ? "🙈" : "👁";
    const lockIcon = track.locked ? "🔒" : "🔓";
    console.log(
      `  ${visibility} ${lockIcon} [${track.index}] ${COLORS.bright}${track.name}${COLORS.reset} (${track.type})`
    );
    timeline(`    ID: ${track.id} | Volume: ${(track.volume * 100).toFixed(0)}%`);

    if (track.clips.length === 0) {
      timeline("    └─ (no clips)");
    } else {
      track.clips.forEach((clip, idx) => {
        const isLast = idx === track.clips.length - 1;
        const connector = isLast ? "└─" : "├─";
        const end = clip.startTime + clip.duration;
        console.log(
          `    ${connector} ${COLORS.magenta}${clip.type}${COLORS.reset} | ${clip.startTime}ms-${end}ms (${clip.duration}ms)`
        );
        timeline(
          `       ID: ${clip.id} | Asset: ${clip.assetId} | Offset: ${clip.offset}ms`
        );
        if (clip.transform.opacity !== 1) {
          timeline(`       Opacity: ${(clip.transform.opacity * 100).toFixed(0)}%`);
        }
      });
    }
  });

  console.log();
}

// ============================================================================
// PLAYGROUND - Timeline Engine Demonstrations
// ============================================================================

function main(): void {
  heading("REEL COMPOSER - Timeline Engine Playground", 1);
  info("This playground demonstrates the timeline engine with pure functions");
  info("Every operation returns new state without mutating the original");

  // ========================================================================
  // 1. CREATE TIMELINE
  // ========================================================================

  section("1. CREATE TIMELINE");

  const timeline1 = createTimeline({
    name: "My Video Project",
    duration: createDuration(120000), // 2 minutes
    frameRate: 30,
    width: 1920,
    height: 1080,
  });

  success("Created timeline");
  showTimelineState(timeline1);

  // ========================================================================
  // 2. CREATE AND ADD TRACKS
  // ========================================================================

  section("2. CREATE AND ADD TRACKS");

  const videoTrack = createTrack({
    type: "video",
    name: "Main Video",
    index: 0,
  });
  success(`Created video track: "${videoTrack.name}"`);

  let timeline2 = {
    ...timeline1,
    tracks: addTrack(timeline1.tracks, videoTrack),
  };
  showTimelineState(timeline2);

  // Add audio track
  const audioTrack = createTrack({
    type: "audio",
    name: "Background Music",
    index: 1,
    volume: 0.8,
  });
  success(`Created audio track: "${audioTrack.name}"`);

  let timeline3 = {
    ...timeline2,
    tracks: addTrack(timeline2.tracks, audioTrack),
  };
  showTimelineState(timeline3);

  // ========================================================================
  // 3. CREATE AND ADD CLIPS
  // ========================================================================

  section("3. CREATE AND ADD CLIPS");

  // Create video clip 1
  const videoClip1 = createClip({
    type: "video",
    assetId: "intro-footage",
    startTime: createTimePosition(0),
    duration: createDuration(5000), // 5 seconds
  });
  success(
    `Created video clip 1: "${videoClip1.assetId}" (0ms - 5000ms)`
  );

  let videoClips = addClip([], videoClip1);
  let timeline4 = {
    ...timeline3,
    tracks: updateTrack(timeline3.tracks, videoTrack.id, { clips: videoClips }),
  };
  showTimelineState(timeline4);

  // Create video clip 2
  const videoClip2 = createClip({
    type: "video",
    assetId: "main-scene",
    startTime: createTimePosition(5000),
    duration: createDuration(60000), // 60 seconds
  });
  success(
    `Created video clip 2: "${videoClip2.assetId}" (5000ms - 65000ms)`
  );

  videoClips = addClip(videoClips, videoClip2);
  let timeline5 = {
    ...timeline4,
    tracks: updateTrack(timeline4.tracks, videoTrack.id, { clips: videoClips }),
  };
  showTimelineState(timeline5);

  // Create audio clip
  const audioClip = createClip({
    type: "audio",
    assetId: "background-music",
    startTime: createTimePosition(0),
    duration: createDuration(70000), // 70 seconds
    transform: {
      scaleX: 1,
      scaleY: 1,
      rotation: 0,
      translateX: 0,
      translateY: 0,
      opacity: 1,
    },
  });
  success(
    `Created audio clip: "${audioClip.assetId}" (0ms - 70000ms)`
  );

  let audioClips = addClip([], audioClip);
  let timeline6 = {
    ...timeline5,
    tracks: updateTrack(timeline5.tracks, audioTrack.id, { clips: audioClips }),
  };
  showTimelineState(timeline6);

  // ========================================================================
  // 4. SPLIT CLIPS
  // ========================================================================

  section("4. SPLIT CLIPS");

  info(`Splitting video clip 2 at 32500ms (middle)`);
  videoClips = splitClip(videoClips, videoClip2.id, createTimePosition(32500));

  let timeline7 = {
    ...timeline6,
    tracks: updateTrack(timeline6.tracks, videoTrack.id, { clips: videoClips }),
  };
  success(`Split successful`);
  showTimelineState(timeline7);

  // Show details of split operation
  console.log();
  section("SPLIT DETAILS");
  info(`Original clip: 5000ms - 65000ms (duration: 60000ms)`);
  const splitClip1 = videoClips.find((c) => c.assetId === "main-scene" && c.startTime === 5000);
  const splitClip2 = videoClips.find((c) => c.assetId === "main-scene" && c.startTime === 32500);
  if (splitClip1) {
    timeline(`  Part 1: ${splitClip1.startTime}ms - ${splitClip1.startTime + splitClip1.duration}ms (${splitClip1.duration}ms)`);
  }
  if (splitClip2) {
    timeline(`  Part 2: ${splitClip2.startTime}ms - ${splitClip2.startTime + splitClip2.duration}ms (${splitClip2.duration}ms)`);
  }
  console.log();

  // ========================================================================
  // 5. MOVE CLIPS
  // ========================================================================

  section("5. MOVE CLIPS");

  info(`Moving video clip 1 from 0ms to 65000ms`);
  videoClips = moveClip(videoClips, videoClip1.id, createTimePosition(65000));

  let timeline8 = {
    ...timeline7,
    tracks: updateTrack(timeline7.tracks, videoTrack.id, { clips: videoClips }),
  };
  success(`Moved clip successfully`);
  showTimelineState(timeline8);

  // ========================================================================
  // 6. TRIM CLIPS
  // ========================================================================

  section("6. TRIM CLIPS");

  info(`Trimming the second part of split video clip (remove 2000ms from end)`);
  const secondPart = videoClips.find(
    (c) => c.assetId === "main-scene" && c.startTime === 32500
  );
  if (secondPart) {
    videoClips = trimClip(videoClips, secondPart.id, {
      endTrim: createTimePosition(2000),
    });

    let timeline9 = {
      ...timeline8,
      tracks: updateTrack(timeline8.tracks, videoTrack.id, { clips: videoClips }),
    };
    success(`Trimmed clip successfully`);
    showTimelineState(timeline9);

    // Show trim details
    console.log();
    section("TRIM DETAILS");
    info(`Original duration: ${secondPart.duration}ms`);
    const trimmedClip = videoClips.find(
      (c) => c.assetId === "main-scene" && c.startTime === 32500
    );
    if (trimmedClip) {
      timeline(`  After trim: ${trimmedClip.duration}ms`);
      timeline(`  Removed: 2000ms from end`);
    }
    console.log();
  }

  // ========================================================================
  // FINAL STATE
  // ========================================================================

  heading("FINAL TIMELINE STATE", 2);
  const finalTimeline = {
    ...timeline8,
    tracks: updateTrack(timeline8.tracks, videoTrack.id, { clips: videoClips }),
  };
  showTimelineState(finalTimeline);

  // ========================================================================
  // SUMMARY
  // ========================================================================

  section("OPERATION SUMMARY");

  const totalVideoClips = videoClips.length;
  const totalDuration = videoClips.reduce((sum, clip) => sum + clip.duration, 0);
  const audioTotal = audioClips.reduce((sum, clip) => sum + clip.duration, 0);

  info(`Total video clips: ${COLORS.bright}${totalVideoClips}${COLORS.reset}`);
  info(`Total video duration: ${COLORS.bright}${totalDuration}ms${COLORS.reset}`);
  info(`Total audio duration: ${COLORS.bright}${audioTotal}ms${COLORS.reset}`);
  info(`Tracks: ${COLORS.bright}${finalTimeline.tracks.length}${COLORS.reset}`);

  console.log();
  section("KEY TAKEAWAYS");
  timeline(
    "✓ All operations return new state (immutable)"
  );
  timeline("✓ Original state never mutated");
  timeline("✓ Clips automatically sorted by startTime");
  timeline("✓ Type-safe with branded TimePosition and Duration types");
  timeline("✓ Perfect for undo/redo and state management");

  console.log();
  heading("PLAYGROUND COMPLETE", 2);
  success("Timeline engine is working correctly!");
  console.log();
}

// Run the playground
main();
