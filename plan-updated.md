# Plan: Foundational UI Layer for Reel Composer

## TL;DR
Build the desktop editor's MVP UI around the existing domain packages. Refactor `@reel-composer/state` so the `Timeline` object is the single source of truth, add playback/selection state and asset/clip actions, extend `timeline-engine` with a sequential-reorder helper, add an Electron media-import dialog, and create a professional-looking React layout (Header, Media, Preview, Timeline, Playback).

**Decisions**
- `timeline` is the single source of truth; tracks/clips/assets are derived from it.
- Preview panel is a placeholder; no FFmpeg/video decoding.
- Import uses a real Electron file dialog; asset durations default to 5s until FFmpeg is added.
- Custom CSS (existing token system) is extended; no Tailwind.

---

## Phase 1 — Timeline engine: sequential reorder helper
*Goal: keep clip-arrangement logic in the engine so the store stays thin.*

1. Add `reorderClipsSequentially(clips, clipId, newIndex): Clip[]` to [packages/timeline-engine/src/clip.ts](packages/timeline-engine/src/clip.ts).
   - Remove the clip from its current index, insert at `newIndex`, then recompute every clip's `startTime` so clips are back-to-back with no gaps.
   - Preserve clip IDs, durations, offsets, and transforms.
2. Add `getTotalDuration(clips): Duration` to [packages/timeline-engine/src/clip.ts](packages/timeline-engine/src/clip.ts) for summing clip durations.
3. Re-export both from [packages/timeline-engine/src/index.ts](packages/timeline-engine/src/index.ts).
4. Add tests in [packages/timeline-engine/src/__tests__/timeline.test.ts](packages/timeline-engine/src/__tests__/timeline.test.ts) (or a new `clip.test.ts`) covering:
   - reorder to start / end / middle
   - sequential start-time recalculation
   - immutability (original array unchanged)
   - total duration calculation

**Verification:** `pnpm --filter @reel-composer/timeline-engine test`

---

## Phase 2 — State store refactor (`@reel-composer/state`)
*Goal: match the requested `EditorState` shape; timeline is the only persisted project state.*

1. Replace the denormalized `tracks`/`clips` state with a single `timeline: Timeline | null`.
2. Add application state:
   - `currentTime: TimePosition`
   - `isPlaying: boolean`
   - `selectedTrackId: string | null`
   - `selectedClipId: string | null`
3. Keep undo/redo stacks (they now snapshot the whole editor state).
4. Add/rewrite actions in [packages/state/src/index.ts](packages/state/src/index.ts):
   - `createProject(name)` — create timeline with one default `video` track.
   - `loadProject(timeline)` — replace timeline, reset time/selection.
   - `saveProject()` — return current timeline.
   - `resetProject()` — clear timeline/time/selection.
   - `addAsset(asset)` — append to `timeline.assets` via `updateTimeline`.
   - `removeAsset(assetId)` — filter `timeline.assets` via `updateTimeline`.
   - `addClip(assetId)` — find asset, create video clip at end of first video track, update track clips, extend timeline duration.
   - `removeClip(clipId)` — remove from containing track, clear selection if needed, update duration.
   - `reorderClip(clipId, newIndex)` — find containing track, call `reorderClipsSequentially`, update track, update duration.
   - `selectClip(clipId | null)` / `selectTrack(trackId | null)`.
   - `setCurrentTime(time)` / `play()` / `pause()`.
   - `undo()` / `redo()`.
5. Expose derived selectors (computed from `timeline`):
   - `useAssets()` → `timeline.assets`
   - `useTracks()` → `timeline.tracks`
   - `useClips(trackId)` → `track.clips`
   - `useSelectedTrack()` / `useSelectedClip()`
   - `useTimelineDuration()` → `timeline.duration`
   - `useIsPlaying()` / `useCurrentTime()`
6. Update `useActions()` and `useTimelineStore()` hooks to expose the new API.

**Verification:** `pnpm --filter @reel-composer/state test` and `pnpm --filter @reel-composer/state type-check`

---

## Phase 3 — Electron media import
*Goal: let the renderer request video files from the OS without touching Node APIs directly.*

1. Add `MEDIA_IMPORT` channel and types to [apps/desktop/src/shared/ipc.ts](apps/desktop/src/shared/ipc.ts):
   - `MediaFileInfo { path: string; name: string }`
   - `MediaImportResult { canceled: boolean; files?: MediaFileInfo[]; error?: string }`
   - `selectMediaFiles: () => Promise<MediaImportResult>` on `DesktopAPI`
2. Expose `selectMediaFiles` in [apps/desktop/src/preload/index.ts](apps/desktop/src/preload/index.ts).
3. Implement `handleSelectMediaFiles` in [apps/desktop/src/main/main.ts](apps/desktop/src/main/main.ts) using `dialog.showOpenDialog` with filters for video files (`mp4`, `mov`, `webm`, `mkv`, etc.).

**Verification:** `pnpm --filter @reel-composer/desktop type-check`

---

## Phase 4 — React UI components (`apps/desktop/src/renderer/src/`)
*Goal: implement the requested MVP layout with clean component boundaries.*

Create the following components and refactor the app shell.

### Files to create

