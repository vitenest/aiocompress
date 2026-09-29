import type React from 'react';
import { Helmet } from 'react-helmet-async';
import { SITE_NAME, SITE_URL, DEFAULT_OG_IMAGE } from '../routes';

interface SEOProps {
  title?: string;
  description?: string;
  canonical?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  noIndex?: boolean;
  path?: string;
  children?: React.ReactNode;
}

export function SEO({
  title,
  description,
  canonical,
  ogTitle,
  ogDescription,
  ogImage = DEFAULT_OG_IMAGE,
  noIndex = false,
  path = '',
  children
}: SEOProps) {
  let adminTitle, adminDesc;
  const adminSeo = (window as any).__APP_SETTINGS__?.seo;
  if (adminSeo) {
    if ((path === '' || path === '/') && adminSeo.home?.title) { adminTitle = adminSeo.home.title; adminDesc = adminSeo.home.description; }
    else if (path === '/image-compressor' && adminSeo.image?.title) { adminTitle = adminSeo.image.title; adminDesc = adminSeo.image.description; }
    else if (path === '/video-compressor' && adminSeo.video?.title) { adminTitle = adminSeo.video.title; adminDesc = adminSeo.video.description; }
  }

  const resolvedTitle = adminTitle || title || `${SITE_NAME} — Fast, Private File Compression Online`;
  const resolvedDesc = adminDesc || description || 'Compress images, videos, audio, PDFs, documents, archives, and folders directly in your browser.';
  const resolvedCanonical = canonical ?? `${SITE_URL}${path}`;
  const resolvedOgTitle = ogTitle ?? resolvedTitle;
  const resolvedOgDesc = ogDescription ?? resolvedDesc;

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "name": SITE_NAME,
    "url": SITE_URL
  };

  const orgSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": "ViteNest",
    "url": "https://vitenest.com",
    "logo": `${SITE_URL}/logo.png`,
    "sameAs": []
  };

  return (
    <Helmet>
      <title>{resolvedTitle}</title>
      <meta name="description" content={resolvedDesc} />
      <link rel="canonical" href={resolvedCanonical} />

      {noIndex && <meta name="robots" content="noindex, nofollow" />}
      {!noIndex && <meta name="robots" content="index, follow" />}

      {/* OpenGraph */}
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:title" content={resolvedOgTitle} />
      <meta property="og:description" content={resolvedOgDesc} />
      <meta property="og:url" content={resolvedCanonical} />
      <meta property="og:image" content={ogImage} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />

      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={resolvedOgTitle} />
      <meta name="twitter:description" content={resolvedOgDesc} />
      <meta name="twitter:image" content={ogImage} />

      {/* Extra */}
      <meta name="author" content="ViteRank" />
      <meta name="generator" content="AIOCompress by ViteNest" />
      
      <script type="application/ld+json">{JSON.stringify(websiteSchema)}</script>
      <script type="application/ld+json">{JSON.stringify(orgSchema)}</script>

      {children}
    </Helmet>
  );
}
