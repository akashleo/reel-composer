# @reel-composer/shared-types

Foundational TypeScript type definitions for Reel Composer, the desktop-first video editor.

## Overview

This package defines the immutable domain model for video composition. It provides types for:
- **Timeline**: Root composition container
- **Track**: Media tracks (video, audio, overlay, text)
- **Clip**: Individual media elements
- **Asset**: References to external media files
- **Transform**: 2D visual transformations

## Type System

### Branded Types

TimePosition and Duration use nominal typing to prevent mixing:

```typescript
import { TimePosition, Duration, createTimePosition, createDuration } from '@reel-composer/shared-types';

const startTime: TimePosition = createTimePosition(0);
const duration: Duration = createDuration(5000);
```

### Core Types

```typescript
interface Timeline {
  id: string;
  name: string;
  duration: Duration;
  frameRate: number;
  width: number;
  height: number;
  tracks: Track[];
  assets: Asset[];
  createdAt: number;
  updatedAt: number;
  metadata?: Record<string, unknown>;
}

interface Track {
  id: string;
  type: TrackType; // 'video' | 'audio' | 'overlay' | 'text'
  name: string;
  index: number;
  hidden: boolean;
  locked: boolean;
  clips: Clip[];
  volume: number;
  metadata?: Record<string, unknown>;
}

interface Clip {
  id: string;
  type: ClipType; // 'video' | 'image' | 'audio' | 'text' | 'graphic'
  assetId: string;
  startTime: TimePosition;
  duration: Duration;
  offset: TimePosition;
  transform: Transform;
  content?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
}

interface Asset {
  id: string;
  type: 'video' | 'image' | 'audio' | 'font' | 'effect';
  path: string;
  name: string;
  duration?: Duration;
  width?: number;
  height?: number;
  metadata?: Record<string, unknown>;
}

interface Transform {
  scaleX: number;
  scaleY: number;
  rotation: number;
  translateX: number;
  translateY: number;
  opacity: number;
}
```

## Installation

```bash
pnpm add @reel-composer/shared-types
```

## Usage

```typescript
import {
  Timeline,
  Track,
  Clip,
  Asset,
  Transform,
  TimePosition,
  Duration,
  createTimePosition,
  createDuration,
} from '@reel-composer/shared-types';

// Create branded time values
const start: TimePosition = createTimePosition(0);
const length: Duration = createDuration(5000);

// Define timeline objects
const timeline: Timeline = {
  id: 'timeline-1',
  name: 'My Video',
  duration: createDuration(60000),
  frameRate: 30,
  width: 1920,
  height: 1080,
  tracks: [],
  assets: [],
  createdAt: Date.now(),
  updatedAt: Date.now(),
};

// Use with timeline-engine
import { createTrack, addTrack, createClip, addClip } from '@reel-composer/timeline-engine';

const track = createTrack({ type: 'video', index: 0 });
const updatedTracks = addTrack(timeline.tracks, track);

const clip = createClip({
  type: 'video',
  assetId: 'video-1',
  startTime: createTimePosition(0),
  duration: createDuration(5000),
});

const updatedClips = addClip([], clip);
```

## Track Types

| Type | Purpose |
|------|---------|
| `video` | Video content |
| `audio` | Audio content |
| `overlay` | Visual overlays |
| `text` | Text overlays |

## Clip Types

| Type | Container | Purpose |
|------|-----------|---------|
| `video` | Video track | Movie footage |
| `image` | Video track | Photos, stills |
| `audio` | Audio track | Music, dialogue, SFX |
| `text` | Text track | Titles, captions |
| `graphic` | Overlay track | SVG, shapes |

## Transform Properties

- **scaleX / scaleY**: Horizontal/vertical scale (1 = 100%)
- **rotation**: Rotation in degrees (0-360)
- **translateX / translateY**: Pixel offset
- **opacity**: 0 (invisible) to 1 (opaque)

## Development

```bash
# Build
pnpm build

# Type check
pnpm type-check

# Lint
pnpm lint
```

## License

MIT
