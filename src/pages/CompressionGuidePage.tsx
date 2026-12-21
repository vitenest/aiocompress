import { Link } from 'react-router-dom';
import { SEO, articleSchema } from '../components/SEO';
import { getRoute } from '../routes';
import { SectionHeader } from '../components/ui';

export default function CompressionGuidePage() {
  const route = getRoute('/compression-guide')!;
  return (
    <div className="container" style={{ padding: '3rem 1rem', maxWidth: '800px', margin: '0 auto' }}>
      <SEO path="/compression-guide" schema={[articleSchema(route.h1, route.path, route.description)]} />
      
      <SectionHeader 
        title="Complete Guide to File Compression" 
        description="Learn the fundamentals of file optimization, codecs, and archives."
        centered 
      />
      
      <div className="prose" style={{ marginTop: '3rem' }}>
        <h3>What is compression?</h3>
        <p>File compression is the process of reducing the size of a digital file by encoding its data more efficiently. This allows you to store more files on a hard drive, send them faster over the internet, and bypass strict email attachment limits.</p>

        <h3>Lossy vs lossless compression</h3>
        <p>There are two primary paradigms in compression:</p>
        <ul>
          <li><strong>Lossless:</strong> Shrinks the file size by finding and rewriting redundancies in the data mathematically. The output is 100% identical to the original file when decompressed (e.g., ZIP files, PNG images).</li>
          <li><strong>Lossy:</strong> Achieves massive file size reductions by permanently discarding data that human senses are unlikely to notice (e.g., MP3 audio, JPG images, MP4 video).</li>
        </ul>
        <p><Link to="/lossy-vs-lossless-compression">Lossy vs lossless, with examples for each format →</Link></p>

        <h3>How image compression works</h3>
        <p>Image compressors group pixels of similar colors into blocks and approximate them, smoothing out high-frequency details. This quantization reduces the color palette and discards invisible metadata (like EXIF GPS data). Converting older formats like JPG to next-gen formats like WebP or AVIF yields superior compression because their prediction algorithms are far more advanced.</p>
        <p><Link to="/image-compressor">Image Compressor →</Link></p>

        <h3>How video compression works</h3>
        <p>A video is a sequence of images (frames) played rapidly. Instead of saving every single frame entirely, modern video codecs (like H.264 or H.265) only save the <em>differences</em> between frames. By lowering the bitrate, resolution, and framerate, the codec drops data from fast-moving or complex scenes to meet target file sizes.</p>
        <p><Link to="/video-compressor">Video Compressor →</Link></p>

        <h3>How PDF compression works</h3>
        <p>PDFs usually become bloated due to high-resolution embedded images or embedded fonts. A PDF compressor downsamples these images (e.g., from 300dpi print quality to 72dpi web quality), converts them to efficient JPEG streams, and removes data that is never shown, leaving the vector text perfectly crisp.</p>
        <p><Link to="/pdf-compressor">PDF Compressor →</Link></p>

        <h3>ZIP vs 7Z</h3>
        <p>ZIP is the universal standard. It uses the Deflate algorithm, compresses incredibly fast, and opens natively on every modern operating system. 7Z uses the LZMA algorithm, which provides a significantly higher compression ratio (often 20-30% smaller than ZIP), but it takes much longer to process and requires third-party software (like 7-Zip) to open.</p>
        <p><Link to="/zip-vs-7z">ZIP vs 7Z, with measured sizes →</Link></p>

        <h3>How to choose compression level</h3>
        <p>When compressing archives, you trade processing time for file size. "Fast" compression barely compresses the files but bundles them quickly. "Ultra" compression analyzes the data deeply to find maximum redundancies, which takes substantial CPU power and RAM but yields the smallest possible file.</p>

        <h3>How to target a file size</h3>
        <p>For videos, file size is entirely dependent on bitrate and duration. The formula is: <code>Target Size (kb) / Duration (seconds) = Required Bitrate</code>. If you force a long video to compress to 10MB, the bitrate will plunge so low that the video becomes a blurry mosaic. To target a small file size, you must either shorten the video or drastically reduce its resolution (e.g., 4K to 480p).</p>

        <h3>How to preserve folder structure</h3>
        <p>When using an Archive or Folder compressor, you usually have two choices. "Preserve Structure" keeps all subfolders intact exactly as they were on your hard drive. "Flatten" extracts every file out of its nested folders and dumps them all into a single root directory in the archive.</p>

        <h3>How quality changes file size</h3>
        <p>Because lossy compression is non-linear, dropping a JPG's quality from 100% to 90% might reduce its file size by 50% with almost no visible difference. However, dropping it from 50% to 10% will only save a few more kilobytes while completely destroying the image. The "sweet spot" for most web media is around 75-85% quality.</p>
      </div>
    </div>
  );
}
