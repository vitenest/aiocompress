/** Video through the browser's own (usually hardware) encoders: many times faster than FFmpeg in the browser. */
import {
  ALL_FORMATS, BlobSource, BufferTarget, canEncodeAudio, canEncodeVideo, Conversion, Input,
  MkvOutputFormat, MovOutputFormat, Mp4OutputFormat, MpegTsOutputFormat, OggOutputFormat, Output, StreamTarget, Quality, WebMOutputFormat,
} from 'mediabunny';
import type { ConversionVideoOptions, OutputFormat } from 'mediabunny';
import { toBlob } from './bytes';
import { createStored, removeStored } from './storage';
import { drawCue } from './subtitles';
import type { Cue } from './subtitles';
import type { Settings } from './types';

const LARGE = 1024 ** 3;

/** An index at the front makes a video start faster online, but needs the whole result in memory. */
const FORMATS: Record<string, (large: boolean) => OutputFormat> = {
  mp4: (large) => new Mp4OutputFormat({ fastStart: large ? false : 'in-memory' }),
  m4v: (large) => new Mp4OutputFormat({ fastStart: large ? false : 'in-memory' }),
  mov: (large) => new MovOutputFormat({ fastStart: large ? false : 'in-memory' }),
  mkv: () => new MkvOutputFormat(),
  webm: () => new WebMOutputFormat(),
  ts: () => new MpegTsOutputFormat(),
  mts: () => new MpegTsOutputFormat(),
};

/** video: kbps for 1080p at 30 frames a second; ratio: most it may use of the original bitrate; audio: kbps */
const LEVELS: Record<string, { video: number; ratio: number; audio: number }> = {
  'Fastest': { video: 7000, ratio: 0.85, audio: 192 },
  'Fast': { video: 5500, ratio: 0.7, audio: 160 },
  'Balanced': { video: 4000, ratio: 0.55, audio: 128 },
  'High Compression': { video: 2400, ratio: 0.4, audio: 96 },
  'Maximum Compression': { video: 1300, ratio: 0.25, audio: 64 },
};

const even = (value: number) => Math.max(2, Math.round(value / 2) * 2);

/** Too few bits for a picture size looks worse than a smaller, clean picture. */
export function sideForBitrate(kbps: number, width: number, height: number, fps: number, limit?: number): number | undefined {
  const side = Math.min(width, height);
  let short = limit;
  for (const h of [1080, 720, 480, 360, 240]) {
    const now = Math.min(short ?? Infinity, side);
    const pixels = width * height * (now / side) ** 2;
    if ((kbps * 1000) / (pixels * fps) >= 0.035) break;
    if (h < now) short = h;
  }
  return short;
}

