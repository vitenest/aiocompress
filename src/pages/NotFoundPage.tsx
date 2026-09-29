import { Link } from 'react-router-dom';
import { SEO } from '../components/SEO';
import { Button } from '../components/ui';

export default function NotFoundPage() {
  return (
    <div className="container" style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <SEO title="404: Page Not Found | AIOCompress" noIndex={true} />
      
      <div style={{ textAlign: 'center', maxWidth: '500px' }}>
        <h1 className="h1" style={{ fontSize: '6rem', color: 'var(--color-primary)', marginBottom: '1rem' }}>404</h1>
        <h2 className="h2" style={{ marginBottom: '1rem' }}>Page Not Found</h2>
        <p className="body-lg" style={{ marginBottom: '3rem', color: 'var(--color-text-light)' }}>
          The page you're looking for doesn't exist or may have moved.
        </p>
        
        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
          <Link to="/">
            <Button variant="primary" size="lg" pill>Back Home</Button>
          </Link>
          <Link to="/compression-guide">
            <Button variant="secondary" size="lg" pill>Browse Compression Tools</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
