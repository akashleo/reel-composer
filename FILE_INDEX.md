# Project File Index

Complete guide to all files in the Reel Composer foundational architecture.

## Root Configuration Files

### `package.json`
- Root workspace configuration for pnpm
- Defines shared scripts (build, dev, test, lint, type-check)
- Lists devDependencies for TypeScript, ESLint

### `pnpm-workspace.yaml`
- Monorepo configuration for pnpm
- Specifies workspace packages
- Enables workspaces feature

### `tsconfig.json`
- Base TypeScript configuration shared by all packages
- Target: ES2020
- Module: ESNext
- Strict mode enabled
- Declaration files generated

### `.eslintrc.json`
- Root ESLint configuration
- Shared across all packages
- TypeScript support enabled
- Recommended rules

---

## Documentation Files

### `README.md` (Main)
**Purpose**: Project overview and getting started guide
**Audience**: Developers new to Reel Composer
**Content**:
- Project structure overview
- Package descriptions
- Quick start instructions
- Architecture overview
- Track/clip types reference
- Design philosophy
- Roadmap

### `ARCHITECTURE.md` (700+ lines)
**Purpose**: Deep architectural design document
**Audience**: Architects, senior developers
**Content**:
- Detailed type relationships
- Design principles (immutability, purity, type safety)
- Operation flows with examples
- Performance considerations
- Build and development setup
- 10+ extension points with implementation guidance
- API documentation
- Best practices

### `QUICK_REFERENCE.md`
**Purpose**: Developer quick reference guide
**Audience**: Developers implementing features
**Content**:
- Timeline operations (5 functions, examples)
- Track operations (8 functions, examples)
- Clip operations (8 functions, examples)
- Type helpers and branded types
- Error handling patterns
- Common patterns (undo/redo, complex edits)
- Debugging tips
- Module exports summary

### `IMPLEMENTATION_SUMMARY.md`
**Purpose**: Implementation completion report
**Audience**: Project stakeholders
**Content**:
- What was built (summary of all packages)
- Detailed folder structure with annotations
- Type system documentation
- Operation flow diagrams
- Test coverage breakdown
- Architectural principles explained
- 10+ future extension points
- Performance characteristics
- Learning path recommendations

---

## @reel-composer/shared-types Package

### `packages/shared-types/package.json`
- Package configuration
- ESM exports
- Build and development scripts
- Dependencies: none (pure types)

### `packages/shared-types/tsconfig.json`
- Extends root tsconfig
- Specifies source directory: src

### `packages/shared-types/tsup.config.ts`
- Build configuration
- Generates ESM format
- Generates .d.ts files
- Source maps included

### `packages/shared-types/README.md`
- Package-specific documentation
- Type system overview
- Usage examples
- Type reference table
- Development scripts

### `packages/shared-types/src/types.ts` (350+ lines)
**Core Exports**:
- `TrackType` - Union type: 'video' | 'audio' | 'overlay' | 'text'
- `ClipType` - Union type: 'video' | 'image' | 'audio' | 'text' | 'graphic'
- `TimePosition` - Branded type for timeline positions (milliseconds)
- `Duration` - Branded type for clip/timeline durations (milliseconds)
- `Transform` - Interface for 2D transformations
- `Asset` - Interface for media asset references
- `Clip` - Interface for media elements in tracks
- `Track` - Interface for track containers
- `Timeline` - Interface for root composition
- `Project` - Interface for complete project

Helper Functions:
- `createTimePosition(ms)` - Create branded TimePosition
- `createDuration(ms)` - Create branded Duration

### `packages/shared-types/src/index.ts`
- Re-exports all types and helpers
- Public API entry point

---

## @reel-composer/timeline-engine Package

### `packages/timeline-engine/package.json`
- Package configuration
- ESM exports
- Build and development scripts
- Test and type-check scripts
- Dependencies: @reel-composer/shared-types

### `packages/timeline-engine/tsconfig.json`
- Extends root tsconfig
- Specifies source directory: src
- Path aliases configuration

### `packages/timeline-engine/tsup.config.ts`
- Build configuration
- Generates ESM format
- Generates .d.ts files
- Source maps included

