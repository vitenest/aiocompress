import { SEO } from '../components/SEO';
import { SectionHeader } from '../components/ui';

export default function TermsPage() {
  return (
    <div className="container" style={{ padding: '3rem 1rem', maxWidth: '800px', margin: '0 auto' }}>
      <SEO path="/terms" />
      <SectionHeader title="Terms of Service" centered />
      
      <div className="prose" style={{ marginTop: '2rem' }}>
        <h3>1. Use of Service</h3>
        <p>AIOCompress provides an online utility to compress files. By using the service, you agree to comply with these terms. The service is provided "as is" and for personal or professional use.</p>

        <h3>2. Acceptable Use</h3>
        <p>You agree to use AIOCompress only for lawful purposes. You must not attempt to compromise the security of the application, disrupt the website, or abuse its API.</p>

        <h3>3. File Ownership</h3>
        <p>You retain full intellectual property rights and ownership of any files you compress with AIOCompress. Your files stay on your device, and we claim no ownership over the originals or the results.</p>

        <h3>4. Prohibited Content</h3>
        <p>You may not use AIOCompress to process files that contain illegal material, malware, child exploitation imagery, or content that infringes on third-party copyrights. You are responsible for the files you process.</p>

        <h3>5. Processing Limitations</h3>
        <p>Compression runs on your own device, so speed and the largest file you can process depend on its memory and processor. AIOCompress also limits the size and number of files, and these limits may change without notice.</p>

        <h3>6. Third-Party Integrations</h3>
        <p>If you connect AIOCompress to third-party cloud providers, you agree to adhere to their respective terms of service. We are not responsible for the availability or actions of these third-party platforms.</p>

        <h3>7. Availability</h3>
        <p>While we strive for 99.9% uptime, AIOCompress does not guarantee uninterrupted service. We reserve the right to suspend or restrict access to the service for maintenance or updates at any time.</p>

        <h3>8. Downloads</h3>
        <p>Compressed files exist only in your browser until you download them. Save the result before you close the tab or start again. We have no copy and cannot recover it for you.</p>

        <h3>9. Limitation of Liability</h3>
        <p>AIOCompress and its operators shall not be held liable for any data loss, corruption, downtime, or indirect damages resulting from the use of our service. You are solely responsible for keeping backups of your original files.</p>

        <h3>10. Changes</h3>
        <p>We reserve the right to modify these Terms of Service at any time. Continued use of the application after changes implies acceptance of the new terms.</p>

        <h3>11. Contact</h3>
        <p>If you have any legal inquiries regarding these Terms of Service, please write to us through the <a href="https://vitenest.com/contact" target="_blank" rel="noopener noreferrer">contact page</a>.</p>
      </div>
    </div>
  );
}
