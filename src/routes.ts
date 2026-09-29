// Route registry — single source of truth for all routes
export interface RouteConfig {
  path: string;
  title: string;
  description: string;
  h1: string;
  indexable: boolean;
  canonical?: string;
}

export const SITE_URL = 'https://aiocompress.com';
export const SITE_NAME = 'AIOCompress';
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.png`;

export const routes: RouteConfig[] = [
  {
    path: '/',
    title: 'AIOCompress — Fast, Private File Compression Online',
    description: 'Compress images, videos, audio, PDFs, documents, archives, and folders directly in your browser. Fast, private, and free.',
    h1: 'Compress Any File. Instantly.',
    indexable: true,
  },
  {
    path: '/image-compressor',
    title: 'Image Compressor — Reduce Image Size Online | AIOCompress',
    description: 'Compress JPG, PNG, WebP, GIF, AVIF, and HEIC images online. Reduce file size without visible quality loss — free and private.',
    h1: 'Image Compressor',
    indexable: true,
  },
  {
    path: '/video-compressor',
    title: 'Video Compressor — Reduce Video File Size Online | AIOCompress',
    description: 'Compress MP4, MOV, AVI, and WebM videos in your browser. Reduce video file size quickly with no uploads to a server.',
    h1: 'Video Compressor',
    indexable: true,
  },
  {
    path: '/audio-compressor',
    title: 'Audio Compressor — Reduce Audio File Size Online | AIOCompress',
    description: 'Compress MP3, WAV, FLAC, AAC, and OGG audio files online. Reduce file size while maintaining quality.',
    h1: 'Audio Compressor',
    indexable: true,
  },
  {
    path: '/pdf-compressor',
    title: 'PDF Compressor — Reduce PDF File Size Online | AIOCompress',
    description: 'Compress PDF files online for free. Reduce PDF size for email, upload, or storage without compromising readability.',
    h1: 'PDF Compressor',
    indexable: true,
  },
  {
    path: '/document-compressor',
    title: 'Document Compressor — Compress DOCX, XLSX & More | AIOCompress',
    description: 'Compress Word documents, Excel spreadsheets, PowerPoint files, and more. Reduce document file size online for free.',
    h1: 'Document Compressor',
    indexable: true,
  },
  {
    path: '/archive-compressor',
    title: 'Archive Compressor — Create ZIP, 7Z & TAR Files | AIOCompress',
    description: 'Create and compress ZIP, 7Z, TAR, and GZ archives online. Compress multiple files into a single archive quickly.',
    h1: 'Archive Compressor',
    indexable: true,
  },
  {
    path: '/folder-compressor',
    title: 'Folder Compressor — Compress Entire Folders Online | AIOCompress',
    description: 'Compress entire folders and directories into a ZIP or archive file online. Fast, private, and free.',
    h1: 'Folder Compressor',
    indexable: true,
  },
  {
    path: '/compress-multiple-files',
    title: 'Compress Multiple Files at Once | AIOCompress',
    description: 'Compress multiple files simultaneously. Batch compress images, videos, documents, and more in a single session.',
    h1: 'Compress Multiple Files',
    indexable: true,
  },
  {
    path: '/compression-guide',
    title: 'File Compression Guide — Tips & Best Practices | AIOCompress',
    description: 'Learn how to compress files effectively. Tips for images, video, audio, PDF, and document compression for the best results.',
    h1: 'Compression Guide',
    indexable: true,
  },
  {
    path: '/privacy',
    title: 'Privacy Policy | AIOCompress',
    description: 'Read AIOCompress\'s privacy policy. We are committed to your data privacy — files are processed locally and never uploaded to our servers.',
    h1: 'Privacy Policy',
    indexable: true,
  },
  {
    path: '/terms',
    title: 'Terms of Service | AIOCompress',
    description: 'Read the terms of service for AIOCompress. By using our platform, you agree to these terms.',
    h1: 'Terms of Service',
    indexable: true,
  },
  { path: '/contact', title: 'Contact Us | AIOCompress', description: 'Get in touch with the AIOCompress team.', h1: 'Contact Us', indexable: true },

  // IMAGE SUB-PAGES
  { path: '/image-compressor/jpg', title: 'JPG Compressor — Reduce JPG Size | AIOCompress', description: 'Compress JPG and JPEG files online quickly.', h1: 'JPG Compressor', indexable: true },
  { path: '/image-compressor/png', title: 'PNG Compressor — Reduce PNG Size | AIOCompress', description: 'Lossless and lossy PNG compression online.', h1: 'PNG Compressor', indexable: true },
  { path: '/image-compressor/webp', title: 'WebP Compressor — Optimize WebP Images | AIOCompress', description: 'Compress WebP images for the web.', h1: 'WebP Compressor', indexable: true },
  { path: '/image-compressor/avif', title: 'AVIF Compressor — Next-Gen Image Compression | AIOCompress', description: 'Reduce AVIF file sizes with maximum efficiency.', h1: 'AVIF Compressor', indexable: true },

  // VIDEO SUB-PAGES
  { path: '/video-compressor/mp4', title: 'MP4 Compressor — Reduce MP4 Size | AIOCompress', description: 'Compress MP4 videos by adjusting bitrate and resolution.', h1: 'MP4 Compressor', indexable: true },
  { path: '/video-compressor/mov', title: 'MOV Compressor — Compress MOV Videos | AIOCompress', description: 'Reduce MOV file size for easier sharing.', h1: 'MOV Compressor', indexable: true },
  { path: '/video-compressor/mkv', title: 'MKV Compressor — Compress MKV Files | AIOCompress', description: 'Compress MKV videos while preserving tracks.', h1: 'MKV Compressor', indexable: true },

  // TARGET SIZE VIDEOS
  { path: '/compress-video-to-10mb', title: 'Compress Video to 10MB | AIOCompress', description: 'Easily compress any video down to 10MB.', h1: 'Compress Video to 10MB', indexable: true },
  { path: '/compress-video-to-25mb', title: 'Compress Video to 25MB | AIOCompress', description: 'Easily compress any video down to 25MB.', h1: 'Compress Video to 25MB', indexable: true },
  { path: '/compress-video-to-50mb', title: 'Compress Video to 50MB | AIOCompress', description: 'Easily compress any video down to 50MB.', h1: 'Compress Video to 50MB', indexable: true },
  { path: '/compress-video-to-100mb', title: 'Compress Video to 100MB | AIOCompress', description: 'Easily compress any video down to 100MB.', h1: 'Compress Video to 100MB', indexable: true },

  // PDF SUB-PAGES
  { path: '/pdf-compressor/online', title: 'Compress PDF Online | AIOCompress', description: 'Compress PDF files securely online.', h1: 'Compress PDF Online', indexable: true },

  // ARCHIVE SUB-PAGES
  { path: '/zip-compressor', title: 'ZIP Compressor — Create ZIP Archives | AIOCompress', description: 'Compress files into ZIP format online.', h1: 'ZIP Compressor', indexable: true },
  { path: '/7z-compressor', title: '7Z Compressor — High Ratio Compression | AIOCompress', description: 'Compress files into 7Z for maximum size reduction.', h1: '7Z Compressor', indexable: true },

  // COMPARISONS
  { path: '/zip-vs-7z', title: 'ZIP vs 7Z: What\'s the Difference? | AIOCompress', description: 'Compare ZIP and 7Z formats for speed, compression, and compatibility.', h1: 'ZIP vs 7Z: What\'s the Difference?', indexable: true },
  { path: '/jpg-vs-webp', title: 'JPG vs WebP | AIOCompress', description: 'Compare JPG and WebP formats.', h1: 'JPG vs WebP', indexable: true },
  { path: '/webp-vs-avif', title: 'WebP vs AVIF | AIOCompress', description: 'Compare WebP and AVIF formats.', h1: 'WebP vs AVIF', indexable: true },
  { path: '/h264-vs-h265', title: 'H.264 vs H.265 | AIOCompress', description: 'Compare H.264 and H.265 video codecs.', h1: 'H.264 vs H.265', indexable: true },
];

export const NON_INDEXABLE_PATHS = ['/admin', '/api', '/processing', '/job'];

export function getRoute(path: string): RouteConfig | undefined {
  return routes.find((r) => r.path === path);
}