### `packages/timeline-engine/vitest.config.ts`
- Test framework configuration
- Node environment
- Coverage reporting setup
- HTML reports

### `packages/timeline-engine/README.md` (500+ lines)
- Package documentation
- Feature list and key characteristics
- Installation instructions
- Quick start guide
- Complete API reference with examples
- Complex workflow example
- Test coverage information
- Architecture diagram
- Performance notes
- Error handling patterns

### `packages/timeline-engine/src/timeline.ts` (60 lines)
**Functions**:
1. `createTimeline(options)` - Create new timeline
   - Parameters: name, duration, frameRate, width, height
   - Returns: Timeline object

2. `updateTimeline(timeline, updates)` - Update properties
   - Pure: returns new Timeline object
   - Preserves id and createdAt

3. `extendTimelineDuration(timeline, newDuration)` - Change duration
   - Pure: returns new Timeline object
   - Updates timestamp

**Exports**: All three functions, re-exported from index.ts

### `packages/timeline-engine/src/track.ts` (180 lines)
**Functions**:
1. `createTrack(options)` - Create new track
   - Parameters: type, name, index, volume
   - Returns: Track object

2. `addTrack(tracks, track)` - Add track
   - Pure: returns new array
   - Maintains array structure

3. `removeTrack(tracks, trackId)` - Remove track
   - Pure: returns new array without track
   - Simple filter operation

4. `moveTrack(tracks, trackId, newIndex)` - Reorder track
   - Pure: returns new array with updated indices
   - Validates index bounds

5. `updateTrack(tracks, trackId, updates)` - Update properties
   - Pure: returns new array with updated track
   - Shallow merge updates

6. `toggleTrackVisibility(tracks, trackId)` - Toggle hidden
   - Pure: returns new array
   - Flips boolean value

7. `toggleTrackLock(tracks, trackId)` - Toggle locked
   - Pure: returns new array
   - Flips boolean value

8. `setTrackVolume(tracks, trackId, volume)` - Set volume
   - Pure: returns new array
   - Validates volume range (0-1)

**Helpers**: `generateId()` - Internal ID generation

**Exports**: All 8 functions, re-exported from index.ts

### `packages/timeline-engine/src/clip.ts` (320 lines)
**Functions**:
1. `createClip(options)` - Create new clip
   - Parameters: type, assetId, startTime, duration, offset, transform, content
   - Returns: Clip object with default transform

2. `addClip(clips, clip)` - Add clip to track
   - Pure: returns new array
   - Auto-sorts by startTime

3. `removeClip(clips, clipId)` - Remove clip
   - Pure: returns new array
   - Simple filter operation

4. `moveClip(clips, clipId, newStartTime)` - Move clip
   - Pure: returns new array sorted by startTime
   - Validates non-negative time

5. `splitClip(clips, clipId, splitTime)` - Split at time
   - Pure: returns new array with two clips
   - Calculates offset for second part
   - Validates split time in clip bounds

6. `trimClip(clips, clipId, options)` - Trim clip
   - Pure: returns new array with trimmed clip
   - Supports startTrim and/or endTrim
   - Adjusts offset and duration
   - Validates resulting duration > 0

7. `updateClip(clips, clipId, updates)` - Update properties
   - Pure: returns new array
   - Deep merges transform properties

8. `detectOverlaps(clips)` - Find overlapping clips
   - Pure: returns array of [clipId1, clipId2] pairs
   - O(n²) implementation

**Helpers**:
- `DEFAULT_TRANSFORM` - Constant default transform
- `clipsOverlap(clip1, clip2)` - Check temporal overlap
- `sortClipsByStartTime(clips)` - Sort clips by startTime
- `generateId()` - Internal ID generation

**Exports**: All 8 functions + detectOverlaps, re-exported from index.ts

### `packages/timeline-engine/src/index.ts`
- Re-exports all functions from three modules
- Public API entry point
- 20 total functions exported

### `packages/timeline-engine/src/__tests__/timeline.test.ts` (800+ lines)
**Test Organization**:

1. **Timeline Operations** (5 tests)
   - Default values
   - Custom properties
   - Unique IDs
   - Metadata updates
   - Duration extension

