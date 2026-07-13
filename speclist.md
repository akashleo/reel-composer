# Reel Composer

A desktop-first video editor built for creating short-form content such as Instagram Reels, YouTube Shorts, TikTok videos, startup demos, educational content, and social media clips.

Unlike traditional editors, Reel Composer focuses on the most common creator workflow:

* Stitch clips together
* Add voiceovers
* Create picture-in-picture layouts
* Add animated text and infographics
* Export vertical videos

The goal is to provide a fast and simple editing experience without the complexity of professional video editing suites.

---

## Vision

Modern creators often need a lightweight tool that can quickly assemble content without dealing with advanced editing workflows.

Reel Composer aims to become the fastest way to transform raw footage into engaging short-form videos.

### Core Use Cases

* Talking-head videos
* Product demonstrations
* Educational content
* Startup launch videos
* Podcast clips
* Screen recordings
* Social media marketing content

---

## Features

### MVP

#### Project Management

* Create project
* Open existing project
* Save project
* Recent projects

#### Media Import

Supported formats:

* MP4
* MOV
* WEBM
* JPG
* PNG
* MP3
* WAV

#### Timeline Editing

* Drag and drop clips
* Reorder clips
* Trim clips
* Split clips
* Multi-track editing

Tracks:

* Video
* Audio
* Overlay
* Text

#### Preview Player

* Play / Pause
* Scrubbing
* Frame seeking
* Real-time preview

#### Picture-in-Picture

* Resize media layers
* Reposition media
* Create reaction videos
* Screen recording overlays

#### Voiceovers

* Record microphone input
* Upload narration tracks
* Volume controls

#### Text Overlays

* Custom fonts
* Positioning controls
* Opacity controls
* Animation presets

Supported animations:

* Fade In
* Fade Out
* Slide Up
* Slide Down
* Scale

#### Export

* MP4 Export
* 720x1280
* 1080x1920
* 30 FPS
* 60 FPS

---

## Future Features

### Captions

Automatic caption generation using Whisper.

Workflow:

Audio
→ Transcript
→ Editable Captions

### Templates

* Talking Head
* Podcast
* Product Demo
* News Style
* Educational Content

### Infographics

* Progress Bars
* Counters
* Bullet Lists
* Bar Charts
* Pie Charts
* Timelines

### AI Features

* Auto captions
* Silence removal
* B-roll suggestions
* Hook analysis
* Auto zoom effects

---

## Tech Stack

### Desktop

* Electron
* React
* TypeScript
* Vite
* Tailwind CSS

### State Management

* Zustand

### Rendering

* Remotion
* FFmpeg

### Storage

* JSON-based project files

---

## Architecture

apps/
├── desktop
├── renderer

packages/
├── timeline-engine
├── shared-types
├── remotion-compositions
├── ffmpeg-service

---

## System Design

### Editing Flow

User Actions
↓
Timeline State
↓
React UI
↓
Remotion Preview

### Export Flow

Timeline JSON
↓
Remotion Composition
↓
Frame Rendering
↓
FFmpeg
↓
MP4 Export

---

## Project Structure

src/

components/
├── timeline
├── preview
├── media-bin
├── properties-panel
├── toolbar

features/
├── projects
├── timeline
├── media
├── export
├── voiceover

store/
├── project-store
├── timeline-store

services/
├── ffmpeg
├── file-system
├── renderer

types/
├── project
├── timeline
├── clip

---

## Timeline Data Model

```ts
type Project = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  settings: ProjectSettings;
  timeline: Timeline;
};

type Timeline = {
  tracks: Track[];
};

type Track = {
  id: string;
  type: "video" | "audio" | "overlay" | "text";
  clips: Clip[];
};

type Clip = {
  id: string;
  type: ClipType;
  startTime: number;
  duration: number;
  sourceId?: string;
  transform: Transform;
};

type Transform = {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
};
```

---

## UI Layout

+--------------------------------------------------+
| Toolbar                                          |
+--------------------------------------------------+

| Media Bin | Preview Window | Properties Panel    |

+--------------------------------------------------+

| Timeline                                             |
| ---------------------------------------------------- |
| Video Track                                          |
| Audio Track                                          |
| Overlay Track                                        |
| Text Track                                           |
| +--------------------------------------------------+ |

---

## Keyboard Shortcuts

| Shortcut         | Action       |
| ---------------- | ------------ |
| Space            | Play / Pause |
| Delete           | Remove Clip  |
| Ctrl + S         | Save Project |
| Ctrl + Z         | Undo         |
| Ctrl + Shift + Z | Redo         |
| S                | Split Clip   |

---

## Development Roadmap

### Milestone 1

* Electron setup
* React setup
* Project creation
* File import
* Save/Open project

### Milestone 2

* Timeline implementation
* Drag and drop
* Clip trimming
* Clip splitting

### Milestone 3

* Preview player
* Layer transforms
* Picture-in-picture

### Milestone 4

* Voice recording
* Text overlays
* Animation presets

### Milestone 5

* Export pipeline
* FFmpeg integration
* MP4 rendering

---

## Long-Term Goal

Create a creator-focused video editor that sits between simple online editors and professional software, enabling users to build engaging short-form content in minutes rather than hours.
