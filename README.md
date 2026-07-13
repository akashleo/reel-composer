# Reel Composer

A desktop-first video editor built with TypeScript. Modular monorepo architecture focusing on the core timeline and domain logic.

## Current Phase: Foundational Architecture ✅

The foundational architecture is complete and ready for the UI layer.

## Project Structure

```
reel-composer/
├── packages/
│   ├── shared-types/        # Domain type definitions
│   ├── timeline-engine/     # Pure timeline operations
│   └── playground/          # CLI sandbox for engine validation
├── apps/                    # (Future) Electron app, web client, etc.
├── docs/                    # Documentation
├── ARCHITECTURE.md          # Detailed architecture guide
└── README.md               # This file
```

## Packages

### [@reel-composer/playground](packages/playground/)

CLI sandbox for testing and validating the timeline engine before building the UI.

**Features**:
- Demonstrates all core operations (create, add, split, move, trim)
- Prints detailed state after each operation
- Validates immutability and pure function behavior
- Perfect for understanding the API

**Quick Start**:
```bash
# Run the playground
pnpm playground

# Watch mode (rerun on file changes)
pnpm playground:watch
```

See [packages/playground/README.md](packages/playground/README.md) for detailed walkthrough.

### [@reel-composer/shared-types](packages/shared-types/)

Immutable domain model for video composition.

**Key Types**:
- `Timeline`: Root composition
- `Track`: Media container (video, audio, overlay, text)
- `Clip`: Individual media element
- `Asset`: External media reference
- `Transform`: 2D visual transformation

```typescript
import { Timeline, Track, Clip, Asset } from '@reel-composer/shared-types';
```

### [@reel-composer/timeline-engine](packages/timeline-engine/)

Pure, immutable functions for timeline manipulation.

**Key Functions**:
- Timeline: `createTimeline()`, `updateTimeline()`
- Tracks: `createTrack()`, `addTrack()`, `moveTrack()`, `removeTrack()`
- Clips: `createClip()`, `addClip()`, `moveClip()`, `splitClip()`, `trimClip()`

```typescript
import {
  createTimeline,
  createTrack,
  createClip,
  addClip,
  moveClip,
  splitClip,
  trimClip,
} from '@reel-composer/timeline-engine';
```

## Key Characteristics

### ✅ Pure Functions
All timeline operations are pure functions with no side effects.

### ✅ Immutable
Every operation returns a new object. Original state is never mutated.

### ✅ Type-Safe
Branded types (`TimePosition`, `Duration`) prevent temporal value mixing.

### ✅ Fully Tested
Comprehensive test coverage with Vitest.

### ✅ Zero Dependencies
Only depends on TypeScript.

## Quick Start

### Installation

```bash
# Install pnpm if needed
npm install -g pnpm

# Install dependencies
pnpm install

# Build all packages
pnpm build
```

### Development

```bash
# Watch mode
pnpm dev

# Run tests
pnpm test

# Type check
pnpm type-check

# Lint
pnpm lint
```

### Example Usage

```typescript
import {
  createTimeline,
  createTrack,
  addTrack,
  createClip,
  addClip,
  moveClip,
  splitClip,
  createTimePosition,
  createDuration,
} from '@reel-composer/timeline-engine';

// Create timeline
const timeline = createTimeline({
  name: 'My Video',
  duration: createDuration(60000), // 60 seconds
});

// Create and add video track
const videoTrack = createTrack({ type: 'video', index: 0 });
let tracks = addTrack(timeline.tracks, videoTrack);

// Create and add clip
const clip = createClip({
  type: 'video',
  assetId: 'video-1',
  startTime: createTimePosition(0),
  duration: createDuration(5000),
});

let clips = addClip([], clip);

// Edit: Move clip to 10 seconds
clips = moveClip(clips, clip.id, createTimePosition(10000));

// Edit: Split at 12.5 seconds
clips = splitClip(clips, clips[0].id, createTimePosition(12500));

// All operations are pure - original state unchanged
console.log(clip.startTime); // Still 0
console.log(clips[0].startTime); // 10000
```

## Architecture Overview

### Type Hierarchy

```
Project
└─ Timeline (1 timeline per project)
   ├─ Tracks (multiple, indexed)
   │  └─ Clips (multiple per track, sorted by startTime)
   │     ├─ references Asset
   │     └─ has Transform
   └─ Assets (collection)
```

### Data Flow

```
Immutable Operations
┌─────────────────────────────────┐
│  @reel-composer/timeline-engine │
│  Pure Functions                 │
│  - No side effects              │
│  - No mutations                 │
│  - Always returns new objects   │
└──────────────┬──────────────────┘
               │
               ▼
┌─────────────────────────────────┐
│  @reel-composer/shared-types    │
│  Immutable Domain Model         │
│  - Timeline, Track, Clip        │
│  - Asset, Transform             │
└─────────────────────────────────┘
```

## Test Coverage

Tests cover:
- ✅ Timeline creation and updates
- ✅ Track operations (create, add, remove, move, reorder)
- ✅ Clip operations (add, remove, move, split, trim)
- ✅ Invalid operations (error handling)
- ✅ Overlap detection
- ✅ Complex workflows
- ✅ Immutability verification

Run with:
```bash
pnpm test          # Run all tests
pnpm test:ui       # Interactive UI
```

## Track Types

