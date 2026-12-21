/** The AIOCompress mark: an "A" with a blue dot as its crossbar. Same drawing as public/favicon.svg. */
export function LogoMark({ light = false }: { light?: boolean }) {
  return (
    <svg className="logo-mark" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill={light ? '#FFFFFF' : '#0A0A0A'} />
      <path d="M7.5 23.5L16 8l8.5 15.5" stroke={light ? '#0A0A0A' : '#FFFFFF'} strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="16" cy="22.8" r="2.7" fill={light ? '#2563EB' : '#3B82F6'} />
    </svg>
  );
}