2. **Track Operations** (12 tests)
   - Default values
   - Custom names
   - Adding tracks
   - Removing tracks
   - Moving tracks (with validation)
   - Updating properties
   - Visibility toggle
   - Lock toggle
   - Volume control (with validation)

3. **Clip Operations** (33 tests)
   - Default transform
   - Custom transform
   - Adding clips
   - Removing clips
   - Moving clips
   - Splitting clips (with validation)
   - Trimming from start/end/both
   - Updating properties
   - Sort order maintenance
   - Overlap detection (multiple scenarios)

4. **Integration Tests** (3 tests)
   - Building complete timeline
   - Complex editing workflow
   - Immutability verification

**Test Coverage**:
- ✅ Valid operations
- ✅ Invalid operations with error handling
- ✅ Edge cases
- ✅ Immutability guarantees
- ✅ Type safety
- ✅ Complex workflows
- ✅ Performance patterns

---

## Future Directories

### `apps/` (Empty - Future)
Intended for:
- Electron desktop application
- Web client
- CLI tools
- Other application types

### `docs/` (Empty - Future)
Intended for:
- Extended documentation
- User guides
- API reference (auto-generated)
- Tutorial videos
- Examples gallery

---

## File Statistics

| Category | Count | Purpose |
|----------|-------|---------|
| Configuration | 4 | TypeScript, ESLint, pnpm, build configs |
| Documentation | 4 | README, ARCHITECTURE, QUICK_REFERENCE, SUMMARY |
| Packages | 2 | shared-types, timeline-engine |
| Type Files | 1 | types.ts (350+ lines) |
| Function Files | 3 | timeline.ts, track.ts, clip.ts (550+ lines total) |
| Test Files | 1 | timeline.test.ts (800+ lines, 60+ tests) |
| **Total** | **15** | **~3000+ lines of code and documentation** |

---

## Lines of Code by Component

```
shared-types/src/types.ts          350+ lines (types + helpers)
timeline-engine/src/timeline.ts     60 lines (3 functions)
timeline-engine/src/track.ts       180 lines (8 functions)
timeline-engine/src/clip.ts        320 lines (8 functions)
timeline-engine/src/__tests__/     800+ lines (60+ tests)
                          ──────────────────────
                          Total:   1700+ lines
```

---

## Documentation by Component

```
README.md                          300+ lines
ARCHITECTURE.md                    700+ lines
QUICK_REFERENCE.md                 400+ lines
IMPLEMENTATION_SUMMARY.md          500+ lines
packages/shared-types/README.md    200+ lines
packages/timeline-engine/README.md 500+ lines
                          ──────────────────────
                          Total:   2600+ lines
```

---

## How to Navigate

### Starting Out
1. Read `README.md` (overview)
2. Check `QUICK_REFERENCE.md` (API at a glance)
3. Read `packages/shared-types/README.md` (types)
4. Read `packages/timeline-engine/README.md` (operations)

### Deep Understanding
1. Study `ARCHITECTURE.md` (design decisions)
2. Review `src/types.ts` (type definitions)
3. Review `src/timeline.ts`, `src/track.ts`, `src/clip.ts` (implementations)
4. Review test file (usage examples and patterns)

### Building Features
1. Check `QUICK_REFERENCE.md` for operations
2. Review relevant function in source file
3. Check test cases for examples
4. Refer to `ARCHITECTURE.md` for extension points

### Understanding Extension
1. Review section in `ARCHITECTURE.md`
2. Check `IMPLEMENTATION_SUMMARY.md` for patterns
3. Design new types (modify `types.ts`)
4. Implement new operations (new function file or extend existing)
5. Add comprehensive tests

---

## Key Files by Purpose

### **Understanding the Domain**
- `packages/shared-types/src/types.ts` - Type definitions
- `ARCHITECTURE.md` - Domain design

### **Understanding Operations**
- `packages/timeline-engine/src/timeline.ts` - Timeline ops
- `packages/timeline-engine/src/track.ts` - Track ops
- `packages/timeline-engine/src/clip.ts` - Clip ops
- `QUICK_REFERENCE.md` - Usage examples

