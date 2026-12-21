import { withFFmpeg } from './ffmpeg';
import type { ProbeStream, Session } from './ffmpeg';
import { bytesOf } from './bytes';
import { cuePicture, parseCues } from './subtitles';
import type { Cue } from './subtitles';
import { encodeOpus, encodeWithBrowser, sideForBitrate } from './webcodecs';
import { UserError } from './types';
import type { Output, Task } from './types';

interface VideoTarget { v: string; a: string; sub?: string; muxer: string }

const VIDEO: Record<string, VideoTarget> = {
  mp4: { v: 'libx264', a: 'aac', sub: 'mov_text', muxer: 'mp4' },
  m4v: { v: 'libx264', a: 'aac', sub: 'mov_text', muxer: 'mp4' },
  mov: { v: 'libx264', a: 'aac', sub: 'mov_text', muxer: 'mov' },
  mkv: { v: 'libx264', a: 'aac', sub: 'any', muxer: 'matroska' },
  '3gp': { v: 'libx264', a: 'aac', muxer: '3gp' },
  ts: { v: 'libx264', a: 'aac', muxer: 'mpegts' },
  mts: { v: 'libx264', a: 'aac', muxer: 'mpegts' },
  flv: { v: 'libx264', a: 'aac', muxer: 'flv' },
  avi: { v: 'libx264', a: 'libmp3lame', muxer: 'avi' },
  webm: { v: 'libvpx', a: 'libvorbis', sub: 'webvtt', muxer: 'webm' },
  wmv: { v: 'wmv2', a: 'wmav2', muxer: 'asf' },
  ogv: { v: 'libtheora', a: 'libvorbis', muxer: 'ogg' },
};

interface AudioTarget { a: string; min?: number; max?: number; muxer: string; cover?: boolean; lossless?: boolean; pcm?: boolean }

const AUDIO: Record<string, AudioTarget> = {
  mp3: { a: 'libmp3lame', min: 32, max: 320, muxer: 'mp3', cover: true },
  aac: { a: 'aac', min: 24, max: 320, muxer: 'adts' },
  m4a: { a: 'aac', min: 24, max: 320, muxer: 'ipod', cover: true },
  ogg: { a: 'libvorbis', min: 48, max: 320, muxer: 'ogg' },
  // The libopus inside FFmpeg's web version crashes; this one only runs where the browser has no Opus encoder
  opus: { a: 'opus', min: 32, max: 256, muxer: 'opus' },
  wma: { a: 'wmav2', min: 32, max: 256, muxer: 'asf' },
  flac: { a: 'flac', lossless: true, muxer: 'flac', cover: true },
  wav: { a: 'pcm_s16le', pcm: true, muxer: 'wav' },
  aiff: { a: 'pcm_s16be', pcm: true, muxer: 'aiff' },
  au: { a: 'pcm_s16be', pcm: true, muxer: 'au' },
};

const PRESETS: Record<string, { crf: number; preset: string; audio: number; ratio: number }> = {
  'Fastest': { crf: 23, preset: 'ultrafast', audio: 192, ratio: 0.85 },
  'Fast': { crf: 26, preset: 'superfast', audio: 160, ratio: 0.7 },
  'Balanced': { crf: 28, preset: 'veryfast', audio: 128, ratio: 0.55 },
  'High Compression': { crf: 32, preset: 'faster', audio: 96, ratio: 0.4 },
  'Maximum Compression': { crf: 38, preset: 'fast', audio: 64, ratio: 0.25 },
};

const TEXT_SUBS = new Set(['subrip', 'ass', 'ssa', 'webvtt', 'mov_text', 'text']);
const SUBTITLE_TYPES: Record<string, string> = { srt: 'srt', ass: 'ass', ssa: 'ass', vtt: 'webvtt' };

async function probe(session: Session, path: string) {
  let info;
  try {
    info = await session.probe(path);
  } catch {
    info = {};
  }
  const streams = info.streams ?? [];
  if (!streams.length) throw new UserError('This media file could not be read. It may be damaged or in an unsupported format.');
  session.duration = Number(info.format?.duration) || 0;
  return {
    video: streams.find((x) => x.codec_type === 'video' && !x.disposition?.attached_pic),
    audio: streams.filter((x) => x.codec_type === 'audio'),
    subs: streams.filter((x) => x.codec_type === 'subtitle'),
    duration: session.duration,
    bitrate: Number(info.format?.bit_rate) || 0,
  };
}

/* ---------- Video ---------- */

