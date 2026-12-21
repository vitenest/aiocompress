import { JsonLd } from './SEO';
import React from 'react';
import { Link } from 'react-router-dom';

/* ============================================================
   Button
   ============================================================ */
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'accent' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  pill?: boolean;
  loading?: boolean;
  children: React.ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  pill = false,
  loading = false,
  children,
  className = '',
  disabled,
  ...props
}: ButtonProps) {
  const classes = [
    'btn',
    `btn-${variant}`,
    size === 'sm' ? 'btn-sm' : size === 'lg' ? 'btn-lg' : '',
    pill ? 'btn-pill' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button className={classes} disabled={disabled || loading} {...props}>
      {loading && <span className="spinner" aria-hidden="true" style={{ width: 14, height: 14 }} />}
      {children}
    </button>
  );
}

/* ============================================================
   SecondaryButton
   ============================================================ */
export function SecondaryButton(props: Omit<ButtonProps, 'variant'>) {
  return <Button variant="secondary" {...props} />;
}

/* ============================================================
   Badge
   ============================================================ */
interface BadgeProps {
  variant?: 'accent' | 'success' | 'warning' | 'error' | 'neutral';
  children: React.ReactNode;
  className?: string;
}

export function Badge({ variant = 'neutral', children, className = '' }: BadgeProps) {
  return (
    <span className={`badge badge-${variant} ${className}`.trim()}>
      {children}
    </span>
  );
}

/* ============================================================
   Card
   ============================================================ */
interface CardProps {
  hover?: boolean;
  children: React.ReactNode;
  className?: string;
  as?: React.ElementType;
  [key: string]: unknown;
}

export function Card({ hover = false, children, className = '', as: Tag = 'div', ...props }: CardProps) {
  return (
    <Tag className={`card ${hover ? 'card-hover' : ''} ${className}`.trim()} {...props}>
      {children}
    </Tag>
  );
}

/* ============================================================
   SectionHeader: the title of a page
   ============================================================ */
interface SectionHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  centered?: boolean;
  className?: string;
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  centered = false,
  className = '',
}: SectionHeaderProps) {
  return (
    <div className={`section-header ${centered ? 'section-header--centered' : ''} ${className}`.trim()}>
      {eyebrow && <p className="section-header__eyebrow">{eyebrow}</p>}
      <h1 className="h2 section-header__title">{title}</h1>
      {description && <p className="section-header__desc body-lg">{description}</p>}
    </div>
  );
}

/* ============================================================
   Input
   ============================================================ */
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  id: string;
}

