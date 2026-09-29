import { Link } from 'react-router-dom';
import { SEO } from '../components/SEO';
import { Accordion } from '../components/ui';
import { AdSlot } from '../components/AdSlot';
import { CompressorWorkspace } from '../components/CompressorWorkspace';
import { UsageCounter } from '../components/UsageCounter';
import { getRoute } from '../routes';
import '../pages/homepage.css';

/* ─────────────────────────────────────────────
   Static data
───────────────────────────────────────────── */
const FORMAT_CARDS = [
  {
    id: 'images',
    label: 'Images',
    icon: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
        <rect x="2" y="2" width="18" height="18" rx="3.5" stroke="currentColor" strokeWidth="1.5"/>
        <circle cx="7.5" cy="7.5" r="1.75" stroke="currentColor" strokeWidth="1.25"/>
        <path d="M2 14.5l4.5-4 3.5 3.5 4-5.5 6 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    ),
    formats: 'JPG, JPEG, PNG, WebP, AVIF, GIF and more',
    color: '#3B82F6',
    to: '/image-compressor',
  },
  {
    id: 'videos',
    label: 'Videos',
    icon: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
        <rect x="1.5" y="5" width="14" height="13" rx="2.5" stroke="currentColor" strokeWidth="1.5"/>
        <path d="M15.5 9l5.5-2.5v9L15.5 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    ),
    formats: 'MP4, MOV, MKV, WebM, AVI and more',
    color: '#EF4444',
    to: '/video-compressor',
  },
  {
    id: 'audio',
    label: 'Audio',
    icon: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
        <path d="M11 2v15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        <path d="M7 5v9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        <path d="M3 8v5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        <path d="M15 4v13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        <path d="M19 7v8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        <path d="M3 20h16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      </svg>
    ),
    formats: 'MP3, WAV, AAC, M4A, FLAC, OGG and more',
    color: '#8B5CF6',
    to: '/audio-compressor',
  },
  {
    id: 'documents',
    label: 'Documents',
    icon: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
        <path d="M5 3C5 2.44772 5.44772 2 6 2H14L18 6V19C18 19.5523 17.5523 20 17 20H6C5.44772 20 5 19.5523 5 19V3Z" stroke="currentColor" strokeWidth="1.5"/>
        <path d="M14 2v4h4" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/>
        <path d="M8 10h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        <path d="M8 13h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        <path d="M8 16h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      </svg>
    ),
    formats: 'PDF, DOCX, XLSX, PPTX and more',
    color: '#2563EB',
    to: '/document-compressor',
  },
  {
    id: 'archives',
    label: 'Archives',
    icon: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
        <rect x="2" y="6" width="18" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.5"/>
        <path d="M2 9h18" stroke="currentColor" strokeWidth="1.5"/>
        <rect x="2" y="2" width="18" height="5" rx="1.5" stroke="currentColor" strokeWidth="1.5"/>
        <path d="M10 13h2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      </svg>
    ),
    formats: 'ZIP, 7Z, TAR, GZ and more',
    color: '#D97706',
    to: '/archive-compressor',
  },
  {
    id: 'folders',
    label: 'Folders',
    icon: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
        <path d="M2 6C2 5.44772 2.44772 5 3 5H9L11 7H19C19.5523 7 20 7.44772 20 8V18C20 18.5523 19.5523 19 19 19H3C2.44772 19 2 18.5523 2 18V6Z" stroke="currentColor" strokeWidth="1.5"/>
      </svg>
    ),
    formats: 'Compress complete folder structures in one operation',
    color: '#16A34A',
    to: '/folder-compressor',
  },
];