type Info = Awaited<ReturnType<typeof probe>>;

/** Selectable subtitles: which streams to add, and as what. */
function softSubtitles(task: Task, info: Info, outExt: string) {
  const { settings: s, warnings, name } = task;
  const target = VIDEO[outExt];
  const codec = target.sub === 'any' ? { SRT: 'srt', ASS: 'ass', SSA: 'ass', VTT: 'webvtt' }[s.subtitles.format] : target.sub;
  if (!codec) {
    warnings.push(`${outExt.toUpperCase()} files cannot hold selectable subtitles. Choose MP4, or burn them in.`);
    return null;
  }
  if (s.subtitles.action === 'Upload') return { codec, streams: null };
  const usable = info.subs.filter((x) => TEXT_SUBS.has(x.codec_name));
  if (usable.length < info.subs.length) warnings.push(`Picture-based subtitles in ${name} could not be copied.`);
  return usable.length ? { codec, streams: usable.map((x) => x.index) } : null;
}

async function burnCues(task: Task, session: Session, info: Info): Promise<Cue[] | null> {
  const { settings: s, warnings, name } = task;
  let data: Uint8Array;
  if (s.subtitles.action === 'Upload') {
    data = await bytesOf(s.subtitleFile!);
  } else {
    const stream = info.subs.find((x) => TEXT_SUBS.has(x.codec_name));
    if (!stream) {
      warnings.push(`The subtitles in ${name} are pictures and could not be burned in.`);
      return null;
    }
    await session.run(['-i', '/in/source', '-map', `0:${stream.index}`, '-c:s', 'srt', '-f', 'srt', '/tmp/burn.srt']);
    data = await bytesOf(await session.read('/tmp/burn.srt'));
  }
  const cues = parseCues(data);
  if (!cues.length) throw new UserError('The subtitle file could not be read.');
  return cues;
}

/** Writes the cues as a slideshow of transparent pictures that FFmpeg can lay over the video. */
async function writeCueSlides(session: Session, cues: Cue[], width: number, height: number, duration: number) {
  await session.write('/tmp/blank.png', await cuePicture(null, width, height));
  const list = ['ffconcat version 1.0'];
  const slide = (file: string, length: number) => list.push(`file ${file}`, `duration ${length.toFixed(3)}`);
  let time = 0;
  for (const [i, cue] of cues.entries()) {
    const start = Math.max(time, cue.start);
    if (start >= duration || cue.end <= start) continue;
    if (start > time) slide('/tmp/blank.png', start - time);
    await session.write(`/tmp/cue${i}.png`, await cuePicture(cue, width, height));
    slide(`/tmp/cue${i}.png`, cue.end - start);
    time = cue.end;
  }
  slide('/tmp/blank.png', Math.max(0.1, duration - time));
  await session.write('/tmp/cues.txt', new TextEncoder().encode(list.join('\n')));
}