### **Understanding Testing**
- `packages/timeline-engine/src/__tests__/timeline.test.ts` - All tests
- 60+ test cases showing every operation

### **Understanding Architecture**
- `ARCHITECTURE.md` - Complete design guide
- `IMPLEMENTATION_SUMMARY.md` - What was built
- `README.md` - Project overview

### **Getting Started Developing**
- `README.md` - Setup instructions
- `QUICK_REFERENCE.md` - API reference
- `packages/timeline-engine/README.md` - Complete examples

---

## File Relationships

```
Root Configuration
├── package.json
├── pnpm-workspace.yaml
├── tsconfig.json
└── .eslintrc.json

Documentation
├── README.md (Project overview)
├── ARCHITECTURE.md (Design deep dive)
├── QUICK_REFERENCE.md (API reference)
├── IMPLEMENTATION_SUMMARY.md (What was built)
└── FILE_INDEX.md (This file)

@reel-composer/shared-types
├── Configuration (package.json, tsconfig.json, tsup.config.ts)
├── README.md (Type documentation)
└── src/
    ├── types.ts (All type definitions)
    └── index.ts (Exports)

@reel-composer/timeline-engine
├── Configuration (package.json, tsconfig.json, tsup.config.ts, vitest.config.ts)
├── README.md (Operation documentation)
└── src/
    ├── timeline.ts (Timeline operations)
    ├── track.ts (Track operations)
    ├── clip.ts (Clip operations)
    ├── index.ts (Exports)
    └── __tests__/
        └── timeline.test.ts (All tests)
```

---

## Import Paths

### From shared-types
```typescript
import {
  Timeline, Track, Clip, Asset, Transform, Project,
  TrackType, ClipType, TimePosition, Duration,
  createTimePosition, createDuration,
} from '@reel-composer/shared-types';
```

### From timeline-engine
```typescript
import {
  createTimeline, updateTimeline, extendTimelineDuration,
  createTrack, addTrack, removeTrack, moveTrack, updateTrack,
  toggleTrackVisibility, toggleTrackLock, setTrackVolume,
  createClip, addClip, removeClip, moveClip, splitClip,
  trimClip, updateClip, detectOverlaps,
} from '@reel-composer/timeline-engine';
```

---

## Total Project Scope

- **Code Files**: 8 (1700+ lines)
- **Documentation**: 6 (2600+ lines)
- **Configuration**: 8 (root + per-package)
- **Test Coverage**: 60+ comprehensive tests
- **Functions**: 20 pure functions
- **Types**: 6 core types + 2 branded types
- **Operations**: 20 immutable operations

---

## Next Development Files to Create

### Phase 2: State Management
- [ ] `packages/state-management/src/store.ts` - Zustand store
- [ ] `packages/state-management/src/history.ts` - Undo/redo system
- [ ] `packages/state-management/src/__tests__/` - Store tests

### Phase 3: UI Components
- [ ] `apps/desktop/src/components/Timeline.tsx` - Timeline component
- [ ] `apps/desktop/src/components/TrackPanel.tsx` - Track manager
- [ ] `apps/desktop/src/components/ClipEditor.tsx` - Clip editor
- [ ] `apps/desktop/src/components/PropertyPanel.tsx` - Property inspector

### Phase 4: Electron App
- [ ] `apps/desktop/src/main.ts` - Electron main process
- [ ] `apps/desktop/src/preload.ts` - Preload script
- [ ] `apps/desktop/electron.js` - Electron config

---

## File Modification Guidelines

### shared-types
- Modify only `src/types.ts` for new types
- Keep exports clean in `index.ts`
- Update README.md with new types
- Add JSDoc documentation

### timeline-engine
- Add functions to appropriate module (timeline/track/clip)
- Keep functions pure (no mutations)
- Add comprehensive tests immediately
- Update README.md with examples
- Update QUICK_REFERENCE.md

### Documentation
- Keep README.md accessible to newcomers
- Keep QUICK_REFERENCE.md concise and practical
- Add examples to ARCHITECTURE.md for complex concepts
- Update IMPLEMENTATION_SUMMARY.md after major features

---

This file index provides complete navigation and understanding of the Reel Composer foundational architecture project structure.
