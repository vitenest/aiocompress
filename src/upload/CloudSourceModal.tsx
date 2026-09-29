/* ============================================================
   Upload System — Cloud Source Modal
   Handles Dropbox, Google Drive, OneDrive integrations.
   Shows a professional configuration requirement message when
   credentials/SDKs are not configured.
   ============================================================ */

import type React from 'react';
import { Modal } from '../components/ui';

type CloudProvider = 'dropbox' | 'gdrive' | 'onedrive';

interface CloudSourceModalProps {
  open: boolean;
  provider: CloudProvider | null;
  onClose: () => void;
}

const PROVIDER_META: Record<CloudProvider, {
  name: string;
  icon: React.ReactNode;
  docsUrl: string;
  envKey: string;
}> = {
  dropbox: {
    name: 'Dropbox',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 3.5L6 7.25l6 3.75 6-3.75L12 3.5zM6 14.75l6 3.75 6-3.75-6-3.75-6 3.75zM6 7.25L.5 11l5.5 3.44L12 11 6 7.25zM18 7.25L12 11l5.5 3.44L23 11 18 7.25zM12 15.75l-5.5 3.44 1 .56 4.5-2.81 4.5 2.81 1-.56L12 15.75z" fill="#0061FF"/>
      </svg>
    ),
    docsUrl: 'https://www.dropbox.com/developers/chooser',
    envKey:  'VITE_DROPBOX_APP_KEY',
  },
  gdrive: {
    name: 'Google Drive',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M8.56 3h6.88L22 16H2L8.56 3z" fill="#4285F4" fillOpacity="0.85"/>
        <path d="M2 16l4 5h12l4-5H2z" fill="#34A853" fillOpacity="0.85"/>
        <path d="M2 16L8.56 3 5 9.5 2 16z" fill="#FBBC05" fillOpacity="0.85"/>
      </svg>
    ),
    docsUrl: 'https://developers.google.com/drive/picker',
    envKey:  'VITE_GOOGLE_DRIVE_API_KEY',
  },
  onedrive: {
    name: 'OneDrive',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M14.5 9.5C15.9 7.4 18.3 6 21 6c.3 0 .7 0 1 .1C21.3 3.7 19 2 16.3 2c-2.2 0-4.1 1.2-5.1 3 .4-.1.8-.1 1.2-.1 1 0 1.9.2 2.7.6l-.6 4zM2 17c0 2.8 2.2 5 5 5h12.3c2.6 0 4.7-2.1 4.7-4.7 0-.4-.1-.8-.2-1.2-1.2.8-2.6 1.2-4.1 1.2-2.4 0-4.5-1.1-5.9-2.8-2.3.5-4.5-.4-5.8-2.2-.9.5-1.5 1.4-1.5 2.4v.3C3 15.3 2 16 2 17z" fill="#0078D4"/>
      </svg>
    ),
    docsUrl: 'https://learn.microsoft.com/en-us/onedrive/developer/controls/file-pickers/',
    envKey:  'VITE_ONEDRIVE_CLIENT_ID',
  },
};

/**
 * Check if a cloud provider is configured.
 * Real integrations require env vars set at build time.
 */
function isConfigured(provider: CloudProvider): boolean {
  switch (provider) {
    case 'dropbox':
      return !!(import.meta.env['VITE_DROPBOX_APP_KEY'] as string | undefined);
    case 'gdrive':
      return !!(import.meta.env['VITE_GOOGLE_DRIVE_API_KEY'] as string | undefined);
    case 'onedrive':
      return !!(import.meta.env['VITE_ONEDRIVE_CLIENT_ID'] as string | undefined);
  }
}

export function CloudSourceModal({ open, provider, onClose }: CloudSourceModalProps) {
  if (!provider) return null;

  const meta        = PROVIDER_META[provider];
  const configured  = isConfigured(provider);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Connect to ${meta.name}`}
      id="cloud-source-modal"
    >
      <div className="cloud-modal">
        <div className="cloud-modal__icon">{meta.icon}</div>

        {configured ? (
          /* Real picker would launch here */
          <div className="cloud-modal__body">
            <p className="cloud-modal__text">
              Launching {meta.name} picker…
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', paddingTop: '1rem' }}>
              <span className="spinner" style={{ width: 24, height: 24 }} aria-label="Loading" />
            </div>
          </div>
        ) : (
          /* Configuration required */
          <div className="cloud-modal__body">
            <h3 className="cloud-modal__config-title">Configuration Required</h3>
            <p className="cloud-modal__text">
              {meta.name} integration requires a developer API key to be configured
              in the deployment environment. This feature is not yet active on this instance.
            </p>

            <div className="cloud-modal__env-block">
              <p className="cloud-modal__env-label">Required environment variable:</p>
              <code className="cloud-modal__env-code">{meta.envKey}</code>
            </div>

            <p className="cloud-modal__text cloud-modal__text--sm">
              To enable this integration, set the environment variable above and configure
              the corresponding OAuth application in the {meta.name} developer console.
            </p>

            <div className="cloud-modal__actions">
              <a
                href={meta.docsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary btn-sm"
              >
                View {meta.name} Developer Docs ↗
              </a>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={onClose}
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
