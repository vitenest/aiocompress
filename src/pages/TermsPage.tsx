import { SEO } from '../components/SEO';
import { SectionHeader } from '../components/ui';

export default function TermsPage() {
  return (
    <div className="container" style={{ padding: '3rem 1rem', maxWidth: '800px', margin: '0 auto' }}>
      <SEO title="Terms of Service | AIOCompress" path="/terms" />
      <SectionHeader title="Terms of Service" centered />
      
      <div className="prose" style={{ marginTop: '2rem' }}>
        <h3>1. Use of Service</h3>
        <p>AIOCompress provides an online utility to compress files. By using the service, you agree to comply with these terms. The service is provided "as is" and for personal or professional use.</p>

        <h3>2. Acceptable Use</h3>
        <p>You agree to use AIOCompress only for lawful purposes. You must not attempt to compromise the security of the application, reverse-engineer our compression nodes, or abuse the API.</p>

        <h3>3. File Ownership</h3>
        <p>You retain full intellectual property rights and ownership of any files you upload to AIOCompress. We claim no ownership over your original or compressed files.</p>

        <h3>4. Prohibited Content</h3>
        <p>You may not use AIOCompress to process files that contain illegal material, malware, child exploitation imagery, or content that infringes on third-party copyrights. We reserve the right to immediately terminate processing for abusive uploads.</p>

        <h3>5. Processing Limitations</h3>
        <p>AIOCompress enforces rate limits, file size limits, and session limits to maintain stability for all users. These limits are dynamic and subject to change without notice. Attempting to circumvent these limits is a violation of these terms.</p>

        <h3>6. Third-Party Integrations</h3>
        <p>If you connect AIOCompress to third-party cloud providers, you agree to adhere to their respective terms of service. We are not responsible for the availability or actions of these third-party platforms.</p>

        <h3>7. Availability</h3>
        <p>While we strive for 99.9% uptime, AIOCompress does not guarantee uninterrupted service. We reserve the right to suspend or restrict access to the service for maintenance or updates at any time.</p>

        <h3>8. Downloads</h3>
        <p>Processed files are made available via secure, temporary download URLs. It is your responsibility to download your files before the temporary link expires. Once a link expires, the file is permanently deleted and cannot be recovered.</p>

        <h3>9. Limitation of Liability</h3>
        <p>AIOCompress and its operators shall not be held liable for any data loss, corruption, downtime, or indirect damages resulting from the use of our service. You are solely responsible for keeping backups of your original files.</p>

        <h3>10. Changes</h3>
        <p>We reserve the right to modify these Terms of Service at any time. Continued use of the application after changes implies acceptance of the new terms.</p>

        <h3>11. Contact</h3>
        <p>If you have any legal inquiries regarding these Terms of Service, please reach out to us via our Contact page.</p>
      </div>
    </div>
  );
}
