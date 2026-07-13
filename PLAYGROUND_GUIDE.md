# Playground CLI Sandbox

Complete CLI sandbox for validating the timeline engine before building the UI layer.

## 🎯 Purpose

The playground package acts as an interactive demonstration and validation tool for the timeline engine. It:

- ✅ Demonstrates all core operations in action
- ✅ Validates immutability and pure function behavior
- ✅ Prints detailed state after each operation
- ✅ Acts as a reference for building the UI layer
- ✅ Provides a sandbox to test new features before implementation

## 📦 What's Included

```
packages/playground/
├── package.json                # Package configuration with tsx
├── tsconfig.json               # TypeScript config
├── README.md                   # Detailed playground documentation
└── src/
    └── main.ts                 # 400+ lines of demonstrations
```

## 🚀 Quick Start

### Run the Playground

```bash
# From root directory
pnpm playground
```

### Watch Mode (Rerun on Changes)

```bash
pnpm playground:watch
```

### Verify It Works

You should see output like:

```
════════════════════════════════════════════════════════════════════════════════
REEL COMPOSER - Timeline Engine Playground
════════════════════════════════════════════════════════════════════════════════

ℹ This playground demonstrates the timeline engine with pure functions
ℹ Every operation returns new state without mutating the original

────────────────────────────────────────────────────────────────────────────────
► 1. CREATE TIMELINE
────────────────────────────────────────────────────────────────────────────────

✓ Created timeline
...
```

## 📋 Operations Demonstrated

The playground demonstrates 6 core operations:

### 1. CREATE TIMELINE ✅
Creates a 2-minute 1920x1080 timeline at 30fps
```typescript
const timeline = createTimeline({
  name: 'My Video Project',
  duration: createDuration(120000),
  frameRate: 30,
  width: 1920,
  height: 1080,
});
```

### 2. CREATE AND ADD TRACKS ✅
Adds video and audio tracks to the timeline
```typescript
const videoTrack = createTrack({
  type: 'video',
  name: 'Main Video',
  index: 0,
});
let tracks = addTrack(timeline.tracks, videoTrack);
```

### 3. CREATE AND ADD CLIPS ✅
Adds video and audio clips to their respective tracks
```typescript
const videoClip = createClip({
  type: 'video',
  assetId: 'intro-footage',
  startTime: createTimePosition(0),
  duration: createDuration(5000),
});
let clips = addClip([], videoClip);
```

### 4. SPLIT CLIPS ✅
Splits a clip at a specific time point
```typescript
// Split video clip 2 at 32500ms (middle)
clips = splitClip(clips, clipId, createTimePosition(32500));
// Results in two clips: 5000-32500ms and 32500-65000ms
```

### 5. MOVE CLIPS ✅
Moves a clip to a new start time (clips auto-sort)
```typescript
// Move video clip 1 from 0ms to 65000ms
clips = moveClip(clips, clipId, createTimePosition(65000));
```

### 6. TRIM CLIPS ✅
Trims clip duration from start and/or end
```typescript
// Remove 2000ms from end
clips = trimClip(clips, clipId, {
  endTrim: createTimePosition(2000),
});
```

## 📊 State Output Format

After each operation, the playground prints the complete timeline state:

```
► TIMELINE STATE

ℹ Timeline: "My Video Project"
  ID: 1719251234567-a1b2c3d4e
  Duration: 120000ms
  Resolution: 1920x1080@30fps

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

**Legend**:
- `👁` / `🙈` - Track visibility (hidden/visible)
- `🔓` / `🔒` - Track lock state (locked/unlocked)
- `[0]` - Track index
- `ms` - Milliseconds (1000ms = 1 second)
- `Offset` - Trim start point within the clip

## 🔍 Key Validations

The playground validates:

✅ **Immutability**: Original state never changes
```typescript
const clips1 = addClip([], clip);
const clips2 = moveClip(clips1, clipId, 1000);
// clips1 is unchanged
// clips2 is new array
```

✅ **Pure Functions**: No side effects
```typescript
// Same input always produces same output
const result1 = splitClip(clips, id, time);
const result2 = splitClip(clips, id, time);
// result1.length === result2.length
```

✅ **Auto-Sorting**: Clips stay sorted by startTime
```typescript
// After every addClip, moveClip
clips[0].startTime <= clips[1].startTime <= clips[2].startTime
```

✅ **Type Safety**: Branded types prevent mixing
```typescript
// TimePosition ≠ Duration (compile error)
createClip({
  startTime: createDuration(0),  // ❌ Won't compile
  duration: createTimePosition(5000), // ❌ Won't compile
});
```

## 🎨 Output Colors

The playground uses colors for clarity:

- 🟦 **Blue** (ℹ) - Information
- 🟩 **Green** (✓) - Success
- 🟨 **Yellow** (►) - Section headers
- 🟦 **Cyan** - Major headings
- ⚫ **Dim** - Details/metadata

## 📚 Understanding the Output

### Timeline State After Split

When you split a 60-second clip at 32.5 seconds:

**Before**:
```
├─ video | 5000ms-65000ms (60000ms)
```

**After**:
```
├─ video | 5000ms-32500ms (27500ms)
└─ video | 32500ms-65000ms (32500ms)
```

The playground shows this transformation clearly.

### Offset Calculations (After Trim)

When trimming, the offset changes but startTime might not:

```
Original clip:
  startTime: 32500ms
  duration: 32500ms
  offset: 0ms

