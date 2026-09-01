# Developer Quick Reference

Fast reference for the Reel Composer timeline engine API.

## Timeline Operations

```typescript
import {
  createTimeline,
  updateTimeline,
  extendTimelineDuration,
  createTimePosition,
  createDuration,
} from '@reel-composer/timeline-engine';

// Create new timeline
const timeline = createTimeline({
  name: 'My Project',
  duration: createDuration(60000),
  frameRate: 30,
  width: 1920,
  height: 1080,
});

// Update properties
const updated = updateTimeline(timeline, { name: 'Updated' });

// Change duration
const extended = extendTimelineDuration(timeline, createDuration(120000));
```

## Track Operations

```typescript
import {
  createTrack,
  addTrack,
  removeTrack,
  moveTrack,
  updateTrack,
  toggleTrackVisibility,
  toggleTrackLock,
  setTrackVolume,
} from '@reel-composer/timeline-engine';

// Create track
const track = createTrack({
  type: 'video', // or 'audio', 'overlay', 'text'
  name: 'Main Video',
  index: 0,
});

// Add track
let tracks = addTrack(timeline.tracks, track);

// Remove track
tracks = removeTrack(tracks, trackId);

// Move track to index 2
tracks = moveTrack(tracks, trackId, 2);

// Update track
tracks = updateTrack(tracks, trackId, { name: 'New Name' });

// Toggle visibility (hide/show)
tracks = toggleTrackVisibility(tracks, trackId);

// Toggle lock (prevent editing)
tracks = toggleTrackLock(tracks, trackId);

// Set volume (0-1)
tracks = setTrackVolume(tracks, trackId, 0.8);
```

## Clip Operations

```typescript
import {
  createClip,
  addClip,
  removeClip,
  moveClip,
  splitClip,
  trimClip,
  updateClip,
  detectOverlaps,
  createTimePosition,
  createDuration,
} from '@reel-composer/timeline-engine';

// Create clip
const clip = createClip({
  type: 'video',
  assetId: 'video-1',
  startTime: createTimePosition(0),
  duration: createDuration(5000),
  transform: { opacity: 1, scaleX: 1 },
});

// Add clip to track
let clips = addClip([], clip);

// Remove clip
clips = removeClip(clips, clipId);

// Move clip to new time
clips = moveClip(clips, clipId, createTimePosition(10000));

// Split clip at 5 seconds
clips = splitClip(clips, clipId, createTimePosition(5000));

// Trim clip
// - startTrim: remove from beginning
// - endTrim: remove from end
clips = trimClip(clips, clipId, {
  startTrim: createTimePosition(1000),
  endTrim: createTimePosition(500),
});

// Update clip properties
clips = updateClip(clips, clipId, {
  transform: { opacity: 0.5 },
});

// Find overlapping clips
const overlaps = detectOverlaps(clips);
```

## Complete Example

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

// 1. Create timeline (60 seconds, 1920x1080)
const timeline = createTimeline({
  name: 'Video Project',
  duration: createDuration(60000),
  frameRate: 30,
  width: 1920,
  height: 1080,
});

// 2. Create video track
const videoTrack = createTrack({ type: 'video', index: 0 });
let tracks = addTrack(timeline.tracks, videoTrack);

// 3. Create clips
const clip1 = createClip({
  type: 'video',
  assetId: 'intro',
  startTime: createTimePosition(0),
  duration: createDuration(5000),
});

const clip2 = createClip({
  type: 'video',
  assetId: 'main',
  startTime: createTimePosition(5000),
  duration: createDuration(45000),
});

// 4. Add clips
let clips = addClip([], clip1);
clips = addClip(clips, clip2);

// 5. Edit: Split main clip at 25 seconds
clips = splitClip(clips, clip2.id, createTimePosition(30000));

// 6. Edit: Trim the split clip
clips = trimClip(clips, clips[2].id, {
  endTrim: createTimePosition(1000),
});

// 7. Result
const project = {
  ...timeline,
  tracks: [{ ...videoTrack, clips }],
};
```

## Project Persistence

```typescript
import {
  serializeProject,
  deserializeProject,
  saveProjectToFile,
  loadProjectFromFile,
} from '@reel-composer/state';

// Serialize to JSON string
const json = serializeProject(project);

// Deserialize and validate from JSON string
const restored = deserializeProject(json);

// Save to file (Node.js)
await saveProjectToFile(project, './project.json');

// Load from file (Node.js)
const loaded = await loadProjectFromFile('./project.json');
```

## Type Helpers

```typescript
import {
  createTimePosition,
  createDuration,
  TimePosition,
  Duration,
} from '@reel-composer/shared-types';

// Create branded types
const start: TimePosition = createTimePosition(0);
const length: Duration = createDuration(5000);

