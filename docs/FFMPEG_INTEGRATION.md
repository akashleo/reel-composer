# FFmpeg Integration

This document describes the FFmpeg media-processing layer integrated into Reel Composer.

## Architecture

```
React UI
   ↓
Zustand Editor Store
   ↓
@reel-composer/timeline-engine / shared-types
   ↓
Electron IPC (preload → main)
   ↓
FFmpeg Service Layer  (apps/desktop/src/main/ffmpeg)
   ↓
FFmpeg / FFprobe binaries
```

The React renderer never spawns processes, builds command strings, or accesses the filesystem directly. It communicates with the main process through narrowly typed IPC APIs exposed in `window.desktopAPI`.

## Files Created / Modified

### New files

- `apps/desktop/src/main/ffmpeg/index.ts` — public exports for the FFmpeg layer
- `apps/desktop/src/main/ffmpeg/types.ts` — `MediaMetadata`, `ExportTimelineRequest`, `ExportResult`, `ExportProgress`
- `apps/desktop/src/main/ffmpeg/ffmpeg-resolver.ts` — `getFFmpegPath()` / `getFFprobePath()`
- `apps/desktop/src/main/ffmpeg/process.ts` — safe `spawn()` wrapper with progress parsing and cancellation
- `apps/desktop/src/main/ffmpeg/ffprobe-service.ts` — `probeMedia()` and metadata normalization
- `apps/desktop/src/main/ffmpeg/ffmpeg-service.ts` — `exportTimeline()` and `cancelExport()`
- `apps/desktop/src/main/ffmpeg/concat.ts` — concat manifest writing, compatibility check, argument builders
- `apps/desktop/src/main/ffmpeg/progress.ts` — FFmpeg progress parsing helpers
- `apps/desktop/src/main/ffmpeg/__tests__/*.test.ts` — unit tests
- `apps/desktop/vitest.config.ts` — Vitest configuration for the desktop package
- `docs/FFMPEG_INTEGRATION.md` — this document

### Modified files

- `packages/shared-types/src/types.ts` — added `AssetProbeMetadata`, `frameRate`, and `probe` fields to `Asset`
- `packages/shared-types/src/schema.ts` — added `AssetProbeMetadataSchema` and extended `AssetSchema`
- `packages/state/src/index.ts` — added export state (`exportStatus`, `exportProgress`, `exportOutputPath`, `exportError`) and actions
- `apps/desktop/src/shared/ipc.ts` — added `EXPORT_TIMELINE`, `EXPORT_PROGRESS`, `CANCEL_EXPORT`, `PROBE_MEDIA`, `getMediaUrl`
- `apps/desktop/src/preload/index.ts` — exposed new IPC methods to the renderer
- `apps/desktop/src/main/main.ts` — registered new IPC handlers and the `reelmedia://` custom protocol
- `apps/desktop/src/renderer/src/components/Header.tsx` — real export flow with save dialog, progress, cancel
- `apps/desktop/src/renderer/src/components/MediaPanel.tsx` — real FFprobe-based import with per-file status
- `apps/desktop/src/renderer/src/components/PreviewPanel.tsx` — minimal video preview using the `reelmedia://` protocol
- `apps/desktop/src/renderer/src/styles.css` — styles for import status, export progress, and preview video
- `apps/desktop/package.json` — added `test` script and `vitest` dev dependency
- `package.json` — updated `pretest` to build dependent packages

## FFmpeg Development Setup

For development, install FFmpeg and FFprobe on your system and ensure they are available on `PATH`.

### macOS

```bash
brew install ffmpeg
```

### Windows (Chocolatey)

```powershell
choco install ffmpeg
```

### Windows (winget)

```powershell
winget install Gyan.FFmpeg
```

### Linux

```bash
sudo apt update && sudo apt install ffmpeg
```

Verify:

```bash
ffmpeg -version
ffprobe -version
```

## How FFmpeg Is Resolved

`ffmpeg-resolver.ts` resolves binaries in this order:

1. `FFMPEG_PATH` / `FFPROBE_PATH` environment variables
2. Explicit paths passed as options
3. Bundled binaries in configured search directories (future packaging)
4. System `PATH` fallback (development)

