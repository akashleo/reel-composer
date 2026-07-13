# Reel Composer - Foundational Architecture

## Overview

Reel Composer is a desktop-first video editor built as a TypeScript monorepo. This document covers the foundational architecture layer: the domain types and timeline engine.

## Project Structure

```
reel-composer/
├── package.json                  # Root workspace config
├── pnpm-workspace.yaml          # pnpm monorepo configuration
├── tsconfig.json                # Base TypeScript configuration
├── .eslintrc.json               # ESLint configuration
│
├── packages/
│   ├── shared-types/            # Domain types package
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   ├── tsup.config.ts       # Build configuration
│   │   └── src/
│   │       ├── types.ts         # Core domain types
│   │       └── index.ts         # Public exports
│   │
│   └── timeline-engine/         # Timeline operations package
│       ├── package.json
│       ├── tsconfig.json
│       ├── tsup.config.ts       # Build configuration
│       ├── vitest.config.ts     # Test configuration
│       └── src/
│           ├── timeline.ts      # Timeline creation & updates
│           ├── track.ts         # Track operations
│           ├── clip.ts          # Clip operations
│           ├── index.ts         # Public exports
│           └── __tests__/
│               └── timeline.test.ts  # Comprehensive tests
│
├── apps/                        # Future: Electron app, web app, etc.
└── docs/                        # Documentation
```

## Packages Overview

### 1. @reel-composer/shared-types

**Purpose**: Define the immutable domain model for the video editor.

**Key Types**:

- **`Timeline`**: Root composition object containing tracks, assets, metadata
- **`Track`**: Container for clips with type (video, audio, overlay, text), volume, visibility
- **`Clip`**: Individual media element with timing, transforms, content
- **`Asset`**: Reference to media files (video, image, audio, font, effect)
- **`Transform`**: 2D transformations (scale, rotation, position, opacity)
- **`TrackType`**: "video" | "audio" | "overlay" | "text"
- **`ClipType`**: "video" | "image" | "audio" | "text" | "graphic"

**Branded Types**:
- **`TimePosition`**: Number with `__brand` for compile-time safety (prevents passing Duration to TimePosition parameters)
- **`Duration`**: Number with `__brand` for compile-time safety

**Helper Functions**:
- `createTimePosition(ms)`: Create branded TimePosition
- `createDuration(ms)`: Create branded Duration

### 2. @reel-composer/timeline-engine

**Purpose**: Provide pure, immutable operations for manipulating timelines.

**Modules**:

#### timeline.ts
Operations on the Timeline level:
- `createTimeline()`: Create new timeline
- `updateTimeline()`: Update metadata
- `extendTimelineDuration()`: Change total duration

#### track.ts
Operations on Tracks:
- `createTrack()`: Create new track
- `addTrack()`: Add track to timeline
- `removeTrack()`: Remove track
- `moveTrack()`: Reorder track
- `updateTrack()`: Update properties
- `toggleTrackVisibility()`: Hide/show track
- `toggleTrackLock()`: Lock/unlock track
- `setTrackVolume()`: Adjust volume (0-1)

#### clip.ts
Operations on Clips:
- `createClip()`: Create new clip
- `addClip()`: Add clip to track
- `removeClip()`: Remove clip
- `moveClip()`: Change start time
- `splitClip()`: Split at time position
- `trimClip()`: Adjust start/end offset
- `updateClip()`: Update properties
- `detectOverlaps()`: Find temporal conflicts

## Type Relationships

```
Project
└─ Timeline (1 timeline per project)
   ├─ Tracks (multiple, indexed)
   │  └─ Clips (multiple per track, sorted by startTime)
   │     ├─ references Asset
   │     └─ has Transform
   └─ Assets (collection referenced by clips)
```

## Core Design Principles

### 1. Immutability

Every operation returns a new object/array. Original state is never mutated:

```typescript
// ✅ Correct: Returns new array
const updatedClips = moveClip(clips, clipId, newStartTime);

// ❌ Never: clips[0].startTime = newStartTime;
```

### 2. Pure Functions

