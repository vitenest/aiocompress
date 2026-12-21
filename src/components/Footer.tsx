import { LogoMark } from './Logo';
import { restartCompressor } from '../upload/startCompressing';
import { Link } from 'react-router-dom';

// Messages go through the contact page of ViteNest
export const CONTACT = 'https://vitenest.com/contact';

const TOOLS_LINKS = [
  { label: 'Image Compressor', to: '/image-compressor' },
  { label: 'Video Compressor', to: '/video-compressor' },
  { label: 'PDF Compressor', to: '/pdf-compressor' },
  { label: 'Document Compressor', to: '/document-compressor' },
  { label: 'Archive Compressor', to: '/archive-compressor' },
  { label: 'Folder Compressor', to: '/folder-compressor' },
];

const RESOURCE_LINKS = [
  { label: 'All Tools', to: '/tools' },
  { label: 'Compression Guide', to: '/compression-guide' },
  { label: 'Supported Formats', to: '/compression-guide#formats' },
  { label: 'Privacy', to: '/privacy' },
  { label: 'Terms', to: '/terms' },
  { label: 'Contact', to: CONTACT },
];

const LEGAL_LINKS = [
  { label: 'Privacy', to: '/privacy' },
  { label: 'Terms', to: '/terms' },
  { label: 'Contact', to: CONTACT },
];

/** Pages of this website open here, others in a new tab */
function FooterLink({ to, label, className }: { to: string; label: string; className: string }) {
  return to.startsWith('/')
    ? <Link to={to} className={className}>{label}</Link>
    : <a href={to} target="_blank" rel="noopener noreferrer" className={className}>{label}</a>;
}

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer" role="contentinfo">
      <div className="container">
        {/* Top section */}
        <div className="site-footer__top">
          {/* Brand */}
          <div className="site-footer__brand">
            <Link to="/" className="site-footer__logo" onClick={restartCompressor} aria-label="AIOCompress home">
              <LogoMark light />
              <span className="logo-text logo-text--light">AIOCompress</span>
            </Link>
            <p className="site-footer__tagline">
              Simple, powerful file compression for images, videos, documents, audio and archives.
            </p>
          </div>

          {/* Tools column */}
          <div className="site-footer__col">
            <h3 className="site-footer__col-title">Tools</h3>
            <ul className="site-footer__link-list">
              {TOOLS_LINKS.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className="site-footer__link">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Resources column */}
          <div className="site-footer__col">
            <h3 className="site-footer__col-title">Resources</h3>
            <ul className="site-footer__link-list">
              {RESOURCE_LINKS.map((link) => (
                <li key={link.to}>
                  <FooterLink {...link} className="site-footer__link" />
                </li>
              ))}
            </ul>
          </div>

          {/* ViteNest column */}
          <div className="site-footer__col">
            <h3 className="site-footer__col-title">ViteNest</h3>
            <p className="site-footer__ecosystem-text">
              AIOCompress is part of the ViteNest ecosystem.
            </p>
            <a
              href="https://vitenest.com/products"
              target="_blank"
              rel="noopener noreferrer"
              className="site-footer__cta-btn"
              id="footer-explore-tools"
            >
              Explore More Tools
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                <path
                  d="M1.5 10.5L10.5 1.5M10.5 1.5H5M10.5 1.5V7"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </a>
          </div>
        </div>

        {/* Divider */}
        <hr className="site-footer__divider" />

        {/* Bottom */}
        <div className="site-footer__bottom">
          <p className="site-footer__copy">
            &copy; {year} AIOCompress.com —{' '}
            <a
              href="https://vitenest.com"
              target="_blank"
              rel="noopener noreferrer"
              className="site-footer__copy-link"
            >
              A ViteNest Product
            </a>
            {' '}· Developed by{' '}
            <a
              href="https://viterank.com"
              target="_blank"
              rel="noopener noreferrer"
              className="site-footer__copy-link"
            >
              ViteRank
            </a>
          </p>
          <nav aria-label="Legal navigation">
            <ul className="site-footer__legal-list">
              {LEGAL_LINKS.map((link) => (
                <li key={link.to}>
                  <FooterLink {...link} className="site-footer__legal-link" />
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}
