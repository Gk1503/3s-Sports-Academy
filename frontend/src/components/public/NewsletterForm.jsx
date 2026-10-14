import { useState } from 'react';
import { toast } from 'sonner';
import { post } from '../../services/api';
import { Button } from '../ui/Button';

export function NewsletterForm() {
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [state, setState] = useState('idle');

  async function submit(e) {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return toast.error('Please enter a valid email address.');
    setState('loading');
    try {
      await post('/newsletter/subscribe', { email, website: website || undefined });
      setState('done');
      setEmail('');
      toast.success('Thanks! You are subscribed to academy updates.');
    } catch (err) {
      setState('idle');
      toast.error(err.message);
    }
  }

  if (state === 'done') return <p role="status" style={{ color: '#c3d1e2', margin: 0 }}>You're subscribed. We'll share academy news and updates.</p>;
  return (
    <form className="newsletter" onSubmit={submit} noValidate>
      <label htmlFor="newsletter-email" className="visually-hidden">Email address</label>
      <input id="newsletter-email" className="input" type="email" placeholder="Your email address" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
      <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" value={website} onChange={(e) => setWebsite(e.target.value)} style={{ position: 'absolute', left: -10000, width: 1, height: 1 }} />
      <Button type="submit" loading={state === 'loading'}>Subscribe</Button>
    </form>
  );
}