async function encodeWithFFmpeg(task: Task, session: Session, info: Info, outExt: string, cues: Cue[] | null, soft: ReturnType<typeof softSubtitles>) {
  const { settings: s, file } = task;
  const target = VIDEO[outExt];
  const p = PRESETS[s.level];
  const video = info.video as ProbeStream & { width: number; height: number };
  const { width, height } = video;
  const [fa, fb] = String(video.avg_frame_rate || '25/1').split('/').map(Number);
  const fps = fa && fb ? Math.min(120, fa / fb) : 25;
  const sourceKbps = (info.bitrate || (info.duration ? (file.size * 8) / info.duration : 0)) / 1000;

  let audioKbps = p.audio;
  let videoKbps: number | undefined; // set when a bitrate must be hit
  let short = s.maxHeight; // "720p" limits the shorter side, so portrait video works too
  if (s.targetRatio && info.duration) {
    const total = ((file.size * s.targetRatio * 8) / info.duration / 1000) * 0.97;
    audioKbps = Math.max(32, Math.min(128, Math.round(total * 0.15)));
    videoKbps = Math.max(40, Math.round(total - audioKbps * info.audio.length));
  } else if (target.v === 'wmv2' || target.v === 'libtheora') {
    // These old encoders have no constant-quality mode.
    videoKbps = Math.max(100, Math.round((sourceKbps || 2000) * (s.customQuality ? s.customQuality / 100 : p.ratio)));
  }
  if (s.maxBitrate && videoKbps) videoKbps = Math.min(videoKbps, s.maxBitrate);
  if (s.targetRatio && videoKbps) short = sideForBitrate(videoKbps, width, height, fps, short);

  const resized = !!short && short < Math.min(width, height);
  let scale = 'scale=trunc(iw/2)*2:trunc(ih/2)*2';
  if (resized) {
    const side = Math.floor(short! / 2) * 2;
    scale = `scale='if(gt(iw,ih),-2,${side})':'if(gt(iw,ih),${side},-2)'`;
  }

  const inputs = ['-i', '/in/source'];
  let picture = ['-map', `0:${video.index}`, '-vf', scale];
  if (cues) {
    await writeCueSlides(session, cues, width, height, info.duration);
    inputs.push('-f', 'concat', '-safe', '0', '-i', '/tmp/cues.txt');
    picture = ['-filter_complex', `[0:${video.index}][1:v]overlay=eof_action=pass,${scale}[out]`, '-map', '[out]'];
  }
  const extra = ['-map', '0:a?'];
  if (soft?.streams) extra.push(...soft.streams.flatMap((i) => ['-map', `0:${i}`]), '-c:s', soft.codec);
  else if (soft) {
    inputs.push('-f', SUBTITLE_TYPES[subtitleExt(task)], '-i', '/in/subtitle');
    extra.push('-map', `${cues ? 2 : 1}:0`, '-c:s', soft.codec);
  } else extra.push('-sn');

  const crf = s.customQuality ? Math.round(45 - ((s.customQuality - 1) * 27) / 99) : p.crf;
  const v = ['-c:v', target.v, '-pix_fmt', 'yuv420p'];
  if (target.v === 'libx264') {
    v.push('-preset', p.preset);
    if (s.compat) v.push('-profile:v', 'baseline');
    if (!videoKbps) v.push('-crf', String(crf));
  } else if (target.v === 'libvpx') { // the VP9 encoder crashes in FFmpeg's web version
    v.push('-deadline', 'realtime', '-cpu-used', '4');
    if (!videoKbps) {
      const limit = s.maxBitrate ?? Math.max(200, Math.round((sourceKbps || 4000) * p.ratio));
      v.push('-crf', String(Math.min(60, crf)), '-b:v', `${limit}k`);
    }
  }
  if (videoKbps) v.push('-b:v', `${videoKbps}k`);
  else if (s.maxBitrate && target.v === 'libx264') v.push('-maxrate', `${s.maxBitrate}k`, '-bufsize', `${s.maxBitrate * 2}k`);

  const a = ['-c:a', target.a, '-b:a', `${target.a === 'libvorbis' ? Math.max(64, audioKbps) : audioKbps}k`];
  if (target.a === 'libmp3lame' || target.a === 'wmav2' || s.compat) {
    a.push('-ar', '44100', '-ac', '2');
  } else if (info.audio.some((x) => (x.channels ?? 0) > 2)) a.push('-ac', '2');

  const encode = async (bitrate?: number) => {
    await session.run([
      ...inputs, ...picture, ...extra, ...v, ...(bitrate ? ['-b:v', `${bitrate}k`] : []), ...a,
      '-max_muxing_queue_size', '4096', ...tail(task, outExt), '/tmp/out',
    ]);
    return session.read('/tmp/out');
  };
  let blob = await encode();
  // Encoders can overshoot on short clips: correct the bitrate.
  for (let i = 0; s.targetRatio && videoKbps && i < 2 && blob.size > file.size * s.targetRatio * 1.03; i++) {
    videoKbps = Math.max(30, Math.floor(videoKbps * ((file.size * s.targetRatio) / blob.size) * 0.95));
    blob = await encode(videoKbps);
  }
  return { blob, resized };
}

const subtitleExt = (task: Task) => task.settings.subtitleFile!.name.split('.').pop()!.toLowerCase();

function tail(task: Task, outExt: string): string[] {
  return [
    '-map_metadata', task.settings.keepMetadata ? '0' : '-1',
    ...(['mp4', 'm4v', 'mov'].includes(outExt) ? ['-movflags', '+faststart'] : []),
    '-f', VIDEO[outExt].muxer,
  ];
}

