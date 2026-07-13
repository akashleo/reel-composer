# @reel-composer/playground

CLI sandbox for testing and validating the timeline engine before building the UI.

## Overview

This package provides an interactive playground demonstrating all core timeline engine operations. It's perfect for:

- **Understanding the API** - See all operations in action
- **Validating behavior** - Test state changes and immutability
- **Debugging** - Print detailed state after each operation
- **Learning** - Example workflows using pure functions

## Quick Start

```bash
# Run the playground
pnpm playground

# Watch mode (rerun on file changes)
pnpm playground:watch
```

## What It Demonstrates

### 1. Create Timeline
Creates a 2-minute 1920x1080 timeline at 30fps.

**State**: Empty timeline with no tracks or clips.

### 2. Create and Add Tracks
Adds two tracks:
- Video track ("Main Video")
- Audio track ("Background Music") with 80% volume

**State**: Timeline with 2 empty tracks.

### 3. Create and Add Clips
Adds clips to each track:
- Video clip 1: 5 seconds (0-5000ms)
- Video clip 2: 60 seconds (5000-65000ms)
- Audio clip: 70 seconds (0-70000ms)

**State**: Tracks populated with clips (auto-sorted by startTime).

### 4. Split Clips
Splits video clip 2 at the 32.5-second mark:
- Part 1: 5000-32500ms (27500ms)
- Part 2: 32500-65000ms (32500ms)

**State**: Video track now has 3 clips instead of 2.

### 5. Move Clips
Moves video clip 1 from 0ms to 65000ms, placing it after all other clips.

**State**: Clips reordered (automatically sorted by startTime).

### 6. Trim Clips
Trims the second part of the split clip by removing 2000ms from the end:
- Original: 32500-65000ms (32500ms duration)
- After trim: 32500-63000ms (30500ms duration)

**State**: Clip duration and offset adjusted.

## Output Format

The playground prints detailed state information after each operation:

```
════════════════════════════════════════════════════════════════════════════════
► 2. CREATE AND ADD TRACKS

✓ Created video track: "Main Video"

► TIMELINE STATE

ℹ Timeline: "My Video Project"
  ID: 1719251234567-a1b2c3d4e
  Duration: 120000ms
  Resolution: 1920x1080@30fps

ℹ Tracks: 1
  👁 🔓 [0] Main Video (video)
    ID: 1719251234568-b2c3d4e5f | Volume: 100%
    └─ (no clips)
```

## Key Features

### Immutability Demonstration
Every operation returns new state without mutating the original. This is crucial for:
- Undo/redo systems
- Time-travel debugging
- Concurrent operations
- State management

### Pure Functions
All operations are pure - same inputs always produce the same outputs. No side effects, no I/O.

### Type Safety
Uses branded types (`TimePosition`, `Duration`) to prevent temporal value mixing at compile time.

### Automatic Sorting
Clips are automatically sorted by `startTime` after each operation, maintaining timeline consistency.

## Example Workflow

Here's a simplified version of what the playground does:

```typescript
import {
  createTimeline,
  createTrack,
  addTrack,
  createClip,
  addClip,
  splitClip,
  moveClip,
  trimClip,
  createTimePosition,
  createDuration,
} from "@reel-composer/timeline-engine";

// Create timeline
const timeline = createTimeline({
  name: "My Project",
  duration: createDuration(120000),
});

// Add video track
const videoTrack = createTrack({ type: "video", index: 0 });
let tracks = addTrack(timeline.tracks, videoTrack);

// Create clip
const clip = createClip({
  type: "video",
  assetId: "scene-1",
  startTime: createTimePosition(0),
  duration: createDuration(10000),
});

// Add clip to track
let videoClips = addClip([], clip);

// Perform operations (all return new state)
videoClips = moveClip(videoClips, clip.id, createTimePosition(5000));
videoClips = splitClip(videoClips, clip.id, createTimePosition(7500));
videoClips = trimClip(videoClips, videoClips[0].id, { 
  endTrim: createTimePosition(1000) 
});

// Original clip is unchanged
console.log(clip.startTime); // Still 0
console.log(videoClips[0].startTime); // 5000
```

## State Printing

The playground provides a visual representation of the timeline state:

```
ℹ Tracks: 2
  👁 🔓 [0] Main Video (video)
    ID: track-123 | Volume: 100%
    ├─ video | 0ms-5000ms (5000ms)
    │   ID: clip-1 | Asset: intro-footage | Offset: 0ms
    └─ video | 5000ms-65000ms (60000ms)
        ID: clip-2 | Asset: main-scene | Offset: 0ms

  👁 🔓 [1] Background Music (audio)
    ID: track-456 | Volume: 80%
    └─ audio | 0ms-70000ms (70000ms)
        ID: clip-3 | Asset: background-music | Offset: 0ms
```

## Development

```bash
# Type check
pnpm -r type-check

# Run with debugging
node --inspect-brk node_modules/.bin/tsx src/main.ts
```

## Why This Matters

Before building the UI layer, you need to validate that:

1. ✅ All operations work correctly
2. ✅ State updates are immutable
3. ✅ Clips remain sorted by startTime
4. ✅ Offset calculations are correct (for trimming)
5. ✅ Split operations create valid clips
6. ✅ Error handling works

This playground demonstrates all of these.

## Next Steps

Once the playground validates correctly:

1. **State Management** - Build Zustand store wrapping these operations
2. **React Components** - Create UI components for timeline visualization
3. **Electron App** - Wrap in Electron for desktop distribution
4. **Export Pipeline** - Integrate rendering with FFmpeg

## Architecture

The playground follows the same architecture as the timeline engine:

```
Timeline Engine (Pure Functions)
    ↓
Playground Demo (CLI Sandbox)
    ↓
Console Output (Visual State)
```

Each operation is independent and returns new state, making it easy to understand data flow and validate correctness.

---

For complete timeline engine documentation, see [../timeline-engine/README.md](../timeline-engine/README.md).
