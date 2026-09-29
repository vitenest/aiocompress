import { Link } from 'react-router-dom';
import { SEO } from '../components/SEO';
import { Breadcrumbs } from '../components/ui';
import { AdSlot } from '../components/AdSlot';
import { CompressorWorkspace } from '../components/CompressorWorkspace';
import type { RouteConfig } from '../routes';

export interface SeoPageData {
  route: RouteConfig;
  shortAnswer: string;
  supportedFormats: string[];
  howItWorks: { title: string; desc: string }[];
  compressionOptions: string;
  qualityExplanation: string;
  useCases: string[];
  faqs: { q: string; a: string }[];
  relatedTools: { label: string; to: string }[];
  relatedGuides: { label: string; to: string }[];
}

export function SeoToolPage({ data }: { data: SeoPageData }) {
  const crumbs = [
    { label: 'Home', to: '/' },
    { label: data.route.h1 }
  ];

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": data.faqs.map(faq => ({
      "@type": "Question",
      "name": faq.q,
      "acceptedAnswer": {
        "@type": "Answer",
        "text": faq.a
      }
    }))
  };

  const softwareSchema = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": data.route.h1,
    "operatingSystem": "All",
    "applicationCategory": "UtilitiesApplication",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "USD"
    }
  };

  const { path } = data.route;
  let acceptStr: string | undefined = undefined;
  let filterType: string | undefined = undefined;

  if (path.includes('image') || path.includes('png') || path.includes('jpg')) {
    acceptStr = 'image/*';
    filterType = 'images';
  } else if (path.includes('video') || path.includes('mp4')) {
    acceptStr = 'video/*';
    filterType = 'videos';
  } else if (path.includes('audio')) {
    acceptStr = 'audio/*';
    filterType = 'audio';
  } else if (path.includes('pdf')) {
    acceptStr = 'application/pdf';
    filterType = 'PDFs';
  } else if (path.includes('document') || path.includes('word') || path.includes('excel')) {
    acceptStr = '.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt';
    filterType = 'documents';
  } else if (path.includes('archive') || path.includes('zip') || path.includes('7z')) {
    acceptStr = '.zip,.rar,.7z,.tar,.gz';
    filterType = 'archives';
  }

  return (
    <>
      <SEO
        title={data.route.title}
        description={data.route.description}
        path={data.route.path}
        noIndex={!data.route.indexable}
      >
        <script type="application/ld+json">{JSON.stringify(softwareSchema)}</script>
        {data.faqs.length > 0 && (
          <script type="application/ld+json">{JSON.stringify(faqSchema)}</script>
        )}
      </SEO>
      
      <div className="container seo-page">
        {/* Breadcrumbs */}
        <div className="seo-breadcrumbs" style={{ marginTop: '2rem' }}>
          <Breadcrumbs items={crumbs} />
        </div>

        {/* Top Ad */}
        <div style={{ display: 'flex', justifyContent: 'center', width: '100%', margin: '2rem 0' }}>
          <AdSlot placement="top" desktop={true} mobile={true} minHeight={90} maxWidth={970} enabled={true} />
        </div>

        {/* Hero & Short Answer */}
        <section className="seo-hero" style={{ margin: '2rem 0' }}>
          <h1 className="h1">{data.route.h1}</h1>
          <p className="body-lg seo-short-answer" style={{ marginTop: '1rem', fontWeight: 500 }}>
            {data.shortAnswer}
          </p>
        </section>

        {/* Tool Interface w/ Rails */}
        <section className="seo-tool" style={{ margin: '3rem 0' }}>
          <div className="workspace-wrapper" id="compressor-workspace" style={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-start', margin: '0 auto', gap: '1rem', padding: '0' }}>
            <AdSlot placement="left-rail" desktop={true} mobile={false} minHeight={600} maxWidth={160} enabled={true} className="hide-mobile" />
            <div style={{ flex: 1, minWidth: 0, maxWidth: '1000px' }}>
              <CompressorWorkspace accept={acceptStr} filterType={filterType} />
            </div>
            <AdSlot placement="right-rail" desktop={true} mobile={false} minHeight={600} maxWidth={160} enabled={true} className="hide-mobile" />
          </div>
        </section>

        {/* Ad After Tool */}
        <div style={{ display: 'flex', justifyContent: 'center', width: '100%', margin: '2rem 0' }}>
          <AdSlot placement="content" desktop={true} mobile={true} minHeight={250} maxWidth={728} enabled={true} />
        </div>

        {/* SEO Content Body */}
        <div className="seo-content" style={{ display: 'flex', flexDirection: 'column', gap: '3rem', maxWidth: '800px', margin: '0 auto 4rem' }}>
          
          <section>
            <h2>Supported Formats</h2>
            <ul style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', listStyle: 'none', padding: 0 }}>
              {data.supportedFormats.map(f => (
                <li key={f} style={{ padding: '0.5rem 1rem', background: 'var(--color-section-bg)', borderRadius: 'var(--radius-sm)' }}>
                  {f}
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2>How it works</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {data.howItWorks.map((step, i) => (
                <div key={i}>
                  <strong>{i + 1}. {step.title}</strong>
                  <p>{step.desc}</p>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2>Compression Options & Quality</h2>
            <p>{data.compressionOptions}</p>
            <p style={{ marginTop: '1rem' }}>{data.qualityExplanation}</p>
          </section>

          {/* Mid-content Ad */}
          <div style={{ display: 'flex', justifyContent: 'center', width: '100%' }}>
            <AdSlot placement="content" desktop={true} mobile={true} minHeight={250} maxWidth={728} enabled={true} />
          </div>

          <section>
            <h2>Common Use Cases</h2>
            <ul>
              {data.useCases.map((uc, i) => <li key={i}>{uc}</li>)}
            </ul>
          </section>

          <section>
            <h2>Privacy & Security</h2>
            <p>
              Files uploaded to AIOCompress are processed securely. All processing happens either completely within your browser (where supported) or is automatically and permanently removed from our temporary processing servers according to strict security policies. We never share, sell, or permanently store your files.
            </p>
          </section>

          {/* Ad Before FAQ */}
          <div style={{ display: 'flex', justifyContent: 'center', width: '100%' }}>
            <AdSlot placement="content" desktop={true} mobile={true} minHeight={250} maxWidth={728} enabled={true} />
          </div>

          {data.faqs.length > 0 && (
            <section>
              <h2>Frequently Asked Questions</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                {data.faqs.map((faq, i) => (
                  <details key={i} style={{ padding: '1rem', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)' }}>
                    <summary style={{ fontWeight: 600, cursor: 'pointer' }}>{faq.q}</summary>
                    <p style={{ marginTop: '0.5rem' }}>{faq.a}</p>
                  </details>
                ))}
              </div>
            </section>
          )}

          <section style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
            {data.relatedTools.length > 0 && (
              <div style={{ flex: 1, minWidth: '250px' }}>
                <h3>Related Tools</h3>
                <ul>
                  {data.relatedTools.map(t => (
                    <li key={t.to}><Link to={t.to}>{t.label}</Link></li>
                  ))}
                </ul>
              </div>
            )}
            
            {data.relatedGuides.length > 0 && (
              <div style={{ flex: 1, minWidth: '250px' }}>
                <h3>Related Guides</h3>
                <ul>
                  {data.relatedGuides.map(t => (
                    <li key={t.to}><Link to={t.to}>{t.label}</Link></li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {/* CTA Section */}
          <section style={{ textAlign: 'center', padding: '3rem 1rem', background: 'var(--color-section-bg)', borderRadius: 'var(--radius-lg)', marginTop: '2rem' }}>
            <h2 className="h2" style={{ marginBottom: '1rem' }}>Ready to optimize your files?</h2>
            <p className="body-lg" style={{ marginBottom: '2rem' }}>
              Drop your files into the workspace at the top of the page to begin instantly.
            </p>
            <button className="btn btn-primary btn-lg btn-pill" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
              Start Compressing Now
            </button>
          </section>

          {/* Footer Ad */}
          <div style={{ display: 'flex', justifyContent: 'center', width: '100%', marginTop: '3rem' }}>
            <AdSlot placement="footer" desktop={true} mobile={true} minHeight={90} maxWidth={970} enabled={true} />
          </div>

        </div>
      </div>
    </>
  );
}
