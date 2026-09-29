import { getRoute } from '../routes';
import type { SeoPageData } from '../pages/SeoToolPage';

export function getSeoPageData(path: string): SeoPageData | null {
  const route = getRoute(path);
  if (!route) return null;

  // Defaults (will be heavily overridden)
  let shortAnswer = 'Compress your files securely.';
  let supportedFormats = ['JPG', 'PNG'];
  let howItWorks = [
    { title: 'Upload', desc: 'Select files.' },
    { title: 'Configure', desc: 'Choose settings.' },
    { title: 'Download', desc: 'Save output.' }
  ];
  let compressionOptions = 'Various options available.';
  let qualityExplanation = 'Quality vs size tradeoff.';
  let useCases = ['Free up space', 'Share easily'];
  let faqs = [{ q: 'Is it free?', a: 'Yes.' }];
  let relatedTools = [{ label: 'Image Compressor', to: '/image-compressor' }];
  let relatedGuides = [{ label: 'Compression Guide', to: '/compression-guide' }];

  switch (path) {
    case '/image-compressor':
      shortAnswer = 'Compress images online and reduce file size while balancing quality, dimensions, format and metadata.';
      supportedFormats = ['JPG', 'JPEG', 'PNG', 'WebP', 'AVIF', 'GIF', 'BMP', 'TIFF'];
      howItWorks = [
        { title: 'Upload Your Images', desc: 'Drag and drop your photos or graphics into the secure workspace. You can process multiple images simultaneously.' },
        { title: 'Dial in the Settings', desc: 'Use the slider to balance visual fidelity against file size, or specify exact pixel dimensions.' },
        { title: 'Download Instantly', desc: 'Grab your optimized images one by one or packaged neatly in a ZIP archive.' }
      ];
      compressionOptions = 'What is an image compressor? Our engine analyzes the pixel data of your images and identifies redundant information that can be stripped without noticeably affecting what the human eye perceives. You can convert between modern formats like WebP or AVIF, strip EXIF metadata, and downscale resolutions.';
      qualityExplanation = 'Lossy vs lossless compression: Lossy algorithms permanently discard some pixel data to achieve massive size reductions. Lossless algorithms reorganize the data mathematically so the image is identical, but the file size reduction is much smaller. JPG vs PNG vs WebP vs AVIF: WebP and AVIF generally offer superior compression compared to legacy formats like JPG and PNG. How quality affects file size: A 5% drop in quality can often result in a 30% reduction in megabytes.';
      useCases = ['Speeding up website load times', 'Bypassing strict email attachment limits', 'Freeing up phone or cloud storage'];
      faqs = [
        { q: 'Will my images look blurry?', a: 'If you keep the quality slider above 80%, the changes are usually imperceptible to the human eye.' },
        { q: 'Are my photos kept private?', a: 'Yes, all images are automatically deleted from our servers immediately after your download expires.' }
      ];
      relatedTools = [
        { label: 'JPG Compressor', to: '/image-compressor/jpg' },
        { label: 'PNG Compressor', to: '/image-compressor/png' },
        { label: 'WebP Compressor', to: '/image-compressor/webp' },
        { label: 'AVIF Compressor', to: '/image-compressor/avif' }
      ];
      relatedGuides = [
        { label: 'JPG vs WebP', to: '/jpg-vs-webp' },
        { label: 'WebP vs AVIF', to: '/webp-vs-avif' }
      ];
      break;

    case '/image-compressor/jpg':
      shortAnswer = 'Easily compress JPG files and reduce their size by tweaking quality settings and removing unnecessary metadata.';
      supportedFormats = ['JPG', 'JPEG'];
      howItWorks = [
        { title: 'Select JPGs', desc: 'Upload one or a batch of JPEG files.' },
        { title: 'Set Quality', desc: 'Adjust the JPG quality level, usually between 70% and 90% for best results.' },
        { title: 'Save Output', desc: 'Download your significantly smaller photos.' }
      ];
      compressionOptions = 'To reduce JPG size, the compressor alters the quantization tables, essentially smoothing out high-frequency details. You can also opt to strip camera metadata (EXIF) which can save additional kilobytes per image. If you need even more savings, you might consider converting to WebP or AVIF within the settings.';
      qualityExplanation = 'JPG is inherently a lossy format. Every time you compress a JPG, it loses a tiny bit of detail. We recommend avoiding re-compressing the same image multiple times to prevent artifacting.';
      useCases = ['Optimizing photography portfolios', 'Uploading profile pictures to strict platforms', 'Archiving family photos'];
      faqs = [
        { q: 'Is JPG the same as JPEG?', a: 'Yes, they are the exact same format. The three-letter extension is a relic from older Windows systems.' },
        { q: 'Can I convert my JPG to WebP here?', a: 'Yes, simply select WebP as your target output format in the advanced settings.' }
      ];
      relatedTools = [
        { label: 'Image Compressor', to: '/image-compressor' },
        { label: 'PNG Compressor', to: '/image-compressor/png' }
      ];
      relatedGuides = [{ label: 'JPG vs WebP', to: '/jpg-vs-webp' }];
      break;

    case '/image-compressor/png':
      shortAnswer = 'Reduce PNG size by applying lossless optimization or converting to lossy formats while preserving transparency.';
      supportedFormats = ['PNG'];
      howItWorks = [
        { title: 'Upload PNGs', desc: 'Drop your transparent graphics or screenshots here.' },
        { title: 'Choose Strategy', desc: 'Opt for lossless optimization or lossy quantization.' },
        { title: 'Download', desc: 'Retrieve your smaller PNG files instantly.' }
      ];
      compressionOptions = 'To reduce PNG size, you can use lossless optimization tools like OxiPNG which simply rewrite the file more efficiently without touching the pixels. For massive savings, you can enable lossy PNG compression (quantization) which reduces the color palette, or convert the PNG to WebP or AVIF which also support transparency.';
      qualityExplanation = 'PNG is traditionally lossless. When applying lossy PNG/WebP/AVIF options where supported, be mindful of transparency considerations. Heavy quantization can cause transparent edges (anti-aliasing) to look jagged against dark backgrounds.';
      useCases = ['Optimizing web graphics and logos', 'Compressing software screenshots', 'Reducing game texture sizes'];
      faqs = [
        { q: 'Will I lose my transparent background?', a: 'No, whether you stick to PNG or convert to WebP/AVIF, transparency is fully preserved.' }
      ];
      relatedTools = [
        { label: 'Image Compressor', to: '/image-compressor' },
        { label: 'WebP Compressor', to: '/image-compressor/webp' }
      ];
      relatedGuides = [];
      break;

    case '/image-compressor/webp':
      shortAnswer = 'Compress WebP images to optimize next-generation web graphics for the absolute smallest file sizes.';
      supportedFormats = ['WebP'];
      howItWorks = [
        { title: 'Add WebP Files', desc: 'Select the WebP graphics you wish to optimize.' },
        { title: 'Adjust Settings', desc: 'Configure lossy or lossless WebP parameters.' },
        { title: 'Download', desc: 'Save your highly optimized WebP files.' }
      ];
      compressionOptions = 'WebP compression relies on predictive coding, similar to video compression codecs. You can choose to process WebP as lossless (great for UI elements) or lossy (great for photos).';
      qualityExplanation = 'When comparing size, WebP lossless images are typically 26% smaller than PNGs. WebP lossy images are 25-34% smaller than comparable JPEG images at equivalent SSIM quality indexes. Browser use is nearly universal today, making it a safe choice for web delivery.';
      useCases = ['Modern web development', 'E-commerce product imagery', 'Digital marketing assets'];
      faqs = [
        { q: 'Do all browsers support WebP?', a: 'Yes, all modern browsers (Chrome, Firefox, Safari, Edge) fully support WebP.' }
      ];
      relatedTools = [{ label: 'AVIF Compressor', to: '/image-compressor/avif' }];
      relatedGuides = [
        { label: 'JPG vs WebP', to: '/jpg-vs-webp' },
        { label: 'WebP vs AVIF', to: '/webp-vs-avif' }
      ];
      break;

    case '/image-compressor/avif':
      shortAnswer = 'Utilize next-generation AVIF compression for the most efficient size-to-quality ratio currently available.';
      supportedFormats = ['AVIF'];
      howItWorks = [
        { title: 'Load AVIF', desc: 'Upload your AVIF files into the compressor.' },
        { title: 'Configure Effort', desc: 'Set the CPU effort and quality constraints.' },
        { title: 'Process', desc: 'Generate the final optimized output.' }
      ];
      compressionOptions = 'AVIF is derived from the AV1 video codec. It requires significant computational power to encode, but yields incredibly small files. You can adjust the encoding speed (effort) versus the compression efficiency.';
      qualityExplanation = 'AVIF compression efficiency often beats WebP by another 20-30% at low bitrates. However, browser compatibility considerations remain: while Chrome and Safari support it, some legacy environments do not, so it is often used alongside fallback images in HTML.';
      useCases = ['Bleeding-edge web performance', 'Bandwidth-constrained applications', 'High dynamic range (HDR) image delivery'];
      faqs = [
        { q: 'Why does AVIF take longer to compress?', a: 'The AV1 codec uses highly complex algorithms to predict pixel data, which requires more CPU cycles than older formats like JPEG.' }
      ];
      relatedTools = [{ label: 'WebP Compressor', to: '/image-compressor/webp' }];
      relatedGuides = [{ label: 'WebP vs AVIF', to: '/webp-vs-avif' }];
      break;

    case '/video-compressor':
      shortAnswer = 'Reduce video file size by optimizing codec, bitrate, resolution, frame rate and audio.';
      supportedFormats = ['MP4', 'MOV', 'MKV', 'WebM', 'AVI'];
      howItWorks = [
        { title: 'Upload Video', desc: 'Select your heavy video files from your phone or computer.' },
        { title: 'Set Target', desc: 'Choose a target MB size, or manually adjust the codec and resolution.' },
        { title: 'Export', desc: 'Download the compressed video instantly.' }
      ];
      compressionOptions = 'How video compression works: Videos are just sequences of images (frames). Compressors reduce data by only recording the *differences* between consecutive frames, rather than the whole image. You can lower the video bitrate (the amount of data per second), reduce the resolution (e.g., 4K to 1080p), or drop the frame rate (e.g., 60fps to 30fps). Audio compression also plays a role—dropping uncompressed audio to 128kbps AAC saves substantial space.';
      qualityExplanation = 'H.264 vs H.265: H.264 (AVC) is older but plays on literally every device. H.265 (HEVC) is newer and cuts the file size in half for the same quality, but requires more modern hardware to play back smoothly. Target file size routing allows our engine to automatically calculate the necessary bitrate to hit your exact MB goal, though pushing it too low will result in blocky artifacts.';
      useCases = ['Sending videos via WhatsApp or Email', 'Saving space on mobile devices', 'Optimizing videos for web embedding'];
      faqs = [
        { q: 'Will I lose my subtitles?', a: 'Our subtitle handling attempts to preserve embedded text tracks, though hard-burned subtitles will naturally degrade if the video resolution is heavily reduced.' },
        { q: 'Why did my video take a long time to compress?', a: 'Video encoding is extremely CPU intensive, especially for large 4K files or when using H.265.' }
      ];
      relatedTools = [
        { label: 'MP4 Compressor', to: '/video-compressor/mp4' },
        { label: 'MOV Compressor', to: '/video-compressor/mov' },
        { label: 'Compress Video to 25MB', to: '/compress-video-to-25mb' }
      ];
      relatedGuides = [{ label: 'H.264 vs H.265', to: '/h264-vs-h265' }];
      break;

    case '/video-compressor/mp4':
      shortAnswer = 'Focus on reducing MP4 size by altering codec efficiency, target bitrates, and video resolution.';
      supportedFormats = ['MP4'];
      howItWorks = [
        { title: 'Add MP4', desc: 'Upload your MP4 video file.' },
        { title: 'Select Bitrate', desc: 'Lower the video bitrate or choose a target MB.' },
        { title: 'Compress', desc: 'Wait for the engine to re-encode your MP4.' }
      ];
      compressionOptions = 'To reduce MP4 size, you can specify a target MB. The engine will calculate: (Target Size in Kilobits) / (Duration in Seconds) = Required Bitrate. You can also downscale the resolution, as 1080p requires roughly 4x less data than 4K to maintain the same perceived quality.';
      qualityExplanation = 'MP4 is a container that usually holds H.264 video. Quality is strictly tied to the bitrate. If you starve a 1080p video of bitrate, it will look blocky. It is often better to reduce the resolution to 720p at a lower bitrate than to keep 1080p at a starved bitrate.';
      useCases = ['Preparing MP4s for YouTube uploads', 'Fitting MP4s into Discord upload limits', 'Sharing game clips'];
      faqs = [
        { q: 'Is MP4 the best format for web?', a: 'Yes, MP4 (with H.264 video and AAC audio) is universally supported across all browsers and operating systems.' }
      ];
      relatedTools = [{ label: 'Video Compressor', to: '/video-compressor' }];
      relatedGuides = [{ label: 'H.264 vs H.265', to: '/h264-vs-h265' }];
      break;

    case '/video-compressor/mov':
      shortAnswer = 'Reduce MOV size and convert MOV files recorded on Apple devices for easier cross-platform sharing.';
      supportedFormats = ['MOV'];
      howItWorks = [
        { title: 'Upload MOV', desc: 'Import the MOV file from your iPhone or Mac.' },
        { title: 'Optimize', desc: 'Select your compression strength.' },
        { title: 'Save', desc: 'Download the compressed file, optionally converted to MP4.' }
      ];
      compressionOptions = 'Apple devices often record MOV files in ProRes or high-bitrate HEVC. To reduce MOV size, you can re-encode the video at a lower bitrate. You also have the option to convert MOV to MP4 during the compression process, which significantly improves playback compatibility on Windows and Android devices.';
      qualityExplanation = 'By converting and compressing simultaneously, you maintain control over video quality while ensuring the output is highly portable. Dropping the resolution from 4K to 1080p will yield massive savings for iPhone footage.';
      useCases = ['Sharing iPhone videos with PC users', 'Freeing up iCloud storage', 'Preparing footage for web editing'];
      faqs = [
        { q: 'Why are my iPhone MOV files so big?', a: 'Modern iPhones record in 4K at 60fps, often capturing HDR data, which consumes gigabytes of space very quickly.' }
      ];
      relatedTools = [{ label: 'MP4 Compressor', to: '/video-compressor/mp4' }];
      relatedGuides = [];
      break;

    case '/video-compressor/mkv':
      shortAnswer = 'Compress MKV videos while managing multiple audio tracks and handling embedded subtitles properly.';
      supportedFormats = ['MKV'];
      howItWorks = [
        { title: 'Provide MKV', desc: 'Upload your Matroska (MKV) video container.' },
        { title: 'Track Settings', desc: 'Configure video compression and select which audio tracks to keep.' },
        { title: 'Export', desc: 'Download your optimized MKV file.' }
      ];
      compressionOptions = 'MKV compression is unique because MKV is a highly flexible container. It often contains multiple audio languages and subtitle tracks. When reducing size, you can strip out unwanted audio tracks or re-encode the main video track to a lower bitrate.';
      qualityExplanation = 'Proper subtitle handling is critical for MKVs. Our engine attempts to map existing text-based subtitles so they aren\'t lost during the re-encoding of the video/audio tracks.';
      useCases = ['Compressing anime or foreign films', 'Archiving Blu-ray rips', 'Creating media server optimized files'];
      faqs = [
        { q: 'Can I change MKV to MP4 here?', a: 'Yes, you can select MP4 as the output format, but note that some complex subtitle formats (like ASS) may not translate perfectly to MP4.' }
      ];
      relatedTools = [{ label: 'Video Compressor', to: '/video-compressor' }];
      relatedGuides = [];
      break;

    case '/pdf-compressor':
      shortAnswer = 'Reduce PDF file size online by optimizing embedded images, document objects and other compressible content.';
      supportedFormats = ['PDF'];
      howItWorks = [
        { title: 'Upload PDF', desc: 'Select one or more PDF documents.' },
        { title: 'Select Profile', desc: 'Choose between basic, strong, or extreme compression.' },
        { title: 'Download', desc: 'Get your lightweight PDF ready for emailing.' }
      ];
      compressionOptions = 'How PDF compression works: PDFs become bloated primarily due to high-resolution embedded images or inefficiently embedded fonts. Large PDF optimization focuses on downsampling these images to 144dpi or 72dpi, converting them to efficient JPEGs, and removing redundant document objects like unused bookmarks or metadata.';
      qualityExplanation = 'For scanned PDFs, image quality is paramount. Extreme compression might make scanned text fuzzy, so "Balanced" is recommended. For text-based PDFs (generated from Word or Illustrator), the text remains vector-based and infinitely crisp, regardless of how heavily the embedded images are compressed.';
      useCases = ['Meeting email attachment limits (usually 25MB)', 'Faster loading of web-hosted PDFs', 'Archiving digital paperwork'];
      faqs = [
        { q: 'Will my text become blurry?', a: 'No, vector text and fonts are preserved natively. Only embedded raster images (like photos) are compressed.' },
        { q: 'Can you compress encrypted PDFs?', a: 'You must remove the password protection before uploading the PDF for compression.' }
      ];
      relatedTools = [{ label: 'Compress PDF Online', to: '/pdf-compressor/online' }];
      relatedGuides = [];
      break;

    case '/pdf-compressor/online':
      shortAnswer = 'Instantly compress your PDFs securely right in your browser or via our high-speed cloud nodes.';
      supportedFormats = ['PDF'];
      howItWorks = [
        { title: 'Drag & Drop', desc: 'Pull your PDF into the upload zone.' },
        { title: 'Compress', desc: 'Our engine automatically shrinks the file.' },
        { title: 'Done', desc: 'Download the optimized PDF.' }
      ];
      compressionOptions = 'Online compression allows you to quickly reduce PDF footprint without installing heavy desktop software like Acrobat.';
      qualityExplanation = 'We utilize standard optimization profiles that balance readability with maximum size reduction.';
      useCases = ['Quick fixes for email attachments', 'On-the-go mobile PDF shrinking'];
      faqs = [
        { q: 'Is it safe to compress online?', a: 'Yes, your files are securely processed and automatically deleted.' }
      ];
      relatedTools = [{ label: 'PDF Compressor', to: '/pdf-compressor' }];
      relatedGuides = [];
      break;

    case '/audio-compressor':
      shortAnswer = 'Compress audio files by adjusting bitrate, sample rate, and choosing between lossy and lossless codecs.';
      supportedFormats = ['MP3', 'AAC', 'M4A', 'WAV', 'FLAC', 'OGG', 'Opus'];
      howItWorks = [
        { title: 'Add Audio', desc: 'Upload music, podcasts, or voice memos.' },
        { title: 'Set Bitrate', desc: 'Select your desired audio bitrate (e.g., 128kbps).' },
        { title: 'Download', desc: 'Retrieve your smaller audio files.' }
      ];
      compressionOptions = 'You can drastically reduce audio size by lowering the bitrate (the amount of data processed per second) and the sample rate (the frequency of audio snapshots). Converting from a lossless format like WAV or FLAC to a lossy format like MP3 or AAC will yield the highest size reduction, often shrinking files by 90%.';
      qualityExplanation = 'Lossy codecs (MP3, AAC, Opus) discard frequencies that the human ear struggles to hear. Lossless codecs (FLAC, ALAC) compress data mathematically like a ZIP file, retaining perfect quality but resulting in larger files. For spoken word (podcasts), you can drop the bitrate to 64kbps with minimal impact.';
      useCases = ['Optimizing podcast hosting space', 'Shrinking voice notes for messaging apps', 'Converting heavy WAVs to MP3s'];
      faqs = [
        { q: 'What is the best format for audio compression?', a: 'Opus and AAC are currently the most efficient lossy codecs, providing better quality at lower bitrates than MP3.' }
      ];
      relatedTools = [{ label: 'Video Compressor', to: '/video-compressor' }];
      relatedGuides = [];
      break;

    case '/document-compressor':
      shortAnswer = 'Reduce the size of office documents by compressing embedded media and stripping invisible metadata.';
      supportedFormats = ['DOCX', 'XLSX', 'PPTX', 'TXT', 'CSV'];
      howItWorks = [
        { title: 'Upload Document', desc: 'Drop your Word, Excel, or PowerPoint files.' },
        { title: 'Optimize', desc: 'The engine shrinks embedded media.' },
        { title: 'Download', desc: 'Save the optimized document.' }
      ];
      compressionOptions = 'Modern document formats (DOCX, XLSX, PPTX) are actually just ZIP archives containing XML text and media folders. We explain realistic compression limitations here: plain text (TXT, CSV) or text-only documents cannot be compressed much further. However, if your PPTX or DOCX contains high-res images or embedded videos, we can compress those internal media files, slashing the overall document size.';
      qualityExplanation = 'The text and layout of your document will remain 100% identical. Only the internal resolution of heavy images is modified.';
      useCases = ['Sending large PowerPoint presentations via email', 'Archiving project documentation', 'Speeding up document load times'];
      faqs = [
        { q: 'Why didn\'t my CSV file shrink much?', a: 'CSV files are pure text. Unless you ZIP them, their raw size is directly tied to the character count, which cannot be lossily compressed.' }
      ];
      relatedTools = [{ label: 'Archive Compressor', to: '/archive-compressor' }];
      relatedGuides = [];
      break;

    case '/archive-compressor':
      shortAnswer = 'Create and manage compressed archives to bundle multiple files into one highly compressed package.';
      supportedFormats = ['ZIP', '7Z', 'TAR', 'GZ'];
      howItWorks = [
        { title: 'Select Files', desc: 'Upload dozens of files or an entire folder hierarchy.' },
        { title: 'Choose Format', desc: 'Select between standard ZIP or ultra-compressed 7Z.' },
        { title: 'Generate Archive', desc: 'Download the single consolidated file.' }
      ];
      compressionOptions = 'You can define the compression levels ranging from "Store" (no compression, just bundling) to "Ultra". You also have control over the archive structure—choose to preserve the original folders or flatten all files into the root directory.';
      qualityExplanation = 'Archiving is strictly lossless. Every single byte is perfectly reconstructed upon extraction. ZIP is universally compatible, while 7Z utilizes the LZMA algorithm to achieve significantly smaller file sizes at the cost of processing speed.';
      useCases = ['Sending 50+ photos in a single email', 'Backing up project directories', 'Distributing software packages'];
      faqs = [
        { q: 'Does putting a video in a ZIP make it smaller?', a: 'Usually no. Videos are already highly compressed. Archiving them just bundles them together without reducing the total size much further.' }
      ];
      relatedTools = [
        { label: 'ZIP Compressor', to: '/zip-compressor' },
        { label: '7Z Compressor', to: '/7z-compressor' },
        { label: 'Folder Compressor', to: '/folder-compressor' }
      ];
      relatedGuides = [{ label: 'ZIP vs 7Z', to: '/zip-vs-7z' }];
      break;

    case '/zip-compressor':
      shortAnswer = 'Create universal ZIP archives from multiple files or folders instantly in your browser.';
      supportedFormats = ['ZIP'];
      howItWorks = [
        { title: 'Drag Files', desc: 'Drop any number of files here.' },
        { title: 'Configure', desc: 'Decide if you want to flatten the folder structure.' },
        { title: 'Download ZIP', desc: 'Get your standard .zip file.' }
      ];
      compressionOptions = 'Features include multi-file support and complete folder ingestion. You can choose to preserve structure (keeping folders intact) or flatten (dumping all files into one list). You can also tweak the deflate compression level.';
      qualityExplanation = 'ZIP compression uses the Deflate algorithm. It is fast and natively supported by Windows, macOS, and Linux without third-party software.';
      useCases = ['Emailing batches of documents', 'Simplifying downloads for clients'];
      faqs = [
        { q: 'Do I need software to open a ZIP?', a: 'No, all modern operating systems can open ZIP files natively.' }
      ];
      relatedTools = [{ label: 'Archive Compressor', to: '/archive-compressor' }];
      relatedGuides = [{ label: 'ZIP vs 7Z', to: '/zip-vs-7z' }];
      break;

    case '/7z-compressor':
      shortAnswer = 'Harness the power of 7Z compression for maximum file size reduction on large datasets.';
      supportedFormats = ['7Z'];
      howItWorks = [
        { title: 'Upload', desc: 'Select large datasets or folders.' },
        { title: 'Set Dictionary', desc: 'Choose a high compression setting.' },
        { title: 'Pack', desc: 'Generate the 7Z archive.' }
      ];
      compressionOptions = 'We explain 7Z: It uses the LZMA/LZMA2 architecture which provides an extremely high compression ratio. However, there is a strict tradeoff between size and processing time. "Ultra" mode can take significantly longer and requires more RAM.';
      qualityExplanation = '7Z is strictly lossless but achieves files that are often 10-30% smaller than standard ZIPs. The receiver will likely need software like 7-Zip or WinRAR to extract it.';
      useCases = ['Archiving massive server backups', 'Compressing raw text or code repositories'];
      faqs = [
        { q: 'Why is 7Z taking so long?', a: 'The advanced mathematics required to find deep patterns across gigabytes of data requires intensive CPU calculations.' }
      ];
      relatedTools = [{ label: 'Archive Compressor', to: '/archive-compressor' }];
      relatedGuides = [{ label: 'ZIP vs 7Z', to: '/zip-vs-7z' }];
      break;

    case '/folder-compressor':
      shortAnswer = 'Upload an entire directory tree and compress it into a single portable archive.';
      supportedFormats = ['ZIP', '7Z'];
      howItWorks = [
        { title: 'Select Folder', desc: 'Use the folder picker to select a whole directory.' },
        { title: 'Review Tree', desc: 'Check the visual tree example of your structure.' },
        { title: 'Compress', desc: 'Package it all into one file.' }
      ];
      compressionOptions = 'When you select a complete folder, you have the choice to either preserve structure (keeping all subfolders intact) or flatten files (extracting every file out of its subfolder into a single flat list). You can output to ZIP or 7Z.';
      qualityExplanation = 'Folder compression maintains exactly the hierarchical integrity you dictate. A visual tree example in our tool helps you confirm the layout before processing.';
      useCases = ['Sharing complete coding projects', 'Backing up a "Documents" folder', 'Sending nested client deliverables'];
      faqs = [
        { q: 'Can it handle deep folders?', a: 'Yes, it recursively reads all subdirectories and maintains their paths in the archive.' }
      ];
      relatedTools = [{ label: 'Archive Compressor', to: '/archive-compressor' }];
      relatedGuides = [];
      break;

    case '/compress-multiple-files':
      shortAnswer = 'Batch upload and process dozens of mixed file types simultaneously, outputting to a single archive.';
      supportedFormats = ['JPG', 'MP4', 'PDF', 'ZIP'];
      howItWorks = [
        { title: 'Batch Upload', desc: 'Drag in photos, videos, and PDFs all at once.' },
        { title: 'Process All', desc: 'The engine compresses each file individually.' },
        { title: 'Download Archive', desc: 'Retrieve them bundled in one archive.' }
      ];
      compressionOptions = 'Our system intelligently handles mixed file types. It will apply image compression to your JPGs and video compression to your MP4s in the same batch job. You can then download them individually or bundled in one archive, keeping the folder structure intact.';
      qualityExplanation = 'Each file type receives its own native optimization algorithms before being losslessly packed into the final ZIP.';
      useCases = ['Processing mixed media from a photoshoot', 'Compressing assorted email attachments at once'];
      faqs = [
        { q: 'Is there a limit to batch processing?', a: 'Standard users can process up to 50 files per batch job.' }
      ];
      relatedTools = [{ label: 'Folder Compressor', to: '/folder-compressor' }];
      relatedGuides = [];
      break;

    case '/compress-video-to-10mb':
      shortAnswer = 'Instantly force a video to compress down to a 10MB file size limit for strict sharing platforms.';
      supportedFormats = ['MP4', 'MOV', 'WebM'];
      howItWorks = [
        { title: 'Upload', desc: 'Select the video.' },
        { title: 'Auto-Configure', desc: 'Target size = 10 MB is preconfigured.' },
        { title: 'Download', desc: 'Get your 10MB video.' }
      ];
      compressionOptions = 'The tool will automatically calculate the required audio and video bitrates to hit exactly 10MB. We must explain that exact size may not always be possible without quality tradeoffs. If the video is 10 minutes long, a 10MB target will look extremely pixelated.';
      qualityExplanation = 'Hitting a hard MB target is a mathematical calculation. If the required bitrate drops below a certain threshold, the video will become unwatchable. We recommend trimming long videos if you absolutely must hit 10MB.';
      useCases = ['Uploading to strict forums', 'Sending video via basic email clients'];
      faqs = [
        { q: 'Why does my 10MB video look so bad?', a: 'Because the original video was too long or too high resolution, forcing the engine to starve the video of data to meet the 10MB limit.' }
      ];
      relatedTools = [{ label: 'Compress Video to 25MB', to: '/compress-video-to-25mb' }];
      relatedGuides = [];
      break;

    case '/compress-video-to-25mb':
      shortAnswer = 'Shrink your videos to fit exactly under the standard 25MB email attachment limit.';
      supportedFormats = ['MP4', 'MOV'];
      howItWorks = [
        { title: 'Upload', desc: 'Select the video.' },
        { title: 'Auto-Configure', desc: 'Target size = 25 MB is preconfigured.' },
        { title: 'Download', desc: 'Get your 25MB video.' }
      ];
      compressionOptions = 'Preconfigured for 25MB, the engine manages the complex math of variable bitrate encoding so you do not have to.';
      qualityExplanation = '25MB is the universal standard for Gmail and Outlook attachments. Most 1-2 minute 1080p videos can easily be compressed to 25MB with excellent quality.';
      useCases = ['Emailing video attachments', 'Sharing clips on standard Discord accounts'];
      faqs = [
        { q: 'Will this work for a 1-hour video?', a: 'No, forcing 1 hour into 25MB will result in unrecognizable static. You should use a cloud link instead.' }
      ];
      relatedTools = [{ label: 'Compress Video to 50MB', to: '/compress-video-to-50mb' }];
      relatedGuides = [];
      break;

    case '/compress-video-to-50mb':
      shortAnswer = 'Optimize your video to hit a 50MB target size for Discord Nitro Basic or forum uploads.';
      supportedFormats = ['MP4', 'MOV'];
      howItWorks = [
        { title: 'Upload', desc: 'Select the video.' },
        { title: 'Auto-Configure', desc: 'Target size = 50 MB is preconfigured.' },
        { title: 'Download', desc: 'Get your 50MB video.' }
      ];
      compressionOptions = 'Automatically targets 50MB by balancing video resolution and bitrate.';
      qualityExplanation = '50MB allows for very decent quality for medium-length clips (3-5 minutes) at 720p or 1080p.';
      useCases = ['Discord Nitro Basic uploads', 'Slack workspace sharing'];
      faqs = [
        { q: 'Can I choose the resolution?', a: 'Yes, you can manually override the resolution in the advanced settings before hitting compress.' }
      ];
      relatedTools = [{ label: 'Compress Video to 100MB', to: '/compress-video-to-100mb' }];
      relatedGuides = [];
      break;

    case '/compress-video-to-100mb':
      shortAnswer = 'Compress high-quality videos to fit under the 100MB limit for WhatsApp, Telegram, or GitHub.';
      supportedFormats = ['MP4', 'MOV'];
      howItWorks = [
        { title: 'Upload', desc: 'Select the video.' },
        { title: 'Auto-Configure', desc: 'Target size = 100 MB is preconfigured.' },
        { title: 'Download', desc: 'Get your 100MB video.' }
      ];
      compressionOptions = 'Targets a generous 100MB limit, allowing high-fidelity 1080p compression for most clips under 10 minutes.';
      qualityExplanation = 'At 100MB, the compression engine has enough headroom to utilize H.264 efficiently without introducing severe macroblocking or artifacts.';
      useCases = ['GitHub pull request videos', 'WhatsApp HD video sharing', 'Twitter/X video uploads'];
      faqs = [
        { q: 'Why use this instead of native app compression?', a: 'Native apps often compress blindly, ruining quality. We give you a precise 100MB target using optimized algorithms.' }
      ];
      relatedTools = [{ label: 'Video Compressor', to: '/video-compressor' }];
      relatedGuides = [];
      break;

    case '/zip-vs-7z':
      shortAnswer = 'Compare ZIP and 7Z formats to understand their differences in compression ratios, speed, and compatibility.';
      supportedFormats = ['ZIP', '7Z'];
      howItWorks = [
        { title: 'Learn', desc: 'Read the comparison below.' },
        { title: 'Choose', desc: 'Select the best format for your needs.' },
        { title: 'Compress', desc: 'Use our tool to generate the archive.' }
      ];
      compressionOptions = 'We explain: Compression in 7Z uses LZMA, which compresses much tighter than ZIP\'s Deflate. Speed favors ZIP, which encodes and decodes almost instantly. Compatibility strongly favors ZIP, which opens natively everywhere, whereas 7Z requires third-party software.';
      qualityExplanation = 'Use cases dictate the choice. We do NOT declare a universal winner. If you are sending files to a non-technical client, always use ZIP. If you are archiving 50GB of server logs for internal cold storage, use 7Z to save maximum space.';
      useCases = ['Deciding how to share files with clients', 'Planning server backup architectures'];
      faqs = [
        { q: 'Can Mac open 7Z?', a: 'Not out of the box. Mac users usually need to install an app like The Unarchiver to open 7Z files.' }
      ];
      relatedTools = [{ label: 'Archive Compressor', to: '/archive-compressor' }];
      relatedGuides = [];
      break;

    case '/jpg-vs-webp':
      shortAnswer = 'Understand the differences between legacy JPG and modern WebP image formats.';
      supportedFormats = ['JPG', 'WebP'];
      howItWorks = [
        { title: 'Review', desc: 'Compare the format specs.' },
        { title: 'Select', desc: 'Decide if you want to convert.' },
        { title: 'Process', desc: 'Use our image tool to output your choice.' }
      ];
      compressionOptions = 'JPG is decades old but works everywhere. WebP, developed by Google, provides superior lossless and lossy compression, plus it supports transparency (which JPG lacks).';
      qualityExplanation = 'WebP generally produces files 25-30% smaller than JPG at the exact same visual quality level.';
      useCases = ['Web development', 'Page speed optimization', 'SEO technical audits'];
      faqs = [
        { q: 'Should I convert all my JPGs to WebP?', a: 'For web design, yes. For personal photo archiving, JPG is still perfectly fine and more universally compatible with old TVs and digital frames.' }
      ];
      relatedTools = [{ label: 'Image Compressor', to: '/image-compressor' }];
      relatedGuides = [{ label: 'WebP vs AVIF', to: '/webp-vs-avif' }];
      break;

    case '/webp-vs-avif':
      shortAnswer = 'Dive deep into the battle of next-generation image formats: WebP vs AVIF.';
      supportedFormats = ['WebP', 'AVIF'];
      howItWorks = [
        { title: 'Analyze', desc: 'Compare encoding efficiencies.' },
        { title: 'Target', desc: 'Check browser support.' },
        { title: 'Convert', desc: 'Output to your chosen format.' }
      ];
      compressionOptions = 'WebP is older and widely supported. AVIF is newer, based on the AV1 video codec, and offers even better compression than WebP, especially at very low bitrates.';
      qualityExplanation = 'AVIF excels at keeping text and sharp edges clean at low file sizes where WebP might introduce slight blurring. However, AVIF takes significantly longer to encode.';
      useCases = ['Enterprise web performance', 'Reducing CDN bandwidth costs'];
      faqs = [
        { q: 'Which one makes the smallest file?', a: 'AVIF almost always produces a smaller file than WebP at identical visual quality.' }
      ];
      relatedTools = [{ label: 'Image Compressor', to: '/image-compressor' }];
      relatedGuides = [{ label: 'JPG vs WebP', to: '/jpg-vs-webp' }];
      break;

    case '/h264-vs-h265':
      shortAnswer = 'Compare the legendary H.264 video codec with its high-efficiency successor, H.265 (HEVC).';
      supportedFormats = ['MP4', 'MOV', 'MKV'];
      howItWorks = [
        { title: 'Understand', desc: 'Learn how video codecs save space.' },
        { title: 'Choose Codec', desc: 'Pick the right codec for your audience.' },
        { title: 'Compress Video', desc: 'Encode your file.' }
      ];
      compressionOptions = 'H.264 (AVC) relies on macroblocks to compress data. H.265 (HEVC) uses variable block sizes, allowing it to compress flat areas of color much more efficiently while preserving detail in complex areas.';
      qualityExplanation = 'H.265 offers roughly double the data compression ratio at the same level of video quality. A 100MB H.264 video will only be ~50MB in H.265. However, H.265 requires much more CPU power to encode and decode.';
      useCases = ['Streaming 4K video', 'Optimizing local video libraries', 'Selecting drone camera settings'];
      faqs = [
        { q: 'Why does my H.265 video stutter on my old PC?', a: 'Because H.265 decoding is computationally heavy. If your older hardware lacks a dedicated HEVC decoder chip, your CPU will struggle to play it.' }
      ];
      relatedTools = [{ label: 'Video Compressor', to: '/video-compressor' }];
      relatedGuides = [];
      break;

  }

  return {
    route,
    shortAnswer,
    supportedFormats,
    howItWorks,
    compressionOptions,
    qualityExplanation,
    useCases,
    faqs,
    relatedTools,
    relatedGuides
  };
}