- `components/Header.tsx` — app title, project actions (New/Open/Save/Reset), Export button (snapshot export via existing IPC).
- `components/MediaPanel.tsx` —
  - "+ Import Video" button calling `window.desktopAPI.selectMediaFiles()`.
  - Asset list derived from `useAssets()`.
  - Placeholder thumbnails.
  - Asset duration display (default 00:05 for now).
  - Double-click or click an asset to call `addClip(asset.id)`.
  - (Drag-and-drop can be a no-op handler or simple HTML5 drag for future use.)
- `components/PreviewPanel.tsx` —
  - Placeholder video preview area.
  - Current clip label.
  - Current-time readout.
- `components/TimelinePanel.tsx` —
  - Single "Video" track row.
  - Ruler with time markers (0s, 5s, 10s…).
  - Clips rendered as proportional-width blocks based on duration vs. total duration.
  - Selected-clip highlight.
  - Click to select; keyboard or on-clip delete button to remove.
  - Buttons or drag handles to reorder clips left/right.
  - Playhead line positioned at `currentTime`.
- `components/PlaybackControls.tsx` —
  - Play/Pause button toggling `play()`/`pause()`.
  - Current time / total duration display.
  - Simple scrub bar to set `currentTime`.

### Files to modify

- [apps/desktop/src/renderer/src/App.tsx](apps/desktop/src/renderer/src/App.tsx) — replace the current 3-panel layout with:
  ```
  Header
  ┌──────────────┬─────────────────┐
  │ MediaPanel   │ PreviewPanel    │
  └──────────────┴─────────────────┘
  TimelinePanel
  PlaybackControls
  ```
- [apps/desktop/src/renderer/src/styles.css](apps/desktop/src/renderer/src/styles.css) — extend existing token-based CSS:
  - full-height flex/grid app shell
  - resizable-feeling panels (no actual resize needed for MVP)
  - timeline track, clip blocks, selected state, ruler, playhead
  - media item cards, preview placeholder, playback bar

**Verification:** `pnpm --filter @reel-composer/desktop type-check` and `pnpm desktop` for manual smoke test.

---

## Phase 5 — Integration smoke test
*Goal: confirm the new UI layer works end-to-end without touching FFmpeg/export.*

1. Launch `pnpm desktop`.
2. New project should auto-create with a video track.
3. Import a video file via the media panel → asset appears.
4. Add asset to timeline → clip appears at start with default duration.
5. Add multiple clips → clips remain sequential, total duration grows.
6. Select a clip → highlight changes.
7. Reorder a clip → positions recalculate with no gaps.
8. Remove a clip → timeline duration shrinks, remaining clips re-sequence.
9. Play/pause/scrub → `currentTime` updates in UI.
10. Save/Open project → timeline, assets, and clips persist/restore.

---

## Relevant files

- [packages/timeline-engine/src/clip.ts](packages/timeline-engine/src/clip.ts) — add `reorderClipsSequentially` and `getTotalDuration`.
- [packages/timeline-engine/src/index.ts](packages/timeline-engine/src/index.ts) — re-export new helpers.
- [packages/state/src/index.ts](packages/state/src/index.ts) — refactor store to single-source-of-truth timeline; add playback, selection, asset, and clip actions.
- [apps/desktop/src/shared/ipc.ts](apps/desktop/src/shared/ipc.ts) — add `MEDIA_IMPORT` types.
- [apps/desktop/src/preload/index.ts](apps/desktop/src/preload/index.ts) — expose `selectMediaFiles`.
- [apps/desktop/src/main/main.ts](apps/desktop/src/main/main.ts) — implement media-file dialog.
- [apps/desktop/src/renderer/src/App.tsx](apps/desktop/src/renderer/src/App.tsx) — compose new layout.
- [apps/desktop/src/renderer/src/styles.css](apps/desktop/src/renderer/src/styles.css) — layout & theme extensions.
- New components under [apps/desktop/src/renderer/src/components/](apps/desktop/src/renderer/src/components/):
  - `Header.tsx`
  - `MediaPanel.tsx`
  - `PreviewPanel.tsx`
  - `TimelinePanel.tsx`
  - `PlaybackControls.tsx`

---

## Verification checklist

- [ ] `pnpm --filter @reel-composer/timeline-engine test` passes.
- [ ] `pnpm --filter @reel-composer/state test` passes.
- [ ] `pnpm --filter @reel-composer/desktop type-check` passes.
- [ ] `pnpm lint` passes (or no new lint errors in touched files).
- [ ] Manual smoke test: import → add → reorder → remove → play/pause → save/open.

---

## Scope

**Included**
- Single-source-of-truth Zustand store refactor.
- Asset import via Electron file dialog.
- Media panel with placeholder thumbnails.
- Placeholder preview panel.
- Single video track timeline UI with proportional clip widths.
- Clip selection, removal, and sequential reordering.
- Playback controls and current-time/playhead UI (no real decoding).

**Excluded**
- FFmpeg integration, ffprobe, real video duration probing.
- Actual video export/render (Export button keeps existing JSON snapshot behavior).
- Transitions, effects, trimming, splitting, multi-track editing, audio editing, captions, AI.
- Real video playback / decoding.
- Resizable panels, advanced keybindings, drag-and-drop reorder (click-based reorder is included).
