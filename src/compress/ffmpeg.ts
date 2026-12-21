/** FFmpeg as WebAssembly, for everything the browser's own encoders can't do. Loaded only when needed (31 MB). */
import { FFFSType, FFmpeg } from '@ffmpeg/ffmpeg';
import coreURL from '@ffmpeg/core?url';
import wasmURL from '@ffmpeg/core/wasm?url';
import { toBlob } from './bytes';

let loading: Promise<FFmpeg> | null = null;
let log = '';
let onLine: ((line: string) => void) | undefined;

async function load(): Promise<FFmpeg> {
  const ffmpeg = new FFmpeg();
  ffmpeg.on('log', ({ message }) => {
    log = `${log}\n${message}`.slice(-4000);
    onLine?.(message);
  });
  const absolute = (url: string) => new URL(url, self.location.origin).href;
  await ffmpeg.load({ coreURL: absolute(coreURL), wasmURL: absolute(wasmURL) });
  return ffmpeg;
}

function instance(): Promise<FFmpeg> {
  loading ??= load().catch((err) => { loading = null; throw err; });
  return loading;
}

/** A crashed or exhausted FFmpeg can't be used again, so the next file gets a new one. */
async function discard() {
  const current = loading;
  loading = null;
  (await current?.catch(() => null))?.terminate();
}

export interface Session {
  /** Runs ffmpeg and turns its "time=" output into progress between `from` and `to`. */
  run(args: string[], range?: [from: number, to: number]): Promise<void>;
  probe(path: string): Promise<{ format?: { duration?: string; bit_rate?: string }; streams?: ProbeStream[] }>;
  write(path: string, data: Uint8Array): Promise<void>;
  read(path: string, type?: string): Promise<Blob>;
  duration: number;
}

export interface ProbeStream {
  index: number;
  codec_type: string;
  codec_name: string;
  width?: number;
  height?: number;
  avg_frame_rate?: string;
  channels?: number;
  sample_rate?: string;
  disposition?: { attached_pic?: number };
}

/** Opens `inputs` under /in/ for the duration of `work`. They are read from disk as needed, not loaded into memory. */
export async function withFFmpeg<T>(
  inputs: { name: string; data: Blob }[],
  onProgress: (fraction: number) => void,
  work: (session: Session) => Promise<T>,
): Promise<T> {
  const ffmpeg = await instance();
  const temporary = new Set<string>();
  const remember = (args: string[]) => args.filter((a) => a.startsWith('/tmp/')).forEach((a) => temporary.add(a));

  const session: Session = {
    duration: 0,
    async run(args, [from, to] = [0, 1]) {
      log = '';
      remember(args);
      onLine = (line) => {
        const t = /time=(\d+):(\d+):([\d.]+)/.exec(line);
        if (!t || !session.duration) return;
        onProgress(from + (to - from) * Math.min(1, (Number(t[1]) * 3600 + Number(t[2]) * 60 + Number(t[3])) / session.duration));
      };
      const code = await ffmpeg.exec(['-hide_banner', '-nostdin', '-y', ...args]);
      if (code !== 0) throw new Error(`ffmpeg ended with ${code}: ${log.slice(-1500)}`);
    },
    async probe(path) {
      const out = '/tmp/probe.json';
      temporary.add(out);
      await ffmpeg.ffprobe(['-v', 'error', '-show_format', '-show_streams', '-of', 'json', path, '-o', out]);
      return JSON.parse(String(await ffmpeg.readFile(out, 'utf8')));
    },
    async write(path, data) {
      temporary.add(path);
      await ffmpeg.writeFile(path, data);
    },
    async read(path, type) {
      return toBlob([(await ffmpeg.readFile(path)) as Uint8Array], type);
    },
  };

  try {
    await ffmpeg.createDir('/in');
    await ffmpeg.mount(FFFSType.WORKERFS, { blobs: inputs }, '/in');
    const result = await work(session);
    onLine = undefined;
    await ffmpeg.unmount('/in');
    await ffmpeg.deleteDir('/in');
    for (const path of temporary) await ffmpeg.deleteFile(path).catch(() => {});
    return result;
  } catch (err) {
    onLine = undefined;
    await discard();
    throw err;
  }
}
