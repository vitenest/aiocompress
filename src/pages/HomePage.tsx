import type React from 'react';
import { Link } from 'react-router-dom';
import { SEO, appSchema, faqSchema } from '../components/SEO';
import { Accordion } from '../components/ui';
import { AdSlot } from '../components/AdSlot';
import { ToolShell } from '../components/ToolShell';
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
    color: '#2563EB',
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
    color: '#2563EB',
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
    color: '#2563EB',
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
    color: '#2563EB',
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
    color: '#2563EB',
    to: '/folder-compressor',
  },
];

const HOW_STEPS = [
  {
    title: 'Choose Your Files',
    desc: 'Select individual files, multiple files or an entire folder.',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 3v13M7 8l5-5 5 5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M3 17v2a2 2 0 002 2h14a2 2 0 002-2v-2" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"/>
      </svg>
    ),
  },
  {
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
    desc: 'Files are compressed in your browser and never leave your device.',
    icon: (
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
        <path d="M9 2L3 5v5c0 3.5 2.5 6 6 7 3.5-1 6-3.5 6-7V5L9 2z" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round"/>
        <path d="M6.5 9l2 2 3-3" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    ),
  },
];

const PRIVACY_STEPS = [
  { title: 'You choose a file', desc: 'It opens in your browser. Nothing is uploaded.' },
  { title: 'Your device compresses it', desc: 'All the work happens on your own computer or phone.' },
  { title: 'You save the result', desc: 'The smaller file goes straight to your downloads.' },
  { title: 'Close the tab, and it’s gone', desc: 'We never receive your files, so there is nothing for us to delete.' },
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
    answer: 'Yes. Choosing a folder can preserve the original directory structure or flatten the files into a single output folder.',
  },
  {
    id: 'faq-4',
    question: 'Can I target a specific file size?',
    answer: 'For supported media, you can specify an approximate target size. The compression engine attempts to reach the requested size while retaining as much quality as possible.',
  },
  {
    id: 'faq-5',
    question: 'Are my files uploaded or stored?',
    answer: 'No. Your files are compressed in your own browser. They are never uploaded, so we never see or store them.',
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
      <SEO
        path="/"
        schema={[
          appSchema('AIOCompress', '/', route.description, ['Compress images', 'Compress videos', 'Compress PDFs', 'Compress documents', 'Compress audio', 'Compress folders', 'Exact file size']),
          faqSchema(FAQ_ITEMS),
        ]}
      />



      {/* ── 2. Hero ── */}
      <section className="hp-hero" aria-labelledby="tool-title">
        <div className="container">
          <ToolShell title="All in one compression" subtitle="Compress anything with the highest quality possible.">
            <UsageCounter />
          </ToolShell>
        </div>
      </section>

      {/* ── Content Ad ── */}
      <div className="hp-ad">
        <AdSlot placement="content" desktop={true} mobile={true} minHeight={90} maxWidth={970} enabled={true} />
      </div>


      {/* ── 5. Supported Formats ── */}
      <section className="hp-formats hp-section" aria-labelledby="formats-heading">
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
                style={{ '--file': fc.color } as React.CSSProperties}
                id={`format-card-${fc.id}`}
              >
                <span className="format-card__icon">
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
          <p className="hp-formats__all"><Link to="/tools">See all tools →</Link></p>
        </div>
      </section>

      {/* ── 6. How It Works ── */}
      <section id="how-it-works" className="hp-how hp-section" aria-labelledby="how-heading">
        <div className="container">
          <div className="hp-panel hp-panel--dark">
          <div className="hp-section-header">
            <h2 id="how-heading" className="h2">Compress in Three Simple Steps</h2>
          </div>
          <div className="hp-how__grid">
            {HOW_STEPS.map((step, i) => (
              <div key={step.title} className="how-step">
                <div className="how-step__top">
                  <span className="how-step__num" aria-hidden="true">{i + 1}</span>
                  <span className="how-step__icon">{step.icon}</span>
                </div>
                <h3 className="how-step__title">{step.title}</h3>
                <p className="how-step__desc">{step.desc}</p>
              </div>
            ))}
          </div>
          </div>
        </div>
      </section>

      {/* ── 7. Why AIOCompress ── */}
      <section className="hp-why hp-section" aria-labelledby="why-heading">
        <div className="container hp-split">
          <h2 id="why-heading" className="h2">Compression Without the Complexity</h2>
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
      <div className="hp-ad">
        <AdSlot placement="content" desktop={true} mobile={true} minHeight={250} maxWidth={728} enabled={true} />
      </div>
      {/* ── 8. Privacy Section ── */}
      <section className="hp-privacy hp-section" aria-labelledby="privacy-heading">
        <div className="container">
          <div className="hp-panel hp-privacy__inner">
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
                AIOCompress compresses your files inside your own browser. They are never
                uploaded, so nobody else can see, copy or keep them.
              </p>
              <Link to="/privacy" className="hp-privacy__link">
                Read our full privacy policy →
              </Link>
            </div>
            <ol className="privacy-steps">
              {PRIVACY_STEPS.map((step, i) => (
                <li key={step.title} className="privacy-step">
                  <span className="privacy-step__num" aria-hidden="true">{i + 1}</span>
                  <div>
                    <h3 className="privacy-step__title">{step.title}</h3>
                    <p className="privacy-step__desc">{step.desc}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* ── 9. SEO Content ── */}
      <section className="hp-seo hp-section" aria-labelledby="seo-heading">
        <div className="container">
          <div className="hp-split">
            <h2 id="seo-heading" className="h2 hp-seo__title">
              Online File Compression Made Simple
            </h2>
            <div className="hp-seo__body">
              <p>
                AIOCompress is a free online file compressor. It reduces the size of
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
      <section className="hp-faq hp-section" aria-labelledby="faq-heading">
        <div className="container">
          <div className="hp-split">
            <h2 id="faq-heading" className="h2">Frequently Asked Questions</h2>
            <Accordion items={FAQ_ITEMS} allowMultiple />
          </div>
        </div>
      </section>

      {/* ── 11. ViteNest Section ── */}
      <section className="hp-vitenest hp-section" aria-labelledby="vitenest-heading">
        <div className="container">
          <div className="hp-panel hp-vitenest__inner">
            <div>
            <h2 id="vitenest-heading" className="h2 hp-vitenest__title">
              More Free Tools from ViteNest
            </h2>
            <p className="hp-vitenest__desc">
              AIOCompress is part of the ViteNest ecosystem. Explore more practical online tools
              for everyday digital work.
            </p>
            </div>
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