After trimming 2000ms from end:
  startTime: 32500ms (unchanged)
  duration: 30500ms (reduced)
  offset: 0ms (unchanged because we trimmed the end)
```

If you trimmed from the start:
```
After trimming 1000ms from start:
  startTime: 33500ms (increased)
  duration: 31500ms (reduced)
  offset: 1000ms (increased)
```

## 🧮 Summary Stats

At the end, the playground prints:

```
ℹ Total video clips: 3
ℹ Total video duration: 89500ms
ℹ Total audio duration: 70000ms
ℹ Tracks: 2
```

This helps understand the overall composition structure.

## 💡 Example Workflow in Code

```typescript
// Initialize
let timeline = createTimeline({
  name: 'Example',
  duration: createDuration(60000),
});

// Add track
let tracks = [];
const track = createTrack({ type: 'video', index: 0 });
tracks = addTrack(tracks, track);

// Add clip
let clips = [];
const clip = createClip({
  type: 'video',
  assetId: 'video-1',
  startTime: createTimePosition(0),
  duration: createDuration(10000),
});
clips = addClip(clips, clip);

// Edit operations
clips = moveClip(clips, clip.id, createTimePosition(5000));
clips = splitClip(clips, clips[0].id, createTimePosition(7500));
clips = trimClip(clips, clips[0].id, { 
  endTrim: createTimePosition(1000) 
});

// Final structure
const finalTimeline = {
  ...timeline,
  tracks: [{ ...track, clips }],
};
```

## 🔧 How It Works

The playground follows a simple pattern:

1. **Create** initial state (timeline, tracks)
2. **Perform** operation
3. **Print** complete state
4. **Repeat** for next operation

All operations return new state, preserving previous state for comparison.

## 📖 Code Structure

### `src/main.ts` (400+ lines)

**Utilities** (Lines 1-100):
- Color constants for console output
- `heading()` - Print section headers
- `section()` - Print subsection
- `success()`, `info()`, `timeline()` - Print different message types
- `showTimelineState()` - Pretty-print entire timeline

**Demonstrations** (Lines 100-400):
- Create timeline
- Create and add tracks
- Create and add clips
- Split clips
- Move clips
- Trim clips
- Print final state and summary

## 🎓 Learning Path

1. **Read** [packages/playground/README.md](packages/playground/README.md)
2. **Run** `pnpm playground`
3. **Study** the output carefully
4. **Review** [src/main.ts](src/main.ts) to understand how each operation works
5. **Modify** `src/main.ts` to experiment with different workflows
6. **Compare** before/after states to understand data flow

## 🚀 Next Steps

Once you understand the playground:

1. ✅ **Understand Timeline Engine** - Done by reviewing playground output
2. ⏭️ **Build UI Components** - Use playground as reference for state management
3. ⏭️ **Create Zustand Store** - Wrap these operations in a store
4. ⏭️ **Implement Undo/Redo** - Use operation history from pure functions
5. ⏭️ **Build React Timeline** - Render state from the store

## 🐛 Troubleshooting

### "Command not found: tsx"

```bash
# Install tsx globally or run:
pnpm install

# Then use pnpm:
pnpm playground
```

### "Cannot find module '@reel-composer/timeline-engine'"

```bash
# Ensure dependencies are installed
pnpm install

# Ensure monorepo is set up correctly
pnpm -r build
```

### No output appears

```bash
# Try running with node directly
node node_modules/.bin/tsx packages/playground/src/main.ts

# Or use watch mode to see errors
pnpm playground:watch
```

## 💾 Tips for Development

**Save interesting workflows**:
If you discover a useful pattern, copy it to a comment in your code for reference.

**Modify and experiment**:
Change the clip durations, add more tracks, create complex scenarios to understand limits.

**Compare outputs**:
Save output to a file and compare before/after changes:
```bash
pnpm playground > before.txt
# Make changes
pnpm playground > after.txt
# diff before.txt after.txt
```

**Debug with console.log**:
Add `console.log()` calls in `showTimelineState()` to print additional details.

## 📝 What This Validates

✅ Timeline creation works correctly
✅ Track management maintains proper indices
✅ Clip operations preserve immutability
✅ Auto-sorting by startTime works
✅ Offset calculations for trimming are accurate
✅ Split operations create valid clips
✅ Move operations maintain state consistency
✅ Type safety with branded types
✅ Error handling for invalid operations
✅ UI can build upon this solid foundation

---

The playground is your validation layer before building the UI. Spend time understanding its output, then use it as a reference when building React components!
