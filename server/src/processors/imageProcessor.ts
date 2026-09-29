import sharp from 'sharp';
import path from 'path';

export async function processImage(inputPath: string, outputPath: string, settings: any) {
  let pipeline = sharp(inputPath);
  
  if (!settings.advanced?.keepMetadata) {
    // Stripping metadata removes EXIF data, significantly reducing size for some photos
    pipeline = pipeline.withMetadata(false);
  }

  const format = settings.format === 'original' ? path.extname(inputPath).toLowerCase().replace('.', '') : settings.format;
  
  // Base quality mapped from compression level ('Fastest', 'Balanced', 'High Compression', 'Maximum Compression')
  let quality = 80;
  if (settings.level === 'Fastest') quality = 90;
  else if (settings.level === 'Balanced') quality = 75;
  else if (settings.level === 'High Compression') quality = 60;
  else if (settings.level === 'Maximum Compression') quality = 40;

  // Override if custom target quality is set
  if (settings.quality) {
    quality = parseInt(settings.quality, 10);
  }

  // Handle resolution resize if requested
  if (settings.resolution && settings.resolution !== 'original') {
    const resValue = parseInt(settings.resolution, 10);
    if (!isNaN(resValue)) {
      pipeline = pipeline.resize({ width: resValue, withoutEnlargement: true });
    }
  }

  switch (format) {
    case 'jpg':
    case 'jpeg':
      pipeline = pipeline.jpeg({ quality, mozjpeg: true });
      break;
    case 'png':
      pipeline = pipeline.png({ quality, compressionLevel: 9, palette: true });
      break;
    case 'webp':
      pipeline = pipeline.webp({ quality });
      break;
    case 'avif':
      pipeline = pipeline.avif({ quality });
      break;
    default:
      // Keep original format natively if not covered (like gif)
      break;
  }

  await pipeline.toFile(outputPath);
  return outputPath;
}
