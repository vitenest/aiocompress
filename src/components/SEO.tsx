import { DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL, getRoute } from '../routes';

/** Structured data for search engines. React would escape the quotes of normal text inside a script. */
export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}

const ORGANIZATION = {
  '@type': 'Organization',
  '@id': `${SITE_URL}/#organization`,
  name: SITE_NAME,
  url: `${SITE_URL}/`,
  logo: `${SITE_URL}/logo.png`,
  parentOrganization: { '@type': 'Organization', name: 'ViteNest', url: 'https://vitenest.com' },
};
const WEBSITE = {
  '@type': 'WebSite',
  '@id': `${SITE_URL}/#website`,
  name: SITE_NAME,
  url: `${SITE_URL}/`,
  inLanguage: 'en',
  publisher: { '@id': ORGANIZATION['@id'] },
};

/** The pages whose title can be changed on the admin page. The server makes the same change in the HTML it sends. */
const ADMIN_KEYS: Record<string, string> = { '/': 'home', '/image-compressor': 'image', '/video-compressor': 'video' };

interface SEOProps {
  /** Title and description come from the route with this path. */
  path?: string;
  /** Only for pages without a route. */
  title?: string;
  noIndex?: boolean;
  /** More schema.org items about this page. */
  schema?: object[];
}

/** Everything search engines and link previews read. React moves these tags into the head by itself. */
export function SEO({ path, title, noIndex = false, schema = [] }: SEOProps) {
  const route = path ? getRoute(path) : undefined;
  const admin = typeof window === 'undefined' ? undefined
    : (window as { __APP_SETTINGS__?: { seo?: Record<string, { title?: string; description?: string }> } }).__APP_SETTINGS__?.seo?.[ADMIN_KEYS[path ?? '']];
  const pageTitle = admin?.title || route?.title || title || SITE_NAME;
  const description = (admin?.title && admin.description) || route?.description;
  const url = `${SITE_URL}${path}`;

  if (noIndex || !route) {
    return (
      <>
        <title>{pageTitle}</title>
        <meta name="robots" content="noindex" />
      </>
    );
  }

  return (
    <>
      <title>{pageTitle}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={url} />
      <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
      <meta name="author" content="ViteRank" />

      <meta property="og:type" content="website" />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:title" content={pageTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={url} />
      <meta property="og:image" content={DEFAULT_OG_IMAGE} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta name="twitter:card" content="summary_large_image" />

      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@graph': [
            ORGANIZATION,
            WEBSITE,
            {
              '@type': 'WebPage', '@id': `${url}#page`, url, name: pageTitle, description, inLanguage: 'en',
              isPartOf: { '@id': WEBSITE['@id'] },
            },
            ...schema,
          ],
        }}
      />
    </>
  );
}

/** schema.org item for a free tool on this site. */
export const appSchema = (name: string, path: string, description: string, features: string[]) => ({
  '@type': 'WebApplication',
  name,
  url: `${SITE_URL}${path}`,
  description,
  applicationCategory: 'UtilitiesApplication',
  operatingSystem: 'Any',
  browserRequirements: 'Requires JavaScript',
  isAccessibleForFree: true,
  featureList: features,
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  publisher: { '@id': ORGANIZATION['@id'] },
});

export const faqSchema = (faqs: { question: string; answer: string }[]) => ({
  '@type': 'FAQPage',
  mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })),
});

export const articleSchema = (headline: string, path: string, description: string) => ({
  '@type': 'Article',
  headline,
  description,
  image: DEFAULT_OG_IMAGE,
  mainEntityOfPage: `${SITE_URL}${path}`,
  author: { '@id': ORGANIZATION['@id'] },
  publisher: { '@id': ORGANIZATION['@id'] },
});
