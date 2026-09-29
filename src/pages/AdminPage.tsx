import React, { useState, useEffect } from 'react';
import { SEO } from '../components/SEO';
import { Button, Card, SectionHeader, Input } from '../components/ui';

export default function AdminPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  
  const [settings, setSettings] = useState({
    gtmId: '',
    ads: { topBanner: '', bottomBanner: '', leftRail: '', rightRail: '' },
    seo: {
      home: { title: '', description: '' },
      image: { title: '', description: '' },
      video: { title: '', description: '' }
    }
  });

  useEffect(() => {
    // Check if already logged in
    fetch('/api/admin/me')
      .then(res => {
        if (res.ok) {
          setIsAuthenticated(true);
          fetchSettings();
        } else {
          setLoading(false);
        }
      })
      .catch(() => setLoading(false));
  }, []);

  const fetchSettings = () => {
    fetch('/api/admin/settings')
      .then(res => res.json())
      .then(data => {
        setSettings({
          gtmId: data.gtmId || '',
          ads: {
            topBanner: data.ads?.topBanner || '',
            bottomBanner: data.ads?.bottomBanner || '',
            leftRail: data.ads?.leftRail || '',
            rightRail: data.ads?.rightRail || ''
          },
          seo: {
            home: { title: data.seo?.home?.title || '', description: data.seo?.home?.description || '' },
            image: { title: data.seo?.image?.title || '', description: data.seo?.image?.description || '' },
            video: { title: data.seo?.video?.title || '', description: data.seo?.video?.description || '' }
          }
        });
        setLoading(false);
      });
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(loginForm)
    });
    if (res.ok) {
      setIsAuthenticated(true);
      fetchSettings();
    } else {
      alert('Invalid credentials');
    }
  };

  const handleSave = async () => {
    const res = await fetch('/api/admin/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings)
    });
    if (res.ok) {
      alert('Settings saved successfully!');
    } else {
      alert('Failed to save settings');
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' });
    setIsAuthenticated(false);
  };

  if (loading) return <div style={{ padding: '4rem', textAlign: 'center' }}>Loading...</div>;

  if (!isAuthenticated) {
    return (
      <div className="container" style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <SEO title="Admin Login" noIndex={true} />
        <Card style={{ padding: '2.5rem', width: '100%', maxWidth: '420px', borderRadius: '16px' }}>
          <SectionHeader title="Admin Login" description="Secure access for site configuration" />
          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', marginTop: '1.5rem' }}>
            <div>
              <Input
                id="admin-username"
                type="text"
                label="Username"
                value={loginForm.username}
                onChange={e => setLoginForm({...loginForm, username: e.target.value})}
                required
              />
            </div>
            <div>
              <Input
                id="admin-password"
                type="password"
                label="Password"
                value={loginForm.password}
                onChange={e => setLoginForm({...loginForm, password: e.target.value})}
                required
              />
            </div>
            <Button type="submit" style={{ width: '100%', marginTop: '0.5rem', padding: '0.875rem' }}>Login to Admin</Button>
          </form>
        </Card>
      </div>
    );
  }

  return (
    <div className="container" style={{ padding: '3rem 1rem', maxWidth: '800px' }}>
      <SEO title="Admin Dashboard | AIOCompress" noIndex={true} />
      
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem' }}>
        <SectionHeader title="Configuration" description="Manage SEO, Tracking, and Ads" />
        <Button variant="secondary" onClick={handleLogout}>Logout</Button>
      </div>

      <Card style={{ padding: '2rem', marginBottom: '2rem' }}>
        <h2 className="h3" style={{ marginBottom: '1.5rem' }}>Tracking & Scripts</h2>
        <Input
          id="gtm-id"
          label="Google Tag Manager ID (GTM-XXXXX)"
          type="text"
          value={settings.gtmId}
          onChange={e => setSettings({...settings, gtmId: e.target.value})}
          placeholder="e.g. GTM-XXXXXXX"
        />
        <p style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)', marginTop: '0.5rem' }}>
          This will automatically inject the GTM script into the `&lt;head&gt;` of all pages for accurate tracking.
        </p>
      </Card>

      <Card style={{ padding: '2rem', marginBottom: '2rem' }}>
        <h2 className="h3" style={{ marginBottom: '1.5rem' }}>Advertisement Codes</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {Object.entries(settings.ads).map(([key, value]) => (
            <div key={key}>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500, fontSize: '0.875rem', textTransform: 'capitalize' }}>
                {key.replace(/([A-Z])/g, ' $1').trim()} Ad Slot (HTML/JS)
              </label>
              <textarea 
                className="input" 
                value={value}
                onChange={e => setSettings({...settings, ads: {...settings.ads, [key]: e.target.value}})}
                style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', minHeight: '120px', fontFamily: 'monospace', fontSize: '0.875rem', backgroundColor: '#f8fafc' }}
                placeholder={`<!-- Paste ${key} Ad Code Here -->`}
              />
            </div>
          ))}
        </div>
      </Card>

      <Card style={{ padding: '2rem', marginBottom: '3rem' }}>
        <h2 className="h3" style={{ marginBottom: '1.5rem' }}>SEO Meta Tags</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {Object.entries(settings.seo).map(([page, meta]) => (
            <div key={page} style={{ padding: '1.5rem', background: '#f8fafc', borderRadius: '12px', border: '1px solid var(--color-border)' }}>
              <h3 style={{ textTransform: 'capitalize', fontWeight: 600, marginBottom: '1rem', color: 'var(--color-text-main)' }}>{page} Page</h3>
              <div style={{ marginBottom: '1rem' }}>
                <Input
                  id={`seo-${page}-title`}
                  label="Meta Title"
                  type="text"
                  value={meta.title}
                  onChange={e => setSettings({...settings, seo: {...settings.seo, [page]: {...meta, title: e.target.value}}})}
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 500 }}>Meta Description</label>
                <textarea 
                  className="input" 
                  value={meta.description}
                  onChange={e => setSettings({...settings, seo: {...settings.seo, [page]: {...meta, description: e.target.value}}})}
                  style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', minHeight: '80px' }}
                />
              </div>
            </div>
          ))}
        </div>
      </Card>

      <div style={{ position: 'sticky', bottom: '2rem', display: 'flex', justifyContent: 'flex-end', background: 'rgba(255,255,255,0.8)', backdropFilter: 'blur(12px)', padding: '1rem 1.5rem', borderRadius: '16px', boxShadow: '0 10px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)', border: '1px solid rgba(255,255,255,0.5)' }}>
        <Button onClick={handleSave} style={{ padding: '0.875rem 2.5rem', fontSize: '1rem' }}>
          Save Configuration
        </Button>
      </div>
    </div>
  );
}
