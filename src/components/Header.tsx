import { LogoMark } from './Logo';
import { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useNavigate, useNavigationType, useLocation } from 'react-router-dom';
import { restartCompressor, startCompressing } from '../upload/startCompressing';

const NAV_LINKS = [
  { label: 'Image', to: '/image-compressor' },
  { label: 'Video', to: '/video-compressor' },
  { label: 'Document', to: '/document-compressor' },
  { label: 'Archive', to: '/archive-compressor' },
];

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Scroll to the section a link points to, such as /#compressor-workspace. Other links start at the top.
  const navigation = useNavigationType();
  useEffect(() => {
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
    else if (navigation !== 'POP') window.scrollTo({ top: 0, behavior: 'instant' });
  }, [location, navigation]);

  const handleCompressNow = () => {
    if (!startCompressing()) navigate('/#compressor-workspace');
  };

  return (
    <header className={`site-header${scrolled ? ' site-header--scrolled' : ''}`} role="banner">
      <div className="container site-header__inner">
        {/* Logo */}
        <Link to="/" className="site-header__logo" onClick={restartCompressor} aria-label="AIOCompress home">
          <LogoMark />
          <span className="logo-text">AIOCompress</span>
        </Link>

        {/* Desktop Nav */}
        <nav className="site-header__nav hide-mobile" aria-label="Main navigation">
          <ul className="site-header__nav-list">
            {NAV_LINKS.map((link) => (
              <li key={link.to}>
                <NavLink
                  to={link.to}
                  className={({ isActive }) =>
                    `site-header__nav-link${isActive ? ' site-header__nav-link--active' : ''}`
                  }
                >
                  {link.label}
                </NavLink>
              </li>
            ))}
            <li>
              <a
                href="https://vitenest.com/products"
                target="_blank"
                rel="noopener noreferrer"
                className="site-header__nav-link"
              >
                More Tools
                <svg
                  className="site-header__ext-icon"
                  width="10"
                  height="10"
                  viewBox="0 0 10 10"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M1 9L9 1M9 1H4M9 1V6"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </a>
            </li>
          </ul>
        </nav>

        {/* CTA */}
        <div className="site-header__actions">
          <button
            id="header-compress-now"
            className="btn btn-primary btn-pill"
            onClick={handleCompressNow}
            aria-label="Compress now"
          >
            Compress Now
          </button>
          <MobileMenuButton />
        </div>
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ */
/* Mobile Menu Button — triggers MobileMenu overlay                    */
/* ------------------------------------------------------------------ */
function MobileMenuButton() {
  const [open, setOpen] = useState(false);

  const handleOpen = () => setOpen(true);
  const handleClose = () => setOpen(false);

  return (
    <>
      <button
        className="hamburger hide-desktop"
        onClick={handleOpen}
        aria-label="Open navigation menu"
        aria-expanded={open}
        aria-controls="mobile-menu"
      >
        <span className="hamburger__line" />
        <span className="hamburger__line" />
        <span className="hamburger__line" />
      </button>
      <MobileMenu open={open} onClose={handleClose} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Mobile Menu                                                          */
/* ------------------------------------------------------------------ */
const MOBILE_NAV_LINKS = [
  { label: 'Image Compressor', to: '/image-compressor' },
  { label: 'Video Compressor', to: '/video-compressor' },
  { label: 'PDF Compressor', to: '/pdf-compressor' },
  { label: 'Document Compressor', to: '/document-compressor' },
  { label: 'Archive Compressor', to: '/archive-compressor' },
  { label: 'Folder Compressor', to: '/folder-compressor' },
];

interface MobileMenuProps {
  open: boolean;
  onClose: () => void;
}

function MobileMenu({ open, onClose }: MobileMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open, onClose]);

  // Lock body scroll when open
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  return (
    <>
      {/* Backdrop */}
      <div
        className={`mobile-menu-backdrop${open ? ' mobile-menu-backdrop--visible' : ''}`}
        aria-hidden="true"
        onClick={onClose}
      />

      {/* Drawer */}
      <div
        id="mobile-menu"
        ref={menuRef}
        className={`mobile-menu${open ? ' mobile-menu--open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
      >
        <div className="mobile-menu__header">
          <Link to="/" className="site-header__logo" onClick={() => { onClose(); restartCompressor(); }} aria-label="AIOCompress home">
            <LogoMark />
            <span className="logo-text">AIOCompress</span>
          </Link>
          <button className="mobile-menu__close" onClick={onClose} aria-label="Close navigation menu">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
              <path d="M1 1L17 17M17 1L1 17" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <nav aria-label="Mobile navigation">
          <ul className="mobile-menu__list">
            {MOBILE_NAV_LINKS.map((link) => (
              <li key={link.to}>
                <NavLink
                  to={link.to}
                  className={({ isActive }) =>
                    `mobile-menu__link${isActive ? ' mobile-menu__link--active' : ''}`
                  }
                  onClick={onClose}
                >
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mobile-menu__footer">
          <a
            href="https://vitenest.com/products"
            target="_blank"
            rel="noopener noreferrer"
            className="mobile-menu__more-tools"
            onClick={onClose}
          >
            <span>More Tools</span>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <path
                d="M2 12L12 2M12 2H6M12 2V8"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </a>
        </div>
      </div>
    </>
  );
}
