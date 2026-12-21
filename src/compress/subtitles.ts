/** Subtitles drawn by the browser, so every language it can show works. */

export interface Cue { start: number; end: number; lines: string[] }

const seconds = (text: string) => text.replace(',', '.').split(':').reduce((sum, part) => sum * 60 + Number(part), 0);

function decodeText(data: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(data);
  } catch {
    const utf16 = data[0] === 0xff && data[1] === 0xfe ? 'utf-16le' : data[0] === 0xfe && data[1] === 0xff ? 'utf-16be' : null;
    return new TextDecoder(utf16 ?? 'windows-1252').decode(data);
  }
}

/** Reads SRT, VTT, ASS and SSA. */
export function parseCues(data: Uint8Array): Cue[] {
  const text = decodeText(data).replace(/\r\n?/g, '\n');
  const cues: Cue[] = [];
  const add = (start: string, end: string, body: string) => {
    const lines = body.replace(/<[^>]*>|\{[^}]*\}/g, '').split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length) cues.push({ start: seconds(start), end: seconds(end), lines });
  };
  if (/^\[Events\]/m.test(text)) {
    for (const m of text.matchAll(/^Dialogue:[^,]*,\s*([\d:.]+)\s*,\s*([\d:.]+)\s*,(?:[^,]*,){6}(.*)$/gm)) {
      add(m[1], m[2], m[3].replace(/\\[Nn]/g, '\n').replace(/\\h/g, ' '));
    }
  } else {
    for (const block of text.split(/\n{2,}/)) {
      const m = /((?:\d+:)?\d+:\d+[.,]\d+)\s*-->\s*((?:\d+:)?\d+:\d+[.,]\d+)[^\n]*\n([\s\S]+)/.exec(block);
      if (m) add(m[1], m[2], m[3]);
    }
  }
  return cues.sort((a, b) => a.start - b.start);
}

export function drawCue(ctx: OffscreenCanvasRenderingContext2D, cue: Cue, width: number, height: number) {
  const size = Math.max(12, Math.round(Math.min(width, height) * 0.055));
  ctx.font = `600 ${size}px Arial, "Noto Sans", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  ctx.lineWidth = size / 5;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.9)';
  ctx.fillStyle = '#ffffff';

  const lines: string[] = [];
  for (const line of cue.lines) {
    let current = '';
    for (const word of line.split(/\s+/)) {
      const longer = current ? `${current} ${word}` : word;
      if (current && ctx.measureText(longer).width > width * 0.9) { lines.push(current); current = word; } else current = longer;
    }
    lines.push(current);
  }
  lines.reverse().forEach((line, i) => {
    const y = height - size * 1.1 - i * size * 1.25;
    ctx.strokeText(line, width / 2, y, width * 0.96);
    ctx.fillText(line, width / 2, y, width * 0.96);
  });
}

export async function cuePicture(cue: Cue | null, width: number, height: number): Promise<Uint8Array> {
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d')!;
  if (cue) drawCue(ctx, cue, width, height);
  return new Uint8Array(await (await canvas.convertToBlob({ type: 'image/png' })).arrayBuffer());
}