// Use with operations
createClip({
  startTime: start,
  duration: length,
  // ...
});
```

## Immutability Pattern

All operations are immutable. Assign the result:

```typescript
// ✅ Correct
clips = addClip(clips, newClip);
clips = moveClip(clips, clipId, newTime);

// ❌ Wrong - operation returns new array
addClip(clips, newClip); // Result discarded!

// ❌ Wrong - don't mutate
clips[0].startTime = 1000; // Never mutate!
```

## Error Handling

Functions throw on invalid operations:

```typescript
try {
  // Split outside clip bounds
  splitClip(clips, clipId, createTimePosition(100000));
} catch (e) {
  console.error(e.message);
}

try {
  // Invalid track index
  moveTrack(tracks, trackId, 999);
} catch (e) {
  console.error(e.message);
}

try {
  // Invalid volume
  setTrackVolume(tracks, trackId, 1.5);
} catch (e) {
  console.error(e.message);
}
```

## Transform Properties

All clips have a transform object:

```typescript
const transform = {
  scaleX: 1,      // 1 = 100%, 0.5 = 50%
  scaleY: 1,      // 1 = 100%, 0.5 = 50%
  rotation: 0,    // 0-360 degrees
  translateX: 0,  // pixels
  translateY: 0,  // pixels
  opacity: 1,     // 0 (invisible) to 1 (opaque)
};

// Create clip with custom transform
const clip = createClip({
  type: 'video',
  assetId: 'video-1',
  startTime: createTimePosition(0),
  duration: createDuration(5000),
  transform: {
    scaleX: 0.8,
    opacity: 0.9,
  },
});

// Update transform
clips = updateClip(clips, clipId, {
  transform: { opacity: 0.5 },
});
```

## Testing

```typescript
import { describe, it, expect } from 'vitest';
import { createClip, addClip } from '@reel-composer/timeline-engine';

describe('my video editor', () => {
  it('adds clips to track', () => {
    const clip = createClip({
      type: 'video',
      assetId: 'video-1',
      startTime: createTimePosition(0),
      duration: createDuration(5000),
    });

    const clips = addClip([], clip);

    expect(clips).toHaveLength(1);
    expect(clips[0].assetId).toBe('video-1');
  });
});
```

## Time Values

All time values are in milliseconds:

```typescript
createTimePosition(0)       // Start of timeline
createTimePosition(1000)    // 1 second
createTimePosition(60000)   // 1 minute
createDuration(5000)        // 5 second clip
```

## Common Patterns

### Undo/Redo (with state management)
```typescript
const [history, setHistory] = useState([initialClips]);

const addClipToTrack = (clip) => {
  const updated = addClip(history[history.length - 1], clip);
  setHistory([...history, updated]);
};

const undo = () => {
  setHistory(history.slice(0, -1));
};
```

### Complex Edit Sequence
```typescript
let clips = track.clips;

// Step 1: Split at marker
clips = splitClip(clips, clipId, splitTime);

// Step 2: Trim one part
clips = trimClip(clips, clips[0].id, { endTrim: trimAmount });

// Step 3: Move other part
clips = moveClip(clips, clips[1].id, newStartTime);

// Step 4: Check for issues
const overlaps = detectOverlaps(clips);
```

### Find Clip by ID
```typescript
const findClip = (clips, clipId) => clips.find(c => c.id === clipId);

const clip = findClip(track.clips, clipId);
if (!clip) throw new Error('Clip not found');
```

## Module Exports

```typescript
// Timeline operations
export { createTimeline, updateTimeline, extendTimelineDuration }

// Track operations
export {
  createTrack,
  addTrack,
  removeTrack,
  moveTrack,
  updateTrack,
  toggleTrackVisibility,
  toggleTrackLock,
  setTrackVolume,
}

// Clip operations
export {
  createClip,
  addClip,
  removeClip,
  moveClip,
  splitClip,
  trimClip,
  updateClip,
  detectOverlaps,
}

// Types and helpers
export {
  Timeline,
  Track,
  Clip,
  Asset,
  Transform,
  TrackType,
  ClipType,
  TimePosition,
  Duration,
  createTimePosition,
  createDuration,
}
```

## Performance Tips

1. **For 1000+ clips**: Consider optimizing overlap detection with interval trees
2. **For UI updates**: Memoize derived data (overlaps, durations, etc.)
3. **For undo/redo**: Store operations instead of full state
4. **For large projects**: Consider lazy loading clips

## Debugging

```typescript
// Log clip timeline
console.log(track.clips.map(c => ({
  id: c.id,
  start: c.startTime,
  end: c.startTime + c.duration,
})));

// Check for overlaps
const overlaps = detectOverlaps(track.clips);
console.log('Overlapping clips:', overlaps);

// Verify immutability
const before = JSON.stringify(clips);
const after = addClip(clips, newClip);
console.assert(before === JSON.stringify(clips), 'Immutability broken!');
```

---

For complete documentation, see [ARCHITECTURE.md](../ARCHITECTURE.md) and package READMEs.
