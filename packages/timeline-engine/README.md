# @reel-composer/timeline-engine

Pure, immutable operations for video timeline composition. Zero mutations, zero side effects.

## Overview

The timeline engine provides functional operations to manipulate video timelines, tracks, and clips. Every operation returns a new object without mutating the original state, making it perfect for undo/redo, state management, and collaborative editing.

## Key Features

✅ **Pure Functions** - All operations are pure with no side effects
✅ **Immutable** - Original state never mutated, new objects always returned
✅ **Type-Safe** - Branded types prevent temporal value mixing
✅ **Fully Tested** - Comprehensive test coverage with Vitest
✅ **Zero Dependencies** - Only depends on @reel-composer/shared-types

## Installation

```bash
pnpm add @reel-composer/timeline-engine
```

## Quick Start

```typescript
import {
  createTimeline,
  createTrack,
  addTrack,
  createClip,
  addClip,
  moveClip,
  splitClip,
  trimClip,
  createTimePosition,
  createDuration,
} from '@reel-composer/timeline-engine';

// Create timeline
const timeline = createTimeline({
  name: 'My Video',
  duration: createDuration(60000),
  frameRate: 30,
  width: 1920,
  height: 1080,
});

// Add tracks
let tracks = [];
const videoTrack = createTrack({ type: 'video', index: 0 });
tracks = addTrack(tracks, videoTrack);

// Add clips
let clips = [];
const clip = createClip({
  type: 'video',
  assetId: 'video-1',
  startTime: createTimePosition(0),
  duration: createDuration(5000),
});
clips = addClip(clips, clip);

// Manipulate
clips = moveClip(clips, clip.id, createTimePosition(10000));
clips = splitClip(clips, clip.id, createTimePosition(12500));
clips = trimClip(clips, clips[0].id, { endTrim: createTimePosition(1000) });
```

## Timeline Operations

### createTimeline(options)

Create a new timeline.

```typescript
const timeline = createTimeline({
  name: 'My Project',
  duration: createDuration(120000),
  frameRate: 30,        // optional, default: 30
  width: 1920,          // optional, default: 1920
  height: 1080,         // optional, default: 1080
});
```

### updateTimeline(timeline, updates)

Update timeline properties without mutating.

```typescript
const updated = updateTimeline(timeline, {
  name: 'Updated Project',
  frameRate: 60,
});
```

### extendTimelineDuration(timeline, newDuration)

Change timeline duration.

```typescript
const extended = extendTimelineDuration(timeline, createDuration(300000));
```

## Track Operations

### createTrack(options)

Create a new track.

```typescript
const track = createTrack({
  type: 'video',                    // 'video' | 'audio' | 'overlay' | 'text'
  name: 'Main Video',               // optional
  index: 0,                         // required
  volume: 1,                        // optional, default: 1
});
```

### addTrack(tracks, track)

Add track to timeline. Returns new array.

```typescript
let tracks = [];
tracks = addTrack(tracks, videoTrack);
tracks = addTrack(tracks, audioTrack);
```

### removeTrack(tracks, trackId)

Remove track. Returns new array without track.

```typescript
const tracks = removeTrack(timeline.tracks, trackId);
```

### moveTrack(tracks, trackId, newIndex)

Reorder track. Returns new array with updated indices.

```typescript
const tracks = moveTrack(timeline.tracks, trackId, 2);
```

### updateTrack(tracks, trackId, updates)

Update track properties. Returns new array.

```typescript
const tracks = updateTrack(timeline.tracks, trackId, {
  name: 'New Name',
  hidden: false,
});
```

### toggleTrackVisibility(tracks, trackId)

Hide/show track. Returns new array.

```typescript
const tracks = toggleTrackVisibility(timeline.tracks, trackId);
```

### toggleTrackLock(tracks, trackId)

Lock/unlock track to prevent editing. Returns new array.

```typescript
const tracks = toggleTrackLock(timeline.tracks, trackId);
```

### setTrackVolume(tracks, trackId, volume)

Set track volume (0-1). Returns new array.

```typescript
const tracks = setTrackVolume(timeline.tracks, trackId, 0.8);
```

## Clip Operations

### createClip(options)

Create a new clip.

```typescript
const clip = createClip({
  type: 'video',                    // Required
  assetId: 'video-1',               // Required
  startTime: createTimePosition(0), // Required
  duration: createDuration(5000),   // Required
  offset: createTimePosition(0),    // optional, default: 0
  transform: { opacity: 0.8 },      // optional, merged with defaults
  content: { text: 'Title' },       // optional
});
```

### addClip(clips, clip)

Add clip to track. Returns sorted array.

```typescript
let clips = [];
clips = addClip(clips, videoClip);
clips = addClip(clips, audioClip);
// Clips automatically sorted by startTime
```

### removeClip(clips, clipId)