/** Returns null when this browser or this file needs FFmpeg instead. `resized` tells whether the picture size changed; `note` is for the user. */
export async function encodeWithBrowser(
  file: Blob, outExt: string, s: Settings, cues: Cue[] | null, onProgress: (fraction: number) => void,
): Promise<{ blob: Blob; resized: boolean; note?: string } | null> {
  // The older-device option needs an exact H.264 profile, which browsers don't let us choose
  if (!FORMATS[outExt] || s.compat || typeof VideoEncoder === 'undefined') return null;

  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  try {
    if (!(await input.canRead())) return null;
    const video = await input.getPrimaryVideoTrack();
    if (!video || !(await video.canDecode())) return null;
    const audio = await input.getAudioTracks();
    for (const track of audio) if (!(await track.canDecode())) return null;

    const [width, height, duration] = [await video.getDisplayWidth(), await video.getDisplayHeight(), await input.computeDuration()];
    if (!duration) return null;
    const fps = Math.min(120, (await video.computePacketStats(100)).averagePacketRate || 25);
    const codec = outExt === 'webm' ? 'vp9' : 'avc';
    const audioCodec = outExt === 'webm' ? 'opus' : 'aac';
    const level = LEVELS[s.level];
    const sourceKbps = (file.size * 8) / duration / 1000;

    let audioKbps = level.audio;
    let videoKbps: number;
    let short = s.maxHeight;
    if (s.targetRatio) {
      const total = sourceKbps * s.targetRatio * 0.97;
      audioKbps = Math.max(32, Math.min(128, Math.round(total * 0.15)));
      videoKbps = Math.max(40, Math.round(total - audioKbps * audio.length));
      short = sideForBitrate(videoKbps, width, height, fps, short);
    } else if (s.maxBitrate) {
      videoKbps = Math.min(s.maxBitrate, sourceKbps * 0.95);
    } else {
      // A chosen quality of 1-100 runs from about 600 to 12000 kbps at 1080p
      const base = s.customQuality ? 600 * 20 ** (s.customQuality / 100) : level.video;
      const ratio = s.customQuality ? 0.2 + (s.customQuality / 100) * 0.7 : level.ratio;
      const share = Math.min(1, (short ?? Infinity) / Math.min(width, height));
      // Larger pictures need fewer bits per pixel
      if (s.goal) audioKbps = Math.max(32, Math.min(audioKbps, Math.round(sourceKbps * ratio * 0.3)));
      const wanted = base * ((width * height * share ** 2 * fps) / (1920 * 1080 * 30)) ** 0.75;
      videoKbps = Math.max(40, Math.min(wanted, sourceKbps * ratio - (audio.length ? audioKbps : 0)));
    }

    if (!s.targetRatio && s.level === 'Maximum Compression' && s.goal) {
      short = Math.max(360, sideForBitrate(videoKbps, width, height, fps, short) ?? Infinity);
    }

    const resized = !!short && short < Math.min(width, height);
    const scale = resized ? even(short!) / Math.min(width, height) : 1;
    const size = { width: even(width * scale), height: even(height * scale) };
    const channels = Math.min(2, ...(await Promise.all(audio.map((t) => t.getNumberOfChannels()))));

    if (audio.length && !(await canEncodeAudio(audioCodec, { numberOfChannels: channels, sampleRate: 48000, bitrate: audioKbps * 1000 }))) {
      if (audioCodec !== 'aac') return null;
      const { registerAacEncoder } = await import('@mediabunny/aac-encoder');
      registerAacEncoder();
    }

    const encode = async (from: number, to: number) => {
      const quality = new Quality({ bitrate: Math.round(videoKbps * 1000) });
      if (!(await canEncodeVideo(codec, { ...size, quality }))) return null;
      const stored = file.size > LARGE ? await createStored().catch(() => null) : null;
      const target = stored ? new StreamTarget(stored.writable, { chunked: true }) : new BufferTarget();
      const options: ConversionVideoOptions = {
        codec, quality, forceTranscode: true, keyFrameInterval: 5, ...size, fit: 'fill',
      };
      if (cues?.length) {
        const canvas = new OffscreenCanvas(size.width, size.height);
        const ctx = canvas.getContext('2d')!;
        options.allowTransformationMetadata = false;
        options.process = (sample) => {
          sample.draw(ctx, 0, 0, size.width, size.height);
          const cue = cues.find((c) => sample.timestamp >= c.start && sample.timestamp < c.end);
          if (cue) drawCue(ctx, cue, size.width, size.height);
          return canvas;
        };
      }
      const conversion = await Conversion.init({
        input,
        output: new Output({ format: FORMATS[outExt](!!stored), target }),
        video: options,
        audio: { codec: audioCodec, quality: new Quality({ bitrate: audioKbps * 1000 }), numberOfChannels: channels, sampleRate: 48000, forceTranscode: true },
        tags: s.keepMetadata ? undefined : {},
        showWarnings: false,
      });
      if (!conversion.isValid || conversion.discardedTracks.some((d) => d.track.type !== 'subtitle')) return null;
      conversion.onProgress = (p) => onProgress(from + (to - from) * p);
      await conversion.execute();
      return target instanceof BufferTarget ? toBlob([new Uint8Array(target.buffer!)], file.type) : stored!.getFile();
    };
    let blob = await encode(0, 1);
    // Encoders can overshoot, above all on short clips: correct the bitrate.
    for (let i = 0; blob && s.targetRatio && i < 3 && blob.size > file.size * s.targetRatio * 1.02; i++) {
      videoKbps = Math.max(30, videoKbps * ((file.size * s.targetRatio) / blob.size) * 0.93);
      await removeStored(blob);
      blob = await encode(0.5, 1);
    }
    // The same for a level that hardly saved anything
    if (blob && s.goal && blob.size > file.size * 0.7 && blob.size > file.size * level.ratio * 1.15) {
      videoKbps = Math.max(40, videoKbps * ((file.size * level.ratio) / blob.size) * 0.93);
      const smaller = await encode(0.5, 1);
      if (smaller && smaller.size < blob.size) {
        await removeStored(blob);
        blob = smaller;
      }
    }
    const note = resized && s.goal ? `was resized from ${width} × ${height} to ${size.width} × ${size.height} to save more space.` : undefined;
    return blob && { blob, resized, note };
  } finally {
    input.dispose();
  }
}

/** Opus audio. Null when the browser can't encode it. */
export async function encodeOpus(file: Blob, kbps: number, keepTags: boolean, onProgress: (fraction: number) => void): Promise<Blob | null> {
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  try {
    const target = new BufferTarget();
    const conversion = await Conversion.init({
      input,
      output: new Output({ format: new OggOutputFormat(), target }),
      video: { discard: true },
      audio: { codec: 'opus', quality: new Quality({ bitrate: kbps * 1000 }), sampleRate: 48000, forceTranscode: true },
      tags: keepTags ? undefined : {},
      showWarnings: false,
    });
    if (!conversion.isValid) return null;
    conversion.onProgress = onProgress;
    await conversion.execute();
    return toBlob([new Uint8Array(target.buffer!)], file.type);
  } finally {
    input.dispose();
  }
}