All operations are pure functions with no side effects:
- Same inputs always produce same outputs
- No external state modifications
- No API calls or I/O operations
- Facilitates undo/redo implementations

### 3. Branded Types

TimePosition and Duration are separate types to prevent mixing:

```typescript
// ✅ Type-safe
const clip = createClip({
  startTime: createTimePosition(0),
  duration: createDuration(5000),
});

// ❌ Won't compile
const clip = createClip({
  startTime: 5000,           // error: must be TimePosition
  duration: 5000,            // error: must be Duration
});
```

### 4. Single Responsibility

Each module handles one concern:
- `timeline.ts`: Timeline-level operations
- `track.ts`: Track collection operations
- `clip.ts`: Clip operations and detection

## Operation Flow

### Building a Timeline

```typescript
import {
  createTimeline,
  createTrack,
  addTrack,
  createClip,
  addClip,
  createDuration,
  createTimePosition,
} from '@reel-composer/timeline-engine';

// 1. Create timeline
const timeline = createTimeline({
  name: 'My Video',
  duration: createDuration(60000), // 60 seconds
  frameRate: 30,
  width: 1920,
  height: 1080,
});

// 2. Create and add tracks
let tracks = [];
const videoTrack = createTrack({ type: 'video', index: 0 });
tracks = addTrack(tracks, videoTrack);

const audioTrack = createTrack({ type: 'audio', index: 1 });
tracks = addTrack(tracks, audioTrack);

// 3. Create and add clips
const videoClip = createClip({
  type: 'video',
  assetId: 'video-1',
  startTime: createTimePosition(0),
  duration: createDuration(5000),
  transform: { scaleX: 1, scaleY: 1, opacity: 1 },
});

let videoClips = [];
videoClips = addClip(videoClips, videoClip);

// 4. Result structure
const result = {
  ...timeline,
  tracks: [
    { ...videoTrack, clips: videoClips },
    { ...audioTrack, clips: [] },
  ],
};
```

### Editing Operations

```typescript
// Move clip to new time
let clips = moveClip(clips, clipId, createTimePosition(10000));

// Split clip at 5 second mark
clips = splitClip(clips, clipId, createTimePosition(5000));

// Trim 1 second from start, 2 seconds from end
clips = trimClip(clips, clipId, {
  startTrim: createTimePosition(1000),
  endTrim: createTimePosition(2000),
});

// Check for temporal conflicts
const overlaps = detectOverlaps(clips);
```

## Test Coverage

Comprehensive Vitest suite covers:

- **Timeline Operations**: Creation, updates, duration changes
- **Track Operations**: Creation, removal, reordering, visibility, locking, volume
- **Clip Operations**: 
  - Adding/removing clips
  - Moving clips
  - Splitting clips at any position
  - Trimming from start/end/both
  - Updating clip properties
- **Invalid Operations**: Error handling for invalid parameters
- **Overlap Detection**: Temporal conflict identification
- **Integration**: Complex multi-step workflows
- **Immutability**: Verification that original state is never mutated

Run tests:
```bash
pnpm test                    # Run all tests
pnpm -r test:ui              # Run with UI
```

## Track Types

| Type | Purpose | Example Use |
|------|---------|------------|
| **video** | Visual content track | Scene footage, screen recording |
| **audio** | Audio content track | Dialogue, music, SFX |
| **overlay** | Visual overlays | Graphics, watermarks, lower thirds |
| **text** | Text overlays | Titles, captions, subtitles |

## Clip Types

| Type | Container | Example |
|------|-----------|---------|
| **video** | Video track | Movie clip, screen capture |
| **image** | Video track | Photo, screenshot |
| **audio** | Audio track | Music, voice, ambient sound |
| **text** | Text track | Title, caption |
| **graphic** | Overlay track | SVG animation, shape |

## Transform Properties

All visual clips support these transformations:
- **scaleX / scaleY**: 1 = 100%, 0.5 = 50%, 2 = 200%
- **rotation**: 0-360 degrees
- **translateX / translateY**: Pixel offset
- **opacity**: 0 (transparent) to 1 (opaque)

## Future Extension Points

