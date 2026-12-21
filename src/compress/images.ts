import encodeJpeg from '@jsquash/jpeg/encode.js';
import encodeWebp from '@jsquash/webp/encode.js';
import encodeAvif from '@jsquash/avif/encode.js';
import optimisePng from '@jsquash/oxipng/optimise.js';
import UPNG from 'upng-js';
import { bytesOf, concat, includes, toBlob, viewOf } from './bytes';
import { compressGif } from './media';
import { hasMetadata, orientationOf, splitMetadata, withMetadata, withOrientation } from './metadata';
import { IMAGE_FORMATS, UserError } from './types';
import type { Output, Settings, Task } from './types';

const ENCODABLE: Record<string, string> = {
  jpg: 'jpeg', jpeg: 'jpeg', png: 'png', webp: 'webp', avif: 'avif', gif: 'gif', tif: 'tiff', tiff: 'tiff',
};
const MIME: Record<string, string> = {
  jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', avif: 'image/avif', tiff: 'image/tiff',
};

/* ---------- Pixels ---------- */

function draw(source: CanvasImageSource, width: number, height: number, background?: string): ImageData {
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = 'high';
  if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(source, 0, 0, width, height);
  return ctx.getImageData(0, 0, width, height);
}

/** `raw` keeps the pixels exactly as stored: not turned upright and without colour conversion. */
async function decode(blob: Blob, { raw = false } = {}): Promise<ImageBitmap> {
  return createImageBitmap(blob, {
    imageOrientation: raw ? 'none' : 'from-image',
    colorSpaceConversion: raw ? 'none' : 'default',
  });
}

async function decodeTiff(blob: Blob): Promise<{ bitmap: ImageBitmap; pages: number }> {
  const { default: UTIF } = await import('utif2');
  const buffer = await blob.arrayBuffer();
  const pages = UTIF.decode(buffer);
  UTIF.decodeImage(buffer, pages[0]);
  const rgba = new Uint8ClampedArray(UTIF.toRGBA8(pages[0]));
  return { bitmap: await createImageBitmap(new ImageData(rgba, pages[0].width, pages[0].height)), pages: pages.length };
}

/* ---------- Encoders ---------- */

/** Reduces an image to a palette, hiding the colour steps with dithering. */
function reduceColours(image: ImageData, count: number): ImageData {
  const { width, height } = image;
  const source = new Uint32Array(image.data.buffer);
  const seen = new Set<number>();
  for (let i = 0; i < source.length && seen.size <= count; i++) seen.add(source[i]);
  if (seen.size <= count) return image;

  // The palette comes from at most a million evenly spread pixels
  const step = Math.max(1, Math.ceil(source.length / 1_000_000));
  const sample = new Uint32Array(Math.ceil(source.length / step));
  for (let i = 0; i < sample.length; i++) sample[i] = source[i * step];
  const palette = new Uint8Array(new Uint32Array(UPNG.quantize([sample.buffer], count).plte.map((p) => p.est.rgba)).buffer);
  const colours = palette.length / 4;

  const cache = new Int16Array(1 << 22).fill(-1);
  const nearest = (r: number, g: number, b: number, a: number) => {
    const key = ((r >> 2) << 16) | ((g >> 2) << 10) | ((b >> 2) << 4) | (a >> 4);
    if (cache[key] !== -1) return cache[key];
    let best = 0;
    let bestDistance = Infinity;
    for (let p = 0; p < colours; p++) {
      const dr = r - palette[p * 4];
      const dg = g - palette[p * 4 + 1];
      const db = b - palette[p * 4 + 2];
      const da = a - palette[p * 4 + 3];
      const distance = dr * dr * 2 + dg * dg * 4 + db * db * 3 + da * da * 6;
      if (distance < bestDistance) { bestDistance = distance; best = p; }
    }
    cache[key] = best;
    return best;
  };

  const from = image.data;
  const out = new Uint8ClampedArray(from.length);
  const clamp = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);
  const strength = 0.75 / 16;
  let row = new Float32Array((width + 2) * 3);
  let next = new Float32Array((width + 2) * 3);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const e = (x + 1) * 3;
      const r = clamp(from[i] + row[e]);
      const g = clamp(from[i + 1] + row[e + 1]);
      const b = clamp(from[i + 2] + row[e + 2]);
      const p = nearest(r, g, b, from[i + 3]) * 4;
      out[i] = palette[p];
      out[i + 1] = palette[p + 1];
      out[i + 2] = palette[p + 2];
      out[i + 3] = palette[p + 3];
      if (from[i + 3] < 16) continue;
      for (let c = 0; c < 3; c++) {
        const error = ((c === 0 ? r : c === 1 ? g : b) - palette[p + c]) * strength;
        row[e + 3 + c] += error * 7;
        next[e - 3 + c] += error * 3;
        next[e + c] += error * 5;
        next[e + 3 + c] += error;
      }
    }
    [row, next] = [next, row];
    next.fill(0);
  }
  return new ImageData(out, width, height);
}