export function Input({ label, error, hint, id, className = '', ...props }: InputProps) {
  return (
    <div className="field">
      {label && (
        <label htmlFor={id} className="field__label">
          {label}
        </label>
      )}
      <input
        id={id}
        className={`input ${error ? 'input--error' : ''} ${className}`.trim()}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        {...props}
      />
      {hint && !error && (
        <p id={`${id}-hint`} className="field__hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="field__error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/* ============================================================
   Select
   ============================================================ */
interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  id: string;
  options: { value: string; label: string }[];
}

export function Select({ label, id, options, className = '', ...props }: SelectProps) {
  return (
    <div className="field">
      {label && (
        <label htmlFor={id} className="field__label">
          {label}
        </label>
      )}
      <select id={id} className={`select ${className}`.trim()} {...props}>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}

/* ============================================================
   Toggle
   ============================================================ */
interface ToggleProps {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
}

export function Toggle({ id, checked, onChange, label }: ToggleProps) {
  return (
    <div className="toggle-row">
      {label && (
        <label htmlFor={id} className="toggle-row__label">
          {label}
        </label>
      )}
      <label className="toggle" htmlFor={id} aria-label={label}>
        <input
          id={id}
          type="checkbox"
          role="switch"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span className="toggle__track" />
        <span className="toggle__thumb" />
      </label>
    </div>
  );
}

/* ============================================================
   Checkbox
   ============================================================ */
interface CheckboxProps extends React.InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
}

export function Checkbox({ id, label, className = '', ...props }: CheckboxProps) {
  return (
    <div className="checkbox-wrapper">
      <div className="checkbox">
        <input id={id} type="checkbox" {...props} />
      </div>
      <label htmlFor={id} className={`checkbox-label ${className}`.trim()}>
        {label}
      </label>
    </div>
  );
}

/* ============================================================
   Accordion
   ============================================================ */
interface AccordionItem {
  id: string;
  question: string;
  answer: string;
}

interface AccordionProps {
  items: AccordionItem[];
  allowMultiple?: boolean;
}

export function Accordion({ items, allowMultiple = false }: AccordionProps) {
  const [openIds, setOpenIds] = React.useState<Set<string>>(new Set());

  const toggle = (id: string) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        if (!allowMultiple) next.clear();
        next.add(id);
      }
      return next;
    });
  };

  return (
    <div className="accordion" role="list">
      {items.map((item) => {
        const isOpen = openIds.has(item.id);
        return (
          <div
            key={item.id}
            className="accordion__item"
            data-open={isOpen}
            role="listitem"
          >
            <button
              className="accordion__trigger"
              onClick={() => toggle(item.id)}
              aria-expanded={isOpen}
              aria-controls={`accordion-content-${item.id}`}
              id={`accordion-trigger-${item.id}`}
            >
              {item.question}
              <svg
                className="accordion__icon"
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M3 6L8 11L13 6"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
            <div
              id={`accordion-content-${item.id}`}
              className="accordion__content"
              role="region"
              aria-labelledby={`accordion-trigger-${item.id}`}
              aria-hidden={!isOpen}
            >
              <p className="accordion__body">{item.answer}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ============================================================
   LoadingSpinner
   ============================================================ */
interface SpinnerProps {
  size?: number;
  label?: string;
}

export function LoadingSpinner({ size = 20, label = 'Loading…' }: SpinnerProps) {
  return (
    <span
      className="spinner"
      role="status"
      aria-label={label}
      style={{ width: size, height: size }}
    />
  );
}

/* ============================================================
   ProgressBar
   ============================================================ */
interface ProgressBarProps {
  value: number; // 0–100
  label?: string;
  id?: string;
}

export function ProgressBar({ value, label, id }: ProgressBarProps) {
  const clampedValue = Math.min(100, Math.max(0, value));
  return (
    <div
      className="progress-bar"
      role="progressbar"
      aria-valuenow={clampedValue}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ?? 'Progress'}
      id={id}
    >
      <div
        className="progress-bar__fill"
        style={{ width: `${clampedValue}%` }}
      />
    </div>
  );
}

/* ============================================================
   Tooltip
   ============================================================ */
interface TooltipProps {
  content: string;
  children: React.ReactNode;
}

export function Tooltip({ content, children }: TooltipProps) {
  return (
    <span className="tooltip-wrapper">
      {children}
      <span className="tooltip-content" role="tooltip">
        {content}
      </span>
    </span>
  );
}

/* ============================================================
   Modal
   ============================================================ */
interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  id?: string;
}

export function Modal({ open, onClose, title, children, id = 'modal' }: ModalProps) {
  React.useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open, onClose]);

  React.useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  if (!open) return null;

  return (
    <div className="modal-overlay" role="presentation" onClick={onClose}>
      <div
        id={id}
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal__header">
          <h2 id={`${id}-title`} className="h3">
            {title}
          </h2>
          <button
            className="modal__close-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M1 1L15 15M15 1L1 15" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div className="modal__body">{children}</div>
      </div>
    </div>
  );
}

/* ============================================================
   Toast
   ============================================================ */
interface ToastItem {
  id: string;
  message: string;
  type?: 'success' | 'error' | 'warning' | 'info';
}

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  const icons: Record<string, string> = {
    success: '✓',
    error: '✕',
    warning: '!',
    info: 'i',
  };

  return (
    <div className="toast-container" aria-live="polite" aria-atomic="false">
      {toasts.map((t) => (
        <div key={t.id} className={`toast toast--${t.type ?? 'info'}`} role="status">
          {t.type && (
            <span className={`toast__icon toast__icon--${t.type}`} aria-hidden="true">
              {icons[t.type]}
            </span>
          )}
          <span className="toast__message">{t.message}</span>
          <button
            className="toast__close"
            onClick={() => onDismiss(t.id)}
            aria-label="Dismiss notification"
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
              <path d="M1 1L11 11M11 1L1 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      ))}
    </div>
  );
}

/* ============================================================
   AdSlot
   ============================================================ */
type AdSlotPosition = 'top' | 'left' | 'right' | 'content' | 'result' | 'mobile' | 'footer';

interface AdSlotProps {
  position: AdSlotPosition;
  className?: string;
}

export function AdSlot({ position, className = '' }: AdSlotProps) {
  const sidePositions: AdSlotPosition[] = ['left', 'right'];
  const isSide = sidePositions.includes(position);

  return (
    <div
      className={`ad-slot ad-slot--${isSide ? 'side' : position} ${className}`.trim()}
      aria-label="Advertisement"
      role="complementary"
    >
      <span>Advertisement</span>
    </div>
  );
}

/* ============================================================
   FileIcon
   ============================================================ */
interface FileIconProps {
  extension: string;
  size?: number;
}

const EXT_COLORS: Record<string, string> = {
  jpg: '#F97316', jpeg: '#F97316', png: '#3B82F6', gif: '#8B5CF6',
  webp: '#06B6D4', avif: '#10B981', heic: '#F59E0B',
  mp4: '#EF4444', mov: '#EF4444', avi: '#DC2626', webm: '#F87171',
  mp3: '#A855F7', wav: '#7C3AED', flac: '#6D28D9', aac: '#9333EA',
  pdf: '#DC2626',
  doc: '#2563EB', docx: '#2563EB', xls: '#16A34A', xlsx: '#16A34A',
  ppt: '#EA580C', pptx: '#EA580C',
  zip: '#D97706', '7z': '#D97706', tar: '#D97706', gz: '#D97706',
};

export function FileIcon({ extension, size = 40 }: FileIconProps) {
  const ext = extension.toLowerCase().replace('.', '');
  const color = EXT_COLORS[ext] ?? '#6B7280';
  const label = ext.toUpperCase();

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label={`${label} file`}
      role="img"
    >
      <rect width="40" height="40" rx="8" fill={color} fillOpacity="0.1" />
      <text
        x="20"
        y="24"
        textAnchor="middle"
        fontSize="10"
        fontWeight="700"
        fontFamily="Inter, sans-serif"
        fill={color}
        letterSpacing="0.02em"
      >
        {label.slice(0, 4)}
      </text>
    </svg>
  );
}

/* ============================================================
   EmptyState
   ============================================================ */
interface EmptyStateProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
}

export function EmptyState({ title, description, action, icon }: EmptyStateProps) {
  return (
    <div className="empty-state">
      {icon ? (
        <div className="empty-state__icon">{icon}</div>
      ) : (
        <div className="empty-state__icon">
          <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
            <path
              d="M11 2L14 8H20L15.5 12L17 18L11 14.5L5 18L6.5 12L2 8H8L11 2Z"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      )}
      <div>
        <h3 className="h3" style={{ marginBottom: '0.5rem' }}>{title}</h3>
        {description && <p className="body-lg">{description}</p>}
      </div>
      {action}
    </div>
  );
}

/* ============================================================
   ErrorState
   ============================================================ */
interface ErrorStateProps {
  title?: string;
  description?: string;
  action?: React.ReactNode;
}

export function ErrorState({
  title = 'Something went wrong',
  description = 'An unexpected error occurred. Please try again.',
  action,
}: ErrorStateProps) {
  return (
    <div className="error-state">
      <div className="error-state__icon">
        <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
          <circle cx="11" cy="11" r="9" stroke="currentColor" strokeWidth="1.5" />
          <path d="M11 7V11" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
          <circle cx="11" cy="15" r="1" fill="currentColor" />
        </svg>
      </div>
      <div>
        <h3 className="h3" style={{ marginBottom: '0.5rem' }}>{title}</h3>
        <p className="body-lg">{description}</p>
      </div>
      {action}
    </div>
  );
}

/* ============================================================
   Breadcrumbs
   ============================================================ */
interface Crumb {
  label: string;
  to?: string;
}

interface BreadcrumbsProps {
  items: Crumb[];
}

export function Breadcrumbs({ items }: BreadcrumbsProps) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": items.map((crumb, index) => ({
      "@type": "ListItem",
      "position": index + 1,
      "name": crumb.label,
      "item": crumb.to ? `https://aiocompress.com${crumb.to}` : undefined
    }))
  };

  return (
    <nav aria-label="Breadcrumb" className="breadcrumbs">
      <JsonLd data={schema} />
      {items.map((crumb, index) => {
        const isLast = index === items.length - 1;
        return (
          <span key={index} className={`breadcrumbs__item${isLast ? ' breadcrumbs__item--current' : ''}`}>
            {index > 0 && (
              <svg
                className="breadcrumbs__sep"
                width="12"
                height="12"
                viewBox="0 0 12 12"
                fill="none"
                aria-hidden="true"
              >
                <path d="M4 2L8 6L4 10" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
            {isLast || !crumb.to ? (
              <span>{crumb.label}</span>
            ) : (
              <Link to={crumb.to}>{crumb.label}</Link>
            )}
          </span>
        );
      })}
    </nav>
  );
}
