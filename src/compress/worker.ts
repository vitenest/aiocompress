/** Compresses files one at a time, away from the page so it stays responsive. Nothing here sends a file anywhere. */
import { AUDIO, IMAGE, OFFICE, UserError, VIDEO } from './types';
import type { Output, Request, Response, Task } from './types';

const MAX_IN_MEMORY = 500 * 1024 * 1024;

const reply = (message: Response) => self.postMessage(message);

async function compress(task: Task): Promise<Output> {
  const { ext, file, name, warnings } = task;
  if (file.size === 0) return null;
  // Each part is downloaded the first time a file needs it
  if (VIDEO.has(ext)) return (await import('./media')).compressVideo(task);
  if (AUDIO.has(ext)) return (await import('./media')).compressAudio(task);
  if (IMAGE.has(ext)) return (await import('./images')).compressImage(task);
  if (ext === 'gz') return (await import('./zip')).compressGz(task);
  if (file.size > MAX_IN_MEMORY && (ext === 'pdf' || ext === 'zip' || OFFICE.has(ext))) {
    warnings.push(`${name} is too large to be rebuilt in a browser, so it was left unchanged.`);
    return null;
  }
  if (ext === 'pdf') return (await import('./pdf')).compressPdf(task);
  if (ext === 'zip' || OFFICE.has(ext)) return (await import('./zip')).compressZip(task);
  return null;
}

self.onmessage = async ({ data }: MessageEvent<Request>) => {
  let last = 0;
  const onProgress = (fraction: number) => {
    if (Date.now() - last < 100) return;
    last = Date.now();
    reply({ type: 'progress', fraction: Math.max(0, Math.min(1, fraction)) });
  };
  const warnings: string[] = [];
  try {
    if (data.type === 'archive') {
      const { makeArchive } = await import('./archive');
      reply({ type: 'done', output: { blob: await makeArchive(data.kind, data.entries, onProgress), ext: data.kind }, warnings });
      return;
    }
    const { file, name, ext, settings } = data;
    reply({ type: 'done', output: await compress({ file, name, ext, settings, warnings, onProgress }), warnings });
  } catch (err) {
    console.error('[compress]', err);
    reply({ type: 'error', message: err instanceof Error ? err.message : String(err), forUser: err instanceof UserError });
  }
};
