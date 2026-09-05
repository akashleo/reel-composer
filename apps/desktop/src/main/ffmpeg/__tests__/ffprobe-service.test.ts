import { describe, it, expect } from "vitest";
import { normalizeMetadata } from "../ffprobe-service";
import type { FFprobeOutput } from "../ffprobe-service";

describe("normalizeMetadata", () => {
  it("converts duration to milliseconds", () => {
    const output: FFprobeOutput = {
      streams: [
        {
          codec_type: "video",
          codec_name: "h264",
          width: 1920,
          height: 1080,
          r_frame_rate: "30/1",
          pix_fmt: "yuv420p",
        },
      ],
      format: {
        duration: "5.283",
      },
    };

    const metadata = normalizeMetadata(output);

    expect(metadata.duration).toBe(5283);
    expect(metadata.width).toBe(1920);
    expect(metadata.height).toBe(1080);
    expect(metadata.frameRate).toBe(30);
    expect(metadata.videoCodec).toBe("h264");
    expect(metadata.audioCodec).toBeNull();
    expect(metadata.hasVideo).toBe(true);
    expect(metadata.hasAudio).toBe(false);
  });

  it("parses fractional frame rates", () => {
    const output: FFprobeOutput = {
      streams: [
        {
          codec_type: "video",
          codec_name: "h264",
          width: 1920,
          height: 1080,
          r_frame_rate: "30000/1001",
        },
      ],
    };

    const metadata = normalizeMetadata(output);

    expect(metadata.frameRate).toBeCloseTo(29.97, 2);
  });

  it("extracts audio metadata", () => {
    const output: FFprobeOutput = {
      streams: [
        {
          codec_type: "video",
          codec_name: "h264",
          width: 1920,
          height: 1080,
          r_frame_rate: "30/1",
        },
        {
          codec_type: "audio",
          codec_name: "aac",
          sample_rate: "48000",
          channel_layout: "stereo",
        },
      ],
    };

    const metadata = normalizeMetadata(output);

    expect(metadata.hasAudio).toBe(true);
    expect(metadata.audioCodec).toBe("aac");
    expect(metadata.sampleRate).toBe(48000);
    expect(metadata.channelLayout).toBe("stereo");
  });
});
