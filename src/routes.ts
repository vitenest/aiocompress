// Route registry: the single source of truth for all pages
import { toolPages } from './data/toolPages';

export interface RouteConfig {
  path: string;
  title: string;
  description: string;
  h1: string;
  indexable: boolean;
}

export const SITE_URL = 'https://aiocompress.com';
export const SITE_NAME = 'AIOCompress';
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.png`;

export const routes: RouteConfig[] = [
  {
    path: '/',
    title: 'File Compressor: Compress Files Online Free | AIOCompress',
    description: 'Free file compressor for images, videos, PDFs, documents, audio and folders. Works in your browser: no upload, no sign-up, no size limit.',
    h1: 'All in one compression',
    indexable: true,
  },
  {
    path: '/tools',
    title: 'All File Compression Tools | AIOCompress',
    description: 'Every free AIOCompress tool in one list: compress images, videos, PDFs, documents, audio and archives, or reach an exact file size.',
    h1: 'All compression tools',
    indexable: true,
  },
  ...toolPages.map(({ path, title, description, h1 }) => ({ path, title, description, h1, indexable: true })),
  {
    path: '/compression-guide',
    title: 'File Compression Guide: How to Make Files Smaller | AIOCompress',
    description: 'Learn how file compression works for images, videos, PDFs and archives, which settings to choose, and how to reach an exact size.',
    h1: 'Complete Guide to File Compression',
    indexable: true,
  },
  {
    path: '/privacy',
    title: 'Privacy Policy | AIOCompress',
    description: 'Read the AIOCompress privacy policy. Files are compressed in your browser and never uploaded.',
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
];

export function getRoute(path: string): RouteConfig | undefined {
  return routes.find((r) => r.path === path);
}