Remove clip. Returns new array.

```typescript
const clips = removeClip(track.clips, clipId);
```

### moveClip(clips, clipId, newStartTime)

Move clip to new start time. Returns sorted array.

```typescript
const clips = moveClip(track.clips, clipId, createTimePosition(10000));
```

### splitClip(clips, clipId, splitTime)

Split clip at time. Returns array with two clips.

```typescript
let clips = addClip([], createClip({
  type: 'video',
  assetId: 'video-1',
  startTime: createTimePosition(0),
  duration: createDuration(10000),
}));

clips = splitClip(clips, clips[0].id, createTimePosition(5000));
// Now: clips[0] is 0-5000, clips[1] is 5000-10000
```

### trimClip(clips, clipId, options)

Trim clip from start and/or end. Returns updated array.

```typescript
// Trim 1 second from start, 2 seconds from end
const clips = trimClip(track.clips, clipId, {
  startTrim: createTimePosition(1000),
  endTrim: createTimePosition(2000),
});
```

### updateClip(clips, clipId, updates)

Update clip properties. Returns new array.

```typescript
const clips = updateClip(track.clips, clipId, {
  transform: { opacity: 0.5 },
  content: { text: 'New Text' },
});
```

### detectOverlaps(clips)

Find temporally overlapping clips.

```typescript
const overlaps = detectOverlaps(track.clips);
// Returns: [['clip-1', 'clip-2'], ['clip-3', 'clip-4']]
```

## Complex Workflow Example

```typescript
import {
  createTimeline,
  createTrack,
  addTrack,
  createClip,
  addClip,
  removeClip,
  moveClip,
  splitClip,
  trimClip,
  updateClip,
  setTrackVolume,
  toggleTrackVisibility,
  createTimePosition,
  createDuration,
} from '@reel-composer/timeline-engine';

// Build timeline
let timeline = createTimeline({
  name: 'Editing Project',
  duration: createDuration(120000),
});

// Add video track
let videoTrack = createTrack({ type: 'video', index: 0 });
let tracks = addTrack(timeline.tracks, videoTrack);

// Add clips
let clip1 = createClip({
  type: 'video',
  assetId: 'intro',
  startTime: createTimePosition(0),
  duration: createDuration(5000),
});

let clip2 = createClip({
  type: 'video',
  assetId: 'main',
  startTime: createTimePosition(5000),
  duration: createDuration(100000),
});

let clips = [];
clips = addClip(clips, clip1);
clips = addClip(clips, clip2);

// Edit: Split clip2 at 50 seconds for a cut
clips = splitClip(clips, clip2.id, createTimePosition(55000));

// Edit: Trim 1 second from end of clip2.1
clips = trimClip(clips, clips[1].id, {
  endTrim: createTimePosition(1000),
});

// Edit: Add audio track
let audioTrack = createTrack({
  type: 'audio',
  name: 'Soundtrack',
  index: 1,
  volume: 0.8,
});
tracks = addTrack(tracks, audioTrack);

// Edit: Reduce video track volume
tracks = setTrackVolume(tracks, videoTrack.id, 0.3);

// Result
const finalTimeline = {
  ...timeline,
  tracks: [
    { ...videoTrack, clips },
    audioTrack,
  ],
};
```

## Testing

Comprehensive test suite covers:
- All timeline operations
- All track operations  
- All clip operations
- Error cases
- Overlap detection
- Complex workflows
- Immutability verification

Run tests:

```bash
# Run all tests
pnpm test

# Run with UI
pnpm test:ui

# Watch mode
pnpm test --watch
```

## Performance Notes

1. **Pure Functions Cost**: Returning new objects uses more memory but enables safe state management
2. **Clip Sorting**: O(n log n) on every addClip, moveClip
3. **Overlap Detection**: O(n²) - optimize with interval trees for 1000+ clips
4. **Immutability Pattern**: Use in state management layer, not for real-time rendering

## Architecture

```
createTimeline()
    ↓
createTrack() → addTrack()
    ↓
createClip() → addClip()
    ↓
[moveClip | splitClip | trimClip | updateClip | removeClip]
```

All functions are pure and return new objects.

## Error Handling

Functions throw descriptive errors for invalid operations:

```typescript
try {
  // Split outside clip bounds
  splitClip(clips, clipId, createTimePosition(1000));
} catch (e) {
  console.error(e.message);
  // "Split time 1000 is outside clip bounds [5000, 15000)"
}

try {
  // Invalid track index
  moveTrack(tracks, trackId, 100);
} catch (e) {
  console.error(e.message);
  // "Invalid track index 100. Must be between 0 and 2"
}
```

## Development

```bash
# Build
pnpm build

# Watch
pnpm dev

# Type check
pnpm type-check

# Lint
pnpm lint
```

## License

MIT