### 1. Effects System
```typescript
interface Effect {
  id: string;
  type: 'blur' | 'color-correction' | 'custom';
  parameters: Record<string, unknown>;
}

interface Clip {
  // ...
  effects: Effect[];
}
```

### 2. Keyframe Animations
```typescript
interface Keyframe {
  time: TimePosition;
  value: unknown;
  easing: EasingFunction;
}

interface AnimatedProperty {
  property: 'opacity' | 'scaleX' | 'rotation';
  keyframes: Keyframe[];
}
```

### 3. Nested Compositions
```typescript
interface CompositionClip extends Clip {
  type: 'composition';
  timeline: Timeline;  // Nested timeline
}
```

### 4. Transitions
```typescript
interface Transition {
  id: string;
  type: 'fade' | 'slide' | 'zoom' | 'custom';
  duration: Duration;
  from: string;  // clip id
  to: string;    // clip id
}
```

### 5. Keyframe System
- Time-based property animation
- Easing function support
- Per-property keyframes for opacity, scale, rotation, position

### 6. Audio Mixing
- Per-track volume automation
- Equalizer presets
- Audio effects (reverb, compression, etc.)

### 7. Color Grading
- LUT (Look-Up Table) support
- HSL adjustments
- Curves interface

### 8. Project Versioning
- History tracking
- Branching/merging
- Collaborative editing hooks

### 9. Export Presets
```typescript
interface ExportPreset {
  name: string;
  format: 'mp4' | 'webm' | 'mov';
  codec: string;
  bitrate: string;
  resolution: [number, number];
}
```

### 10. Advanced Clip Types
- Group/folder clips
- Adjustment layer clips (apply to everything below)
- Null objects (transform reference)
- Camera/light objects

## Build & Development

### Commands

```bash
# Install dependencies
pnpm install

# Build all packages
pnpm build

# Watch mode (development)
pnpm dev

# Run tests
pnpm test

# Type check
pnpm type-check

# Lint
pnpm lint
```

### Adding a New Package

```bash
# Create new package
mkdir packages/new-package
cd packages/new-package

# Copy configuration from existing package
# Update package.json with new name
# Run from root
pnpm install
```

## Performance Considerations

1. **Immutability Trade-off**: Returning new objects is safe for UI reactivity but requires careful consideration for large timelines
2. **Clip Sorting**: Automatically maintains clips sorted by startTime for efficient queries
3. **Overlap Detection**: O(n²) algorithm; optimize with interval trees for large clip counts
4. **Memoization**: Consider memoizing overlaps and computed properties in UI layer

## Next Steps

1. ✅ Domain types defined
2. ✅ Timeline engine with pure functions
3. ✅ Comprehensive test coverage
4. ⏭️ Implement state management (Zustand store) for UI layer
5. ⏭️ Create React components for timeline UI
6. ⏭️ Build Electron app wrapper
7. ⏭️ Add rendering/export pipeline
8. ⏭️ Implement undo/redo system
9. ⏭️ Add project persistence

## Architecture Diagram

```
┌─────────────────────────────────────┐
│  @reel-composer/shared-types       │
│  (Immutable Domain Model)           │
│  - Timeline, Track, Clip, Asset    │
│  - Transform, TimePosition, Duration│
└──────────────┬──────────────────────┘
               │
               ▼
┌─────────────────────────────────────┐
│  @reel-composer/timeline-engine    │
│  (Pure Functions)                   │
│  ├─ Timeline Operations             │
│  ├─ Track Operations                │
│  └─ Clip Operations                 │
└──────────────┬──────────────────────┘
               │
               ▼
      (Future UI Layer)
      ├─ State Management (Zustand)
      ├─ React Components
      └─ Electron App
```

## Philosophy

Reel Composer's foundational architecture is built on these principles:

1. **Correctness over Performance**: Type safety and immutability prevent bugs
2. **Composability**: Pure functions compose naturally for complex operations
3. **Testability**: Pure functions are trivial to test exhaustively
4. **Maintainability**: Clear separation of concerns and explicit data flow
5. **Extensibility**: Architecture supports adding features without breaking existing code

The timeline engine provides the core domain logic that any UI or export system can safely build upon.
