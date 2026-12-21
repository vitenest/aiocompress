import React, { useState } from 'react';
import { SEO } from '../components/SEO';
import { SectionHeader, Input, Button, Card } from '../components/ui';

export default function ContactPage() {
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success'>('idle');

  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const value = (id: string) => (document.getElementById(id) as HTMLInputElement | null)?.value ?? '';
    const body = Object.fromEntries(['name', 'email', 'subject', 'message', 'website'].map(id => [id, value(id)]));
    setStatus('submitting');
    setError('');
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      if (!res.ok) throw new Error();
      setStatus('success');
    } catch {
      setError('Your message could not be sent. Please try again.');
      setStatus('idle');
    }
  };

  return (
    <div className="container" style={{ padding: '3rem 1rem', maxWidth: '600px', margin: '0 auto', minHeight: '70vh' }}>
      <SEO path="/contact" />
      
      <SectionHeader 
        title="Contact AIOCompress" 
        description="Have a question, found a problem or need help with a compression workflow?"
        centered 
      />
      
      <Card style={{ marginTop: '2rem', padding: '2rem' }}>
        {status === 'success' ? (
          <div style={{ textAlign: 'center', padding: '2rem 0' }}>
            <h3 className="h3" style={{ color: 'var(--color-success)', marginBottom: '1rem' }}>Message Sent!</h3>
            <p className="body-lg">Thank you for reaching out. We will get back to you as soon as possible.</p>
            <Button variant="secondary" onClick={() => setStatus('idle')} style={{ marginTop: '2rem' }}>
              Send another message
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <Input id="name" label="Name" placeholder="Your name" required />
            <Input id="email" type="email" label="Email" placeholder="your.email@example.com" required />
            <Input id="subject" label="Subject" placeholder="What is this regarding?" required />
            
            <div className="field">
              <label htmlFor="message" className="field__label">Message</label>
              <textarea 
                id="message" 
                className="input" 
                rows={5} 
                placeholder="How can we help you?" 
                required 
                style={{ resize: 'vertical' }}
              />
            </div>

            {/* Anti-spam Honeypot */}
            <div style={{ display: 'none' }} aria-hidden="true">
              <label htmlFor="website">Website</label>
              <input type="text" id="website" name="website" tabIndex={-1} autoComplete="off" />
            </div>

            {error && <p role="alert" style={{ color: 'var(--color-error, #DC2626)' }}>{error}</p>}

            <Button type="submit" loading={status === 'submitting'} style={{ marginTop: '0.5rem' }}>
              Send Message
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}