/** All 256 colours down to quality 75, then halved about every 16 points. */
const coloursFor = (quality: number) => Math.max(8, Math.min(256, Math.round(2 ** (8 - (75 - quality) / 16))));

export async function jpeg(image: ImageData, quality: number, { compat = false, gray = false } = {}): Promise<Uint8Array> {
  return new Uint8Array(await encodeJpeg(image, {
    quality,
    progressive: !compat,
    baseline: compat,
    ...(gray ? { color_space: 1 } : {}),
  }));
}

async function png(image: ImageData, quality: number, lossless: boolean): Promise<Uint8Array> {
  return new Uint8Array(await optimisePng(lossless ? image : reduceColours(image, coloursFor(quality)), { level: 2, optimiseAlpha: true }));
}

/** A TIFF around one JPEG or Deflate compressed picture. */
async function tiff(image: ImageData, quality: number, lossless: boolean): Promise<Uint8Array> {
  const { width, height } = image;
  let data: Uint8Array;
  if (lossless) {
    const { zlibSync } = await import('fflate');
    const rgb = new Uint8Array(width * height * 3);
    for (let i = 0, o = 0; i < image.data.length; i += 4) {
      rgb[o++] = image.data[i]; rgb[o++] = image.data[i + 1]; rgb[o++] = image.data[i + 2];
    }
    const stride = width * 3;
    for (let y = 0; y < height; y++) {
      for (let x = stride - 1; x >= 3; x--) rgb[y * stride + x] -= rgb[y * stride + x - 3];
    }
    data = zlibSync(rgb, { level: 9 });
  } else data = await jpeg(image, quality, { compat: true });

  const tags: [number, number, number, number][] = [ // tag, type (3 = short, 4 = long), count, value
    [256, 4, 1, width], [257, 4, 1, height],
    [258, 3, 3, -1],
    [259, 3, 1, lossless ? 8 : 7],
    [262, 3, 1, lossless ? 2 : 6],
    [273, 4, 1, -2],
    [277, 3, 1, 3], [278, 4, 1, height], [279, 4, 1, data.length],
    ...(lossless ? [[317, 3, 1, 2] as [number, number, number, number]] : [[530, 3, 2, 2 | (2 << 16)] as [number, number, number, number]]),
  ];
  const bitsAt = 8 + 2 + tags.length * 12 + 4;
  const dataAt = bitsAt + 6;
  const head = new Uint8Array(dataAt);
  const view = viewOf(head);
  view.setUint32(0, 0x002a4949, true);
  view.setUint32(4, 8, true);
  view.setUint16(8, tags.length, true);
  tags.forEach(([tag, type, count, value], i) => {
    const at = 10 + i * 12;
    view.setUint16(at, tag, true);
    view.setUint16(at + 2, type, true);
    view.setUint32(at + 4, count, true);
    view.setUint32(at + 8, value === -1 ? bitsAt : value === -2 ? dataAt : value, true);
  });
  for (let i = 0; i < 3; i++) view.setUint16(bitsAt + i * 2, 8, true);
  return concat([head, data]);
}