export async function compressVideo(task: Task): Promise<Output> {
  const { settings: s, ext, file, warnings, name, onProgress } = task;
  const outExt = { MP4: 'mp4', WebM: 'webm', MOV: 'mov' }[s.format] || ext;
  if (!VIDEO[outExt]) return null;
  const converting = outExt !== ext;
  const wantsSubs = s.subtitles.action === 'Copy from Original' || (s.subtitles.action === 'Upload' && !!s.subtitleFile);
  if (wantsSubs && s.subtitleFile && !SUBTITLE_TYPES[subtitleExt(task)]) {
    throw new UserError('Subtitles must be an SRT, ASS, SSA or VTT file.');
  }
  const inputs = [{ name: 'source', data: file }, ...(s.subtitleFile ? [{ name: 'subtitle', data: s.subtitleFile as Blob }] : [])];

  let cues: Cue[] | null = null;
  let soft: ReturnType<typeof softSubtitles> = null;
  if (wantsSubs) {
    await withFFmpeg(inputs, () => {}, async (session) => {
      const info = await probe(session, '/in/source');
      if (s.subtitles.action === 'Copy from Original' && !info.subs.length) warnings.push(`${name} has no subtitles to copy.`);
      else if (s.subtitles.hard) cues = await burnCues(task, session, info);
      else soft = softSubtitles(task, info, outExt);
    });
  }

  const fast = await encodeWithBrowser(file, outExt, s, cues, onProgress).catch((err) => {
    console.warn('[compress] The browser encoder could not handle this video, using FFmpeg:', err);
    return null;
  });
  if (fast?.note) warnings.push(`${name} ${fast.note}`);
  let result: { blob: Blob; resized: boolean } | null = fast;
  if (!fast || soft) {
    result = await withFFmpeg([...inputs, ...(fast ? [{ name: 'encoded', data: fast.blob }] : [])], onProgress, async (session) => {
      const info = await probe(session, '/in/source');
      if (!info.video) throw new UserError('No video was found in this file.');
      if (!fast) return encodeWithFFmpeg(task, session, info, outExt, cues, soft);
      // Already encoded: only add the selectable subtitles
      const own = soft!.streams;
      await session.run([
        '-i', '/in/encoded', ...(own ? ['-i', '/in/source'] : ['-f', SUBTITLE_TYPES[subtitleExt(task)], '-i', '/in/subtitle']),
        '-map', '0', ...(own ? own.flatMap((i) => ['-map', `1:${i}`]) : ['-map', '1:0']),
        '-c', 'copy', '-c:s', soft!.codec, ...tail(task, outExt), '/tmp/out',
      ]);
      return { blob: await session.read('/tmp/out'), resized: fast.resized };
    });
  }

  // Never hand back something bigger than the original unless its content had to change.
  if (result!.blob.size >= file.size && !converting && !cues && !soft && !result!.resized && !s.compat) {
    if (s.keepMetadata) return null;
    return { ext, blob: await copyStreams(task, ['-map', '0:v:0', '-map', '0:a?', '-sn'], tail(task, outExt)) };
  }
  return { ext: outExt, blob: result!.blob };
}

/** Copy the streams untouched, leaving the metadata behind. */
function copyStreams(task: Task, maps: string[], end: string[]): Promise<Blob> {
  return withFFmpeg([{ name: 'source', data: task.file }], task.onProgress, async (session) => {
    await session.run(['-i', '/in/source', ...maps, '-c', 'copy', ...end, '/tmp/out']);
    return session.read('/tmp/out', task.file.type);
  });
}

/* ---------- Audio ---------- */

