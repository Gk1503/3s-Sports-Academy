import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2, Send } from 'lucide-react';
import { post } from '../../services/api';
import { Input, Textarea, Honeypot } from '../ui/Field';
import { Button } from '../ui/Button';
import { Alert } from '../ui/Feedback';
import { phoneRule, optionalEmail, requiredText, compact } from '../../utils/validation';

const schema = z.object({
  name: requiredText('Name', 2, 120),
  phone: phoneRule,
  email: optionalEmail,
  subject: requiredText('Subject', 2, 160),
  message: requiredText('Message', 10, 2000),
  website: z.string().optional(),
});

export function ContactForm() {
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async (values) => {
    setError('');
    try {
      await post('/enquiries', compact({ ...values, type: 'contact' }));
      setDone(true);
      reset();
    } catch (err) {
      setError(err.details?.[0]?.message || err.message);
    }
  };

  if (done) {
    return (
      <div className="success-panel" role="status">
        <div className="success-panel__icon"><CheckCircle2 size={32} /></div>
        <h3>Message sent</h3>
        <p className="muted">Thank you for reaching out. The academy team will get back to you soon.</p>
        <Button variant="outline" onClick={() => setDone(false)}>Send another message</Button>
      </div>
    );
  }
  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      {error && <div style={{ marginBottom: 16 }}><Alert tone="danger">{error}</Alert></div>}
      <div className="form-grid">
        <Input label="Your name" required autoComplete="name" error={errors.name?.message} {...register('name')} />
        <Input label="Phone" required type="tel" autoComplete="tel" error={errors.phone?.message} {...register('phone')} />
        <Input label="Email" type="email" autoComplete="email" hint="Optional" error={errors.email?.message} {...register('email')} />
        <Input label="Subject" required error={errors.subject?.message} {...register('subject')} />
        <Textarea className="span-2" label="Message" required rows={5} error={errors.message?.message} {...register('message')} />
      </div>
      <Honeypot {...register('website')} />
      <div className="form-actions" style={{ justifyContent: 'flex-start' }}>
        <Button type="submit" size="lg" icon={Send} loading={isSubmitting}>Send message</Button>
      </div>
    </form>
  );
}