async function encode(image: ImageData, format: string, quality: number, s: Settings): Promise<Uint8Array> {
  switch (format) {
    case 'jpeg': return jpeg(image, quality, { compat: s.compat });
    case 'png': return png(image, quality, s.lossless);
    case 'webp': return new Uint8Array(await encodeWebp(image, s.lossless ? { lossless: 1, quality: 80 } : { quality }));
    case 'avif': return new Uint8Array(await encodeAvif(image, s.lossless ? { lossless: true } : { quality: Math.max(1, quality - 15), speed: 7 }));
    default: return tiff(image, quality, s.lossless);
  }
}

/* ---------- SVG ---------- */

/** Drops what is never shown and shortens the coordinates. */
async function compressSvg({ file, settings: s }: Task): Promise<Output> {
  const original = await file.text();
  if (original.includes('<![CDATA[') || original.includes('<script')) return null;
  let svg = original.replace(/<!--.*?-->/gs, '');
  if (!s.keepMetadata) svg = svg.replace(/<metadata[\s>].*?<\/metadata>/gs, '').replace(/ (?:inkscape|sodipodi):[\w-]+="[^"]*"/g, '');
  if (!/<(?:\w+:)?(?:text|foreignObject|style)[\s>]|xml:space/.test(svg)) svg = svg.replace(/>\s+</g, '><');
  if (!s.lossless) {
    // Digits that matter depend on how large the drawing is
    const box = /viewBox="([^"]+)"/.exec(svg)?.[1].trim().split(/[\s,]+/).map(Number);
    const size = box?.length === 4 ? Math.max(box[2], box[3]) : 100;
    const detail = { 'Fastest': 6, 'Fast': 5, 'Balanced': 4, 'High Compression': 3.5, 'Maximum Compression': 3 }[s.level] ?? 5;
    const enlarged = /(?:scale|matrix)\(/.test(svg) ? 2 : 0;
    const digits = Math.max(0, Math.round(detail - Math.floor(Math.log10(size || 100)) + enlarged));
    const shorten = (list: string) => list.replace(/-?\d*\.\d+(?![\deE.])/g, (v) => String(Number(Number(v).toFixed(digits))));
    svg = svg.replace(/(\s(?:d|points)=")([^"]*)"/g, (_, name: string, list: string) => `${name}${shorten(list)}"`);
  }
  const blob = new Blob([svg], { type: 'image/svg+xml' });
  return blob.size < file.size ? { blob, ext: 'svg' } : null;
}

/* ---------- One image ---------- */

export async function compressImage(task: Task): Promise<Output> {
  const { file, ext, name, settings: s, warnings } = task;
  let convertTo = IMAGE_FORMATS[s.format];
  if (ext === 'bmp' && !convertTo && s.goal) {
    convertTo = 'jpg';
    warnings.push(`BMP pictures cannot be compressed, so ${name} was saved as a JPG.`);
  }
  const outExt = convertTo || ext;
  const format = ENCODABLE[outExt];
  if (ext === 'svg' && !convertTo) return compressSvg(task);
  // ICO, HEIC... have no encoder: keep the file unless another format was chosen.
  if (!format) return null;
  const converting = !!convertTo && format !== ENCODABLE[ext];

  const data = await bytesOf(file);
  if (ext === 'gif' && (format === 'gif' || format === 'webp')) return compressGif(task, outExt);
  if (ext === 'webp' && !converting && includes(data.subarray(0, 64), 'ANIM')) {
    warnings.push(`${name} is an animated WebP, so it was left unchanged.`);
    return null;
  }

  let bitmap: ImageBitmap;
  try {
    if (ext === 'tif' || ext === 'tiff') {
      const decoded = await decodeTiff(file);
      if (decoded.pages > 1 && !converting) {
        warnings.push(`${name} has several pages, so it was left unchanged.`);
        return null;
      }
      bitmap = decoded.bitmap;
    } else bitmap = await decode(file);
  } catch {
    throw new UserError(ext === 'heic' || ext === 'heif'
      ? 'This browser cannot open HEIC photos. Try Safari, or save the photo as JPG first.'
      : 'This image could not be read. It may be damaged or in an unsupported format.');
  }

  const split = splitMetadata(data, ext);
  const render = async (quality: number, scale = 1) => {
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const image = draw(bitmap, width, height, format === 'jpeg' || format === 'tiff' ? '#ffffff' : undefined);
    const out = await encode(image, format, quality, s);
    if (!s.keepMetadata || !split || converting) return out;
    return withMetadata(out, split.meta, format, width, height) ?? out;
  };

  /** Highest quality that fits; if even the lowest is too big, shrink the picture too. */
  const search = async (target: number, first: Uint8Array, lo: number, hi: number, minScale: number) => {
    if (first.length <= target) return first;
    const range = hi - lo;
    let found = range > 0 ? await render(lo) : first;
    if (found.length <= target) {
      while (hi - lo > (s.targetRatio ? 1 : 4)) {
        const mid = (lo + hi) >> 1;
        const out = await render(mid);
        if (out.length <= target) { found = out; lo = mid; } else hi = mid;
        task.onProgress(1 - (hi - lo) / range);
      }
      return found;
    }
    let scale = 1;
    for (let i = 0; i < 6 && found.length > target && scale > minScale; i++) {
      scale = Math.max(minScale, scale * Math.max(0.3, Math.min(0.9, Math.sqrt(target / found.length))));
      const out = await render(Math.max(lo, 30), scale);
      if (out.length < found.length) found = out;
      task.onProgress((i + 1) / 7);
    }
    const [width, height] = [Math.round(bitmap.width * scale), Math.round(bitmap.height * scale)];
    if (scale < 1) warnings.push(`${name} was resized from ${bitmap.width} × ${bitmap.height} to ${width} × ${height} to save more space.`);
    return found;
  };

  let best: Uint8Array | null = null;
  if (s.targetRatio) {
    const highest = format === 'png' ? 75 : 95; // above 75 a PNG already has all 256 colours
    best = await search(file.size * s.targetRatio, await render(highest), 10, highest, 0.05);
  } else if (!(s.lossless && format === 'jpeg' && !converting)) {
    // JPEG cannot be re-encoded without loss, so only its metadata is removed below
    best = await render(s.quality);
    if (s.goal && !(converting && format === 'png')) best = await search(file.size * s.goal.ratio, best, s.goal.minQuality, s.quality, s.goal.minScale);
  }

  if (!converting && (!best || best.length >= file.size) && !(s.compat && best)) {
    const removable = split ? hasMetadata(split.meta) : includes(data, 'Exif');
    if (s.keepMetadata || !removable) return null;
    // Metadata must still go, even though re-encoding gained nothing.
    if (split) best = format === 'jpeg' ? withOrientation(split.rest, orientationOf(split.meta)) : split.rest;
  }
  if (!best) return null;
  if (s.keepMetadata && ((split && hasMetadata(split.meta) && converting) || ['avif', 'tiff'].includes(format))) {
    warnings.push(`The metadata of ${name} could not be kept in this format.`);
  }
  return { blob: toBlob([best], MIME[format]), ext: outExt };
}

/* ---------- Pictures inside documents ---------- */

const fit = (width: number, height: number, maxSide: number) => {
  const scale = Math.min(1, maxSide / Math.max(width, height));
  return [Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale))];
};

/** For Word, Excel, PowerPoint and OpenDocument files. They lay pictures out using the stored, unturned pixels. */
export async function shrinkPicture(data: Uint8Array, ext: string, quality: number, maxSide: number): Promise<Uint8Array | null> {
  const bitmap = await decode(toBlob([data]), { raw: ext !== 'png' });
  const [width, height] = fit(bitmap.width, bitmap.height, maxSide);
  const image = draw(bitmap, width, height);
  bitmap.close();
  const out = ext === 'png'
    ? await png(image, quality, false)
    : withOrientation(await jpeg(image, quality), orientationOf(splitMetadata(data, 'jpg')?.meta));
  return out.length < data.length ? out : null;
}

/** For PDF files: JPEG data or plain pixels in, JPEG out. */
export async function shrinkForPdf(source: Uint8Array | ImageData, gray: boolean, quality: number, maxSide: number) {
  const bitmap = source instanceof ImageData ? await createImageBitmap(source) : await decode(toBlob([source]), { raw: true });
  const [width, height] = fit(bitmap.width, bitmap.height, maxSide);
  const image = draw(bitmap, width, height);
  bitmap.close();
  return { data: await jpeg(image, quality, { gray }), width, height };
}