export async function compressAudio(task: Task): Promise<Output> {
  const { settings: s, ext, file, onProgress } = task;
  const target = AUDIO[ext === 'aif' ? 'aiff' : ext];
  if (!target) return null;
  const keepCover = target.cover && s.keepMetadata;
  const end = ['-map_metadata', s.keepMetadata ? '0' : '-1', '-f', target.muxer];

  return withFFmpeg([{ name: 'source', data: file }], onProgress, async (session) => {
    const info = await probe(session, '/in/source');
    const stream = info.audio[0];
    if (!stream) throw new UserError('No audio was found in this file.');
    const sourceKbps = (info.duration ? (file.size * 8) / info.duration : info.bitrate) / 1000;
    const maps = ['-map', `0:${stream.index}`, ...(keepCover ? ['-map', '0:v?'] : [])];

    const opts = ['-c:a', target.a];
    if (keepCover) opts.push('-c:v', 'copy');
    if (target.lossless) {
      opts.push('-compression_level', '12');
    } else if (target.pcm) {
      // Uncompressed formats shrink by using 16-bit samples and, if needed, fewer of them.
      const rates: Record<string, number> = { 'Fastest': 44100, 'Fast': 44100, 'Balanced': 32000, 'High Compression': 22050, 'Maximum Compression': 22050 };
      let rate = rates[s.level];
      let channels = Math.min(2, stream.channels || 2);
      if (s.level === 'Maximum Compression') channels = 1;
      if (s.customQuality) rate = Math.round(8000 + (s.customQuality / 100) * 36100);
      if (s.targetRatio) {
        const samples = (sourceKbps * s.targetRatio * 1000) / 16;
        if (samples / channels < 22050) channels = 1;
        rate = Math.max(8000, Math.floor(samples / channels));
      }
      opts.push('-ar', String(Math.min(rate, Number(stream.sample_rate) || rate)), '-ac', String(channels));
    } else {
      let kbps = PRESETS[s.level].audio;
      if (s.customQuality) kbps = 32 + (s.customQuality / 100) * 224;
      if (s.targetRatio) kbps = sourceKbps * s.targetRatio * 0.98;
      if (s.goal) kbps = Math.min(kbps, sourceKbps * s.goal.ratio);
      kbps = Math.round(Math.max(target.min!, Math.min(target.max!, kbps)));
      opts.push('-b:a', `${kbps}k`);
      if (ext === 'opus') {
        const blob = !s.lossless && await encodeOpus(file, kbps, s.keepMetadata, onProgress).catch(() => null);
        if (blob && (s.compat || blob.size < file.size)) return { ext, blob };
        opts.push('-strict', '-2', '-ar', '48000', '-ac', '2');
      } else if (kbps < 56) opts.push('-ar', '22050', '-ac', '1');
      else if (target.a === 'wmav2' || s.compat) opts.push('-ar', '44100', '-ac', '2');
      else if ((stream.channels ?? 0) > 2) opts.push('-ac', '2');
    }

    if (!s.lossless || target.lossless) {
      await session.run(['-i', '/in/source', ...maps, ...opts, ...end, '/tmp/out']);
      const blob = await session.read('/tmp/out', file.type);
      if (s.compat || blob.size < file.size) return { ext, blob };
    }
    if (s.keepMetadata) return null;
    await session.run(['-i', '/in/source', ...maps, '-c', 'copy', ...end, '/tmp/out']);
    return { ext, blob: await session.read('/tmp/out', file.type) };
  });
}

/* ---------- GIF ---------- */

export async function compressGif(task: Task, outExt: string): Promise<Output> {
  const { settings: s, file } = task;
  const target = s.targetRatio && file.size * s.targetRatio;
  return withFFmpeg([{ name: 'source', data: file }], task.onProgress, async (session) => {
    const info = await probe(session, '/in/source').catch(() => {
      throw new UserError('This image could not be read. It may be damaged or in an unsupported format.');
    });
    if (outExt === 'webp') {
      const quality = s.targetRatio ? Math.round(s.targetRatio * 80) : s.quality;
      await session.run(['-i', '/in/source', '-c:v', 'libwebp_anim', '-loop', '0', ...(s.lossless ? ['-lossless', '1'] : ['-quality', String(quality)]), '-f', 'webp', '/tmp/out']);
      return { ext: 'webp', blob: await session.read('/tmp/out', 'image/webp') };
    }
    if (s.lossless) return null;
    // 256 colours at the gentlest level, halved about every 16 quality points
    const colours = Math.max(8, Math.min(256, Math.round(2 ** (8 - (90 - s.quality) / 16))));
    const steps: [number, number][] = target
      ? [[256, 1], [128, 1], [64, 1], [32, 1], [64, 0.7], [32, 0.5], [16, 0.35]]
      : [[colours, 1]];
    if (s.goal) steps.push([Math.max(16, colours / 2), Math.max(0.8, s.goal.minScale)], [Math.max(16, colours / 3), s.goal.minScale]);
    const wanted = target || (s.goal && file.size * s.goal.ratio);
    let best: Blob | null = null;
    for (const [count, scale] of steps) {
      const resize = scale < 1 ? `scale=${Math.max(2, Math.round(info.video!.width! * scale))}:-1:flags=lanczos,` : '';
      await session.run([
        '-i', '/in/source', '-filter_complex',
        `[0:v]${resize}split[a][b];[a]palettegen=max_colors=${Math.round(count)}:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle`,
        '-f', 'gif', '/tmp/out',
      ]);
      const blob = await session.read('/tmp/out', 'image/gif');
      if (!best || blob.size < best.size) best = blob;
      if (wanted && best.size <= wanted) break;
    }
    return best!.size < file.size ? { ext: 'gif', blob: best! } : null;
  });
}