Production applications should bundle platform-specific binaries and add their directory to `bundleSearchPaths`. No other code needs to change.

## How Import → Probe Works

1. User clicks **+ Import** in `MediaPanel`.
2. Renderer calls `window.desktopAPI.selectMediaFiles()`.
3. Main process opens a native file dialog and returns selected paths.
4. Renderer probes each file in parallel with `window.desktopAPI.probeMedia(path)`.
5. Main process runs `ffprobe -v error -print_format json -show_streams -show_format <path>`.
6. `ffprobe-service.ts` normalizes the output (duration is converted to milliseconds).
7. Renderer builds an `Asset` with `duration`, `width`, `height`, `frameRate`, and `probe` metadata.
8. Asset is added to the timeline via `addAsset()`.
9. UI shows per-file probing status (`...`, `✓`, `✕`).

If probing fails for one file, the other files still import and the failing file shows an error.

## How Export Works

1. User clicks **Export** in `Header`.
2. Renderer validates that at least one video clip exists.
3. Renderer calls `window.desktopAPI.exportProject()` to open a native save dialog (defaults to `.mp4`).
4. Renderer calls `window.desktopAPI.exportTimeline({ timeline, outputPath })`.
5. Main process creates a temporary workspace in `tmpdir()`.
6. Main process collects video clips from the timeline in order.
7. `canDirectConcat()` checks whether all sources share codec, resolution, frame rate, pixel format, sample rate, and channel layout.
8. **Compatible path**: writes a concat manifest and runs `ffmpeg -f concat -safe 0 -i concat.txt -c:v copy -c:a copy output.mp4`.
9. **Incompatible path**: normalizes each clip to H.264 + AAC at the timeline resolution and frame rate, then concatenates.
10. Temporary workspace is cleaned up.
11. Renderer receives the result and updates the export state.

## How Progress / Cancellation Works

- FFmpeg is invoked with `-progress pipe:1`, sending machine-readable progress to stdout.
- `process.ts` parses `out_time_ms` lines.
- Main process forwards `{ percent, currentTimeMs }` to the renderer via `EXPORT_PROGRESS` IPC events.
- `Header.tsx` subscribes to these events and updates the Zustand store.
- The header shows a progress bar and a **Cancel** button during export.
- Clicking **Cancel** invokes `window.desktopAPI.cancelExport()`, which aborts the `AbortSignal` and kills the FFmpeg process.
- The export resolves with `status: "cancelled"` and the UI returns to idle.

## Commands

```bash
# Install dependencies
pnpm install

# Run the desktop application in development mode
pnpm desktop

# Run all tests
pnpm test

# Run desktop tests only
pnpm --filter @reel-composer/desktop test

# Type-check the desktop package
pnpm --filter @reel-composer/desktop type-check

# Build the desktop package
pnpm --filter @reel-composer/desktop build
```

## Tests Added

Located in `apps/desktop/src/main/ffmpeg/__tests__/`:

- `concat.test.ts` — compatibility checks, manifest path escaping, direct concat args, normalization args
- `ffprobe-service.test.ts` — duration-to-ms conversion, frame-rate parsing, audio metadata extraction
- `progress.test.ts` — progress-line parsing and percentage calculation
- `process.test.ts` — safe command execution, process kill, progress callback (uses `node` as a stand-in command)
- `ffmpeg-service.test.ts` — timeline export preparation preserves clip order and skips unprobed assets

These tests do not require actual FFmpeg binaries.

## Known Limitations

- Advanced editing features (trimming, splitting, transitions, effects, multiple video tracks, keyframes, etc.) are intentionally out of scope.
- The normalization path assumes each input has at most one video stream and, if present, one audio stream. Multi-stream files may need additional handling in the future.
- Filter-complex paths are passed as raw strings; files containing `:` or `;` in paths may require additional escaping for the normalization path.
- The preview uses a custom `reelmedia://` protocol. Only files reachable by the renderer through that protocol can be previewed.
- Production binaries are not bundled yet; development relies on system FFmpeg or `FFMPEG_PATH` / `FFPROBE_PATH`.
- Thumbnail generation, waveform generation, proxy media, and GPU acceleration are not implemented.