| Type | Purpose | Example |
|------|---------|---------|
| **video** | Visual content | Scene footage |
| **audio** | Audio content | Music, dialogue |
| **overlay** | Visual overlays | Graphics, watermarks |
| **text** | Text overlays | Titles, captions |

## Clip Types

| Type | Container | Example |
|------|-----------|---------|
| **video** | Video track | Movie clip |
| **image** | Video track | Photo |
| **audio** | Audio track | Music |
| **text** | Text track | Caption |
| **graphic** | Overlay track | SVG animation |

## Roadmap

### Phase 1: Foundational Architecture ✅
- [x] TypeScript configuration
- [x] Shared types package
- [x] Timeline engine with pure functions
- [x] Comprehensive test suite
- [x] Documentation

### Phase 2: State Management (Next)
- [ ] Zustand store for UI state
- [ ] Undo/redo system
- [ ] Project serialization

### Phase 3: UI Layer
- [ ] React timeline component
- [ ] Clip editing interface
- [ ] Track management panel
- [ ] Property inspector

### Phase 4: Desktop Application
- [ ] Electron wrapper
- [ ] File system integration
- [ ] Native menus

### Phase 5: Rendering & Export
- [ ] FFmpeg integration
- [ ] Preset management
- [ ] Export pipeline

### Phase 6: Advanced Features
- [ ] Effects system
- [ ] Keyframe animations
- [ ] Audio mixing
- [ ] Color grading
- [ ] Nested compositions

## Design Philosophy

1. **Correctness**: Type safety and immutability prevent entire classes of bugs
2. **Composability**: Pure functions compose naturally for complex operations
3. **Testability**: Pure functions are trivial to test exhaustively
4. **Maintainability**: Clear separation of concerns and explicit data flow
5. **Extensibility**: Architecture supports adding features without breaking existing code

## Core Principles

### Pure Functions
All operations produce the same output for the same input, with no side effects.

```typescript
// Same input → Same output (always)
const clip1 = createClip(options);
const clip2 = createClip(options);
expect(clip1.id).not.toBe(clip2.id); // Different IDs due to timestamps
```

### Immutability
Original state is never modified. New objects are always returned.

```typescript
const originalClips = [clip1, clip2];
const updated = moveClip(originalClips, clip1.id, newTime);

expect(originalClips).toEqual([clip1, clip2]); // Unchanged
expect(updated).not.toBe(originalClips); // Different array
```

### Type Safety
Branded types prevent mixing temporal values.

```typescript
// ✅ Type-safe
createClip({
  startTime: createTimePosition(0),
  duration: createDuration(5000),
});

// ❌ Won't compile
createClip({
  startTime: 0,     // Error: must be TimePosition
  duration: 5000,   // Error: must be Duration
});
```

## Future Extension Points

### 1. Effects System
Attach effects to clips with parameters.

### 2. Keyframe Animations
Time-based property animation with easing.

### 3. Nested Compositions
Embed timelines within timelines.

### 4. Transitions
Time-based transitions between clips.

### 5. Audio Mixing
Automation, EQ, compression.

### 6. Color Grading
LUTs, curves, HSL adjustments.

### 7. Project Versioning
History tracking and branching.

### 8. Collaborative Editing
Multi-user editing hooks.

See [ARCHITECTURE.md](ARCHITECTURE.md) for detailed extension points.

## Configuration

### TypeScript
- Target: ES2020
- Module: ESNext
- Strict mode enabled
- Path aliases configured

### Build Tool
- **tsup**: Fast TypeScript bundler
- ESM format
- Declaration files (.d.ts)
- Source maps

### Testing
- **Vitest**: Fast unit testing
- Node environment
- Global test functions

### Linting
- **ESLint**: Code quality
- TypeScript support
- Strict rules

## Contributing

The project structure is designed for easy extension:

1. **Adding a new package**: Copy an existing package and update `package.json`
2. **Adding tests**: Create `.test.ts` files in `__tests__` directories
3. **Type changes**: Update types in `shared-types`, other packages depend on them

All changes should maintain:
- Pure function constraints
- Immutability
- Comprehensive tests
- Type safety

## Documentation

- [ARCHITECTURE.md](ARCHITECTURE.md) - Deep dive into design and extensibility
- [packages/shared-types/README.md](packages/shared-types/README.md) - Type documentation
- [packages/timeline-engine/README.md](packages/timeline-engine/README.md) - API reference

## Performance Characteristics

### Immutability Trade-offs
- **Advantage**: Safe for state management, undo/redo
- **Cost**: More memory allocation, shallow copies of arrays
- **Optimization**: Use memoization in UI layer

### Operation Complexity
| Operation | Complexity | Notes |
|-----------|-----------|-------|
| Add clip | O(n log n) | Auto-sorts by startTime |
| Remove clip | O(n) | Filter operation |
| Move clip | O(n log n) | Remove + re-sort |
| Split clip | O(n log n) | Two clips + re-sort |
| Trim clip | O(n) | Single object update |
| Detect overlaps | O(n²) | Pairwise comparison |

## License

MIT

## Next Steps

1. **Read ARCHITECTURE.md** for detailed design documentation
2. **Review shared-types README** for type definitions
3. **Check timeline-engine README** for API reference
4. **Run tests**: `pnpm test`
5. **Build packages**: `pnpm build`
6. **Start UI layer**: Build React components using these pure functions

---

Built with TypeScript, pnpm, Vitest, and architectural patterns for correctness and extensibility.
