import { useState } from 'react';
import { CheckCircle2, Send } from 'lucide-react';
import { Input, Textarea } from '../ui/Field';
import { Button } from '../ui/Button';

const EMPTY = { name: '', phone: '', email: '', subject: '', message: '' };

function validate(v) {
  const e = {};
  if (v.name.trim().length < 2) e.name = 'Please enter your name.';
  const digits = v.phone.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) e.phone = 'Please enter a valid phone number.';
  if (v.email.trim() && !/^\S+@\S+\.\S+$/.test(v.email.trim())) e.email = 'Please enter a valid email address.';
  if (v.subject.trim().length < 2) e.subject = 'Please add a subject.';
  if (v.message.trim().length < 10) e.message = 'Please write a message of at least 10 characters.';
  return e;
}

/**
 * Contact form with no backend: on submit it opens the visitor's email app with the message
 * pre-filled and addressed to the academy, so nothing is lost or silently dropped.
 */
export function ContactForm({ to }) {
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [done, setDone] = useState(false);

  const field = (name) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (ev) => {
      setValues((v) => ({ ...v, [name]: ev.target.value }));
      if (errors[name]) setErrors(({ [name]: _cleared, ...rest }) => rest);
    },
  });

  const onSubmit = (ev) => {
    ev.preventDefault();
    const found = validate(values);
    setErrors(found);
    const firstInvalid = Object.keys(EMPTY).find((k) => found[k]);
    if (firstInvalid) {
      ev.currentTarget.elements[firstInvalid]?.focus();
      return;
    }
    const body = [
      values.message.trim(),
      '',
      '—',
      `Name: ${values.name.trim()}`,
      `Phone: ${values.phone.trim()}`,
      ...(values.email.trim() ? [`Email: ${values.email.trim()}`] : []),
    ].join('\n');
    window.location.href = `mailto:${to}?subject=${encodeURIComponent(values.subject.trim())}&body=${encodeURIComponent(body)}`;
    setDone(true);
    setValues(EMPTY);
  };

  if (done) {
    return (
      <div className="success-panel" role="status">
        <div className="success-panel__icon"><CheckCircle2 size={32} /></div>
        <h3>Almost there</h3>
        <p className="muted">Your email app should now be open with your message ready. Press send there to reach the academy.</p>
        <p className="muted">Nothing opened? Email us directly at <a href={`mailto:${to}`} style={{ color: 'var(--lime-text)' }}>{to}</a>.</p>
        <Button variant="outline" onClick={() => setDone(false)}>Write another message</Button>
      </div>
    );
  }
  return (
    <form onSubmit={onSubmit} noValidate>
      <div className="form-grid">
        <Input label="Your name" required autoComplete="name" {...field('name')} />
        <Input label="Phone" required type="tel" autoComplete="tel" {...field('phone')} />
        <Input label="Email" type="email" autoComplete="email" hint="Optional" {...field('email')} />
        <Input label="Subject" required {...field('subject')} />
        <Textarea className="span-2" label="Message" required rows={5} {...field('message')} />
      </div>
      <div className="form-actions">
        <Button type="submit" size="lg" icon={Send}>Send message</Button>
      </div>
      <p className="field__hint" style={{ marginTop: 'var(--space-3)' }}>Sending opens your email app with this message addressed to the academy.</p>
    </form>
  );
}