const HOW_STEPS = [
  {
    num: '01',
    title: 'Upload',
    desc: 'Select individual files, multiple files or an entire folder.',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 3v13M7 8l5-5 5 5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M3 17v2a2 2 0 002 2h14a2 2 0 002-2v-2" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"/>
      </svg>
    ),
  },
  {
    num: '02',
    title: 'Choose Your Compression',
    desc: 'Control compression level, target size, quality, resolution and output format.',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.75"/>
        <path d="M12 8v4l3 3" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"/>
        <path d="M9 3.5C9 3.5 10 5 12 5s3-1.5 3-1.5" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round"/>
      </svg>
    ),
  },
  {
    num: '03',
    title: 'Download',
    desc: 'Download your optimized files or one compressed archive.',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 3v13M7 12l5 5 5-5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M3 17v2a2 2 0 002 2h14a2 2 0 002-2v-2" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"/>
      </svg>
    ),
  },
];

const WHY_FEATURES = [
  {
    id: 'control',
    title: 'Precise Control',
    desc: 'Choose how aggressively your files should be compressed.',
    icon: (
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
        <path d="M3 9h12M3 5h4M11 13h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        <circle cx="9" cy="9" r="2" stroke="currentColor" strokeWidth="1.25"/>
        <circle cx="5" cy="5" r="2" stroke="currentColor" strokeWidth="1.25"/>
        <circle cx="13" cy="13" r="2" stroke="currentColor" strokeWidth="1.25"/>
      </svg>
    ),
  },
  {
    id: 'batch',
    title: 'Batch Processing',
    desc: 'Compress multiple files in a single job.',
    icon: (
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
        <rect x="4" y="5" width="11" height="11" rx="2" stroke="currentColor" strokeWidth="1.25"/>
        <rect x="2" y="3" width="11" height="11" rx="2" stroke="currentColor" strokeWidth="1.25"/>
        <path d="M8 10.5l2-2 2 2" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    ),
  },
  {
    id: 'folder',
    title: 'Folder Preservation',
    desc: 'Keep your original folder structure or flatten everything into one folder.',
    icon: (
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
        <path d="M2 5C2 4.44772 2.44772 4 3 4H7L8.5 5.5H15C15.5523 5.5 16 5.94772 16 6.5V14C16 14.5523 15.5523 15 15 15H3C2.44772 15 2 14.5523 2 14V5Z" stroke="currentColor" strokeWidth="1.25"/>
        <path d="M6 10.5l2-2 2 2" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round"/>
      </svg>
    ),
  },
  {
    id: 'target',
    title: 'Target File Size',
    desc: 'Tell us the size you want and the engine works toward it.',
    icon: (
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
        <circle cx="9" cy="9" r="7" stroke="currentColor" strokeWidth="1.25"/>
        <circle cx="9" cy="9" r="4" stroke="currentColor" strokeWidth="1.25"/>
        <circle cx="9" cy="9" r="1.5" fill="currentColor"/>
      </svg>
    ),
  },
  {
    id: 'formats',
    title: 'Multiple Output Formats',
    desc: 'Choose ZIP, 7Z and other supported archive formats.',
    icon: (
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
        <rect x="2" y="4" width="14" height="11" rx="2" stroke="currentColor" strokeWidth="1.25"/>
        <path d="M2 7h14" stroke="currentColor" strokeWidth="1.25"/>
        <path d="M2 4l3-2h8l3 2" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round"/>
        <path d="M8 10.5h2" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round"/>
      </svg>
    ),
  },
  {
    id: 'privacy',
    title: 'Privacy First',
    desc: 'Files are temporary and automatically removed after processing.',
    icon: (
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
        <path d="M9 2L3 5v5c0 3.5 2.5 6 6 7 3.5-1 6-3.5 6-7V5L9 2z" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round"/>
        <path d="M6.5 9l2 2 3-3" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    ),
  },
];

const PRIVACY_HIGHLIGHTS = [
  'Temporary processing',
  'Automatic cleanup',
  'Expiring downloads',
  'No permanent file storage',
];

