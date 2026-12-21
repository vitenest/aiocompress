import { SEO } from '../components/SEO';
import { SectionHeader } from '../components/ui';

export default function PrivacyPage() {
  return (
    <div className="container" style={{ padding: '3rem 1rem', maxWidth: '800px', margin: '0 auto' }}>
      <SEO path="/privacy" />
      <SectionHeader title="Privacy Policy" centered />
      
      <div className="prose" style={{ marginTop: '2rem' }}>
        <p>AIOCompress compresses your files inside your own browser. Your files are never uploaded to us. This page explains what that means and what other information is involved.</p>

        <h3>1. Your Files</h3>
        <p>When you choose a file, your browser opens it and compresses it on your own device. The file, its name and its contents are not sent to our servers or to anyone else.</p>

        <h3>2. Storage</h3>
        <p>We do not store your files, because we never receive them. The compressed result is kept in your browser until you download it, start again or close the tab. Very large results are written to your browser's private storage on your device; if you close the tab early, they are removed the next time you compress after 12 hours.</p>

        <h3>3. What We Count</h3>
        <p>After a successful compression, your browser tells our server how many files were compressed, so the counter on the home page stays up to date. Only that number is sent. It contains no file names, types, sizes or contents.</p>

        <h3>4. Technical Data</h3>
        <p>As with any website, our server receives your IP address and basic browser information when it delivers our pages and the compression tools to you.</p>

        <h3>5. Cookies and Analytics</h3>
        <p>We use Google Analytics and Microsoft Clarity to see how the website is used. Clarity records clicks, scrolling and page layout; the area that shows your files is hidden from it. Both may set cookies. You can block or delete cookies in your browser settings, and the compressor will still work.</p>

        <h3>6. Advertising</h3>
        <p>Ads keep the service free. Ad partners may use cookies and receive technical data such as your IP address. They are not given your files.</p>

        <h3>7. Messages</h3>
        <p>Messages are sent through the <a href="https://vitenest.com/contact" target="_blank" rel="noopener noreferrer">ViteNest contact page</a>, which receives them so that we can answer you. This website stores no messages and has no accounts.</p>

        <h3>8. Security</h3>
        <p>Our website is delivered over an encrypted connection (HTTPS). Because your files stay on your device, their safety also depends on keeping your device and browser up to date.</p>

        <h3>9. Your Rights</h3>
        <p>There are no accounts, and we hold no files of yours. If you sent us a message and want it removed, please ask us through the <a href="https://vitenest.com/contact" target="_blank" rel="noopener noreferrer">contact page</a>.</p>

        <h3>10. Contact</h3>
        <p>If you have any questions about this privacy policy, please write to us through the <a href="https://vitenest.com/contact" target="_blank" rel="noopener noreferrer">contact page</a>.</p>
      </div>
    </div>
  );
}
