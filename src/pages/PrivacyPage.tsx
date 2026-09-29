import { SEO } from '../components/SEO';
import { SectionHeader } from '../components/ui';

export default function PrivacyPage() {
  return (
    <div className="container" style={{ padding: '3rem 1rem', maxWidth: '800px', margin: '0 auto' }}>
      <SEO title="Privacy Policy | AIOCompress" path="/privacy" />
      <SectionHeader title="Privacy Policy" centered />
      
      <div className="prose" style={{ marginTop: '2rem' }}>
        <p>At AIOCompress, your privacy and file security are our primary concerns. We believe in being fully transparent about how your data is handled during the compression process.</p>

        <h3>1. Files Uploaded for Processing</h3>
        <p>When you use AIOCompress, you upload files from your device to our secure servers to perform the compression. We only process the files you explicitly select and upload.</p>

        <h3>2. Temporary Storage & Processing</h3>
        <p>We do not claim that "files are never stored." In order to compress your files (especially large videos or archives), they must be temporarily saved to our backend processing nodes. The processing happens in a secure, isolated environment.</p>

        <h3>3. Automatic Deletion</h3>
        <p>Your files are strictly temporary. Once a job is completed or expires, our automated cleanup worker permanently deletes both your original files and the compressed outputs from our storage disks. We do not keep backups of your personal files.</p>

        <h3>4. Analytics Metadata</h3>
        <p>We collect basic, anonymous telemetry to improve our service (e.g., total bytes compressed globally, success vs failure rates, and file extensions used). This metadata cannot be tied back to your specific files or personal identity.</p>

        <h3>5. Cookies</h3>
        <p>We use essential cookies to maintain your current compression session and settings. We do not use tracking cookies to follow your activity across the internet.</p>

        <h3>6. Advertising</h3>
        <p>To keep the service free, AIOCompress displays advertisements. Our ad partners may use standard contextual ad-delivery mechanisms, but they do not have access to your uploaded files or any personal data associated with your compression jobs.</p>

        <h3>7. Third-Party Providers</h3>
        <p>We utilize trusted cloud infrastructure (such as AWS or DigitalOcean) to host our processing nodes. These providers are bound by strict security and compliance standards. They cannot intercept or view your processed files.</p>
        
        <h3>8. Cloud Import Providers</h3>
        <p>If you choose to import files from third-party services (like Google Drive or Dropbox), we only request the minimum permissions necessary to download the selected file for temporary processing.</p>

        <h3>9. Security</h3>
        <p>All transfers between your browser and our servers are secured with TLS encryption (HTTPS). While we take every commercially reasonable precaution, no transmission over the internet is 100% secure.</p>

        <h3>10. User Rights</h3>
        <p>Since we do not permanently store your files or require an account to use the service, there is no persistent profile to delete. Your data is already forgotten immediately after your session ends.</p>

        <h3>11. Contact</h3>
        <p>If you have any questions or concerns regarding this privacy policy, please contact us via our Contact page.</p>
      </div>
    </div>
  );
}