const FAQ_ITEMS = [
  {
    id: 'faq-1',
    question: 'What types of files can AIOCompress compress?',
    answer: 'AIOCompress supports multiple categories including images, videos, audio, PDFs, documents, archives and folders. Available formats depend on the specific compression workflow.',
  },
  {
    id: 'faq-2',
    question: 'Can I compress multiple files at once?',
    answer: 'Yes. Multiple files can be selected and processed together.',
  },
  {
    id: 'faq-3',
    question: 'Can I compress an entire folder?',
    answer: 'Yes. Folder upload can preserve the original directory structure or flatten the files into a single output folder.',
  },
  {
    id: 'faq-4',
    question: 'Can I target a specific file size?',
    answer: 'For supported media, you can specify an approximate target size. The compression engine attempts to reach the requested size while retaining as much quality as possible.',
  },
  {
    id: 'faq-5',
    question: 'Are my files stored permanently?',
    answer: "No. Uploaded files and generated processing files are temporary and are automatically removed according to the platform's cleanup policy.",
  },
  {
    id: 'faq-6',
    question: 'Can I create a ZIP or 7Z file?',
    answer: 'Yes, supported multi-file workflows can package the processed files into an archive such as ZIP or 7Z.',
  },
];

/* ─────────────────────────────────────────────
   HomePage
───────────────────────────────────────────── */
export default function HomePage() {
  const route = getRoute('/')!;

  return (
    <>
      <SEO title={route.title} description={route.description} path="/">
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebSite",
            "name": "AIOCompress",
            "url": "https://aiocompress.com/",
            "description": "Universal file compression tool for images, videos, audio, PDFs, and more."
          })}
        </script>
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "SoftwareApplication",
            "name": "AIOCompress",
            "applicationCategory": "UtilitiesApplication",
            "operatingSystem": "All",
            "offers": {
              "@type": "Offer",
              "price": "0",
              "priceCurrency": "USD"
            }
          })}
        </script>
      </SEO>



      {/* ── 2. Hero ── */}
      <section className="hp-hero" aria-labelledby="hero-h1">
        <div className="container">
          <div className="hp-hero__inner" style={{ maxWidth: '1100px' }}>
            
            <div className="hp-hero__badge" style={{ 
              background: '#fff', 
              border: '1px solid #E5E7EB', 
              boxShadow: '0 2px 8px rgba(0,0,0,0.04)', 
              color: '#15171C' 
            }}>
              <span style={{ color: 'var(--color-accent)', marginRight: '6px' }}>✦</span>
              Universal File Compression
            </div>

            <h1 id="hero-h1" className="h1 hp-hero__title" style={{ lineHeight: 1.05 }}>
              All in one compression
              <span className="hp-hero__title-em" style={{ display: 'block', fontSize: '0.65em', marginTop: '0.2em' }}>Compress anything with the highest quality possible.</span>
            </h1>

            <p className="hp-hero__body" style={{ maxWidth: '760px', margin: '0 auto 2rem', color: '#6F737C' }}>
              Compress images, videos, PDFs, audio, documents, archives and entire folders with precise control over size, quality, format and structure.
            </p>

            <div className="hp-hero__actions" style={{ marginBottom: '2.5rem' }}>
              <button onClick={() => document.getElementById('compressor-workspace')?.scrollIntoView({ behavior: 'smooth', block: 'start' })} className="btn btn-primary btn-lg btn-pill" style={{ height: '52px', padding: '0 2rem', fontSize: '1rem', fontWeight: 600 }}>
                Start Compressing
              </button>
              <a href="#how-it-works" className="hp-hero__link" style={{ fontWeight: 600, padding: '0 1rem' }}>
                How It Works &rarr;
              </a>
            </div>

            {/* ── Real Usage Counter ── */}
            <div style={{ marginBottom: '2.5rem' }}>
              <UsageCounter />
              <p style={{ fontSize: '0.875rem', color: '#9297A1', marginTop: '0.25rem' }}>Real files processed through AIOCompress</p>
            </div>

            {/* ── Top Ad Banner ── */}
            <div style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'center' }}>
              <AdSlot placement="top" minHeight={90} maxWidth={728} desktop={true} mobile={true} enabled={true} />
            </div>

            {/* ── Compression Workspace Preview w/ Rails ── */}
            <div className="workspace-wrapper" id="compressor-workspace" style={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-start', margin: '0 auto', gap: '1rem', padding: '0' }}>
              <AdSlot placement="left-rail" desktop={true} mobile={false} minHeight={600} maxWidth={160} enabled={true} className="hide-mobile" />
              <div style={{ flex: 1, minWidth: 0, maxWidth: '1000px' }}>
                <CompressorWorkspace />
              </div>
              <AdSlot placement="right-rail" desktop={true} mobile={false} minHeight={600} maxWidth={160} enabled={true} className="hide-mobile" />
            </div>



          </div>
        </div>
      </section>

      {/* ── Content Ad ── */}
      <div className="content-ad-bar" aria-label="Advertisement" role="complementary" style={{ display: 'flex', justifyContent: 'center', width: '100%', marginBottom: '2rem' }}>
        <AdSlot placement="content" desktop={true} mobile={true} minHeight={90} maxWidth={970} enabled={true} />
      </div>


      {/* ── 5. Supported Formats ── */}
      <section className="hp-formats section section-alt" aria-labelledby="formats-heading">
        <div className="container">
          <div className="hp-section-header">
            <h2 id="formats-heading" className="h2">Compress Almost Any File</h2>
          </div>
          <div className="hp-formats__grid">
            {FORMAT_CARDS.map((fc) => (
              <Link
                key={fc.id}
                to={fc.to}
                className="format-card"
                id={`format-card-${fc.id}`}
              >
                <span
                  className="format-card__icon"
                  style={{ background: `${fc.color}14`, color: fc.color }}
                >
                  {fc.icon}
                </span>
                <div className="format-card__body">
                  <h3 className="format-card__title">{fc.label}</h3>
                  <p className="format-card__formats">{fc.formats}</p>
                </div>
                <svg
                  className="format-card__arrow"
                  width="14"
                  height="14"
                  viewBox="0 0 14 14"
                  fill="none"
                  aria-hidden="true"
                >
                  <path d="M3 7h8M8 4l3 3-3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── 6. How It Works ── */}
      <section id="how-it-works" className="hp-how section" aria-labelledby="how-heading">
        <div className="container">
          <div className="hp-section-header">
            <h2 id="how-heading" className="h2">Compress in Three Simple Steps</h2>
          </div>
          <div className="hp-how__grid">
            {HOW_STEPS.map((step, i) => (
              <div key={step.num} className="how-step">
                <div className="how-step__icon">{step.icon}</div>
                {i < HOW_STEPS.length - 1 && (
                  <div className="how-step__connector" aria-hidden="true" />
                )}
                <div className="how-step__num">{step.num}</div>
                <h3 className="how-step__title">{step.title}</h3>
                <p className="how-step__desc">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 7. Why AIOCompress ── */}
      <section className="hp-why section section-alt" aria-labelledby="why-heading">
        <div className="container">
          <div className="hp-section-header">
            <h2 id="why-heading" className="h2">Compression Without the Complexity</h2>
          </div>
          <div className="hp-why__grid">
            {WHY_FEATURES.map((f) => (
              <div key={f.id} className="why-card">
                <span className="why-card__icon">{f.icon}</span>
                <h3 className="why-card__title">{f.title}</h3>
                <p className="why-card__desc">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      {/* ── 7.5 Content Ad ── */}
      <div className="content-ad-bar" aria-label="Advertisement" role="complementary" style={{ display: 'flex', justifyContent: 'center', width: '100%' }}>
        <AdSlot placement="content" desktop={true} mobile={true} minHeight={250} maxWidth={728} enabled={true} />
      </div>
      {/* ── 8. Privacy Section ── */}
      <section className="hp-privacy section" aria-labelledby="privacy-heading">
        <div className="container">
          <div className="hp-privacy__inner">
            <div className="hp-privacy__content">
              <div className="hp-privacy__badge">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                  <path d="M7 1.5L2 4v4.5c0 2.5 2 4.5 5 5.5 3-1 5-3 5-5.5V4L7 1.5z" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round"/>
                  <path d="M5 7.5l1.5 1.5 2.5-2.5" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                Privacy
              </div>
              <h2 id="privacy-heading" className="h2 hp-privacy__title">
                Your Files Aren't Our Product.
              </h2>
              <p className="hp-privacy__body">
                AIOCompress processes files temporarily so they can be compressed and delivered
                back to you. Uploaded files, intermediate files and generated outputs are
                automatically removed according to the application's cleanup policy.
              </p>
              <div className="hp-privacy__highlights">
                {PRIVACY_HIGHLIGHTS.map((h) => (
                  <div key={h} className="privacy-highlight">
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                      <path d="M2.5 7.5l3 3 6-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    {h}
                  </div>
                ))}
              </div>
              <Link to="/privacy" className="hp-privacy__link">
                Read our full privacy policy →
              </Link>
            </div>
            <div className="hp-privacy__visual" aria-hidden="true">
              <div className="privacy-visual">
                <div className="privacy-visual__shield">
                  <svg width="64" height="64" viewBox="0 0 64 64" fill="none">
                    <path
                      d="M32 6L8 18v18c0 12 10 22 24 26 14-4 24-14 24-26V18L32 6z"
                      fill="#EEF0FF"
                      stroke="#6366F1"
                      strokeWidth="2"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M22 33l7 7 13-13"
                      stroke="#6366F1"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                <div className="privacy-visual__tag privacy-visual__tag--1">No tracking</div>
                <div className="privacy-visual__tag privacy-visual__tag--2">Auto-deleted</div>
                <div className="privacy-visual__tag privacy-visual__tag--3">Temporary</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 9. SEO Content ── */}
      <section className="hp-seo section section-alt" aria-labelledby="seo-heading">
        <div className="container">
          <div className="hp-seo__inner">
            <h2 id="seo-heading" className="h2 hp-seo__title">
              Online File Compression Made Simple
            </h2>
            <div className="hp-seo__body">
              <p>
                AIOCompress is an online file compression tool designed to reduce the size of
                images, videos, audio files, PDFs, documents, archives and folders.
              </p>
              <p>
                Different files require different compression strategies. Images can be optimized
                through quality and format changes, while videos can be reduced through codec,
                bitrate, resolution and audio optimization.
              </p>
              <p>
                For multiple files and folders, AIOCompress can create a downloadable archive while
                preserving the original directory structure when required.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── 10. FAQ ── */}
      <section className="hp-faq section" aria-labelledby="faq-heading">
        <div className="container">
          <div className="hp-faq__inner">
            <div className="hp-section-header">
              <h2 id="faq-heading" className="h2">Frequently Asked Questions</h2>
            </div>
            <Accordion items={FAQ_ITEMS} allowMultiple />
          </div>
        </div>
      </section>

      {/* ── 11. ViteNest Section ── */}
      <section className="hp-vitenest section section-alt" aria-labelledby="vitenest-heading">
        <div className="container">
          <div className="hp-vitenest__inner">
            <div className="hp-vitenest__logo" aria-hidden="true">VN</div>
            <h2 id="vitenest-heading" className="h2 hp-vitenest__title">
              More Free Tools from ViteNest
            </h2>
            <p className="hp-vitenest__desc">
              AIOCompress is part of the ViteNest ecosystem. Explore more practical online tools
              for everyday digital work.
            </p>
            <a
              href="https://vitenest.com/products"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary btn-lg btn-pill"
              id="vitenest-explore-btn"
            >
              Explore All ViteNest Tools ↗
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
