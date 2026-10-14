import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2 } from 'lucide-react';
import { post } from '../../services/api';
import { Input, Select, Textarea, Honeypot } from '../ui/Field';
import { Button } from '../ui/Button';
import { Alert } from '../ui/Feedback';
import { phoneRule, optionalEmail, requiredText, compact } from '../../utils/validation';

const schema = z.object({
  studentName: requiredText("Student's name", 2, 120),
  dateOfBirth: z
    .string()
    .min(1, 'Date of birth is required')
    .refine((d) => {
      const age = (Date.now() - Date.parse(d)) / (365.25 * 86400000);
      return age >= 3 && age <= 60;
    }, 'Please enter a valid date of birth'),
  guardianName: z.string().trim().max(120).optional(),
  phone: phoneRule,
  email: optionalEmail,
  program: z.string().optional(),
  preferredBatch: z.string().max(80).optional(),
  experience: z.string().max(500).optional(),
  message: z.string().max(2000).optional(),
  consent: z.literal(true, { message: 'Please confirm to continue' }),
  website: z.string().optional(),
});

export function RegistrationForm({ programs = [], levels = [], defaultProgram }) {
  const [done, setDone] = useState(null);
  const [error, setError] = useState('');
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { program: defaultProgram || '' },
  });

  const onSubmit = async ({ consent: _c, ...values }) => {
    setError('');
    try {
      const res = await post('/enquiries', compact({ ...values, type: 'registration' }));
      setDone(res);
      reset();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err.details?.map((d) => d.message).join(', ') || err.message);
    }
  };

  if (done) {
    return (
      <div className="success-panel" role="status">
        <div className="success-panel__icon"><CheckCircle2 size={32} /></div>
        <h2>Registration enquiry received</h2>
        <p className="muted" style={{ maxWidth: '48ch', marginInline: 'auto' }}>
          {done.duplicate
            ? 'We already have this enquiry — no need to submit it again. Our team will be in touch.'
            : 'Thank you! The academy team will contact you to discuss batches, timings and the next steps.'}
        </p>
        <Button variant="outline" onClick={() => setDone(null)}>Submit another enquiry</Button>
      </div>
    );
  }

  const today = new Date().toISOString().slice(0, 10);
  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      {error && <div style={{ marginBottom: 16 }}><Alert tone="danger">{error}</Alert></div>}
      <fieldset className="form-section">
        <legend>Player details</legend>
        <div className="form-grid">
          <Input label="Student's full name" required autoComplete="off" error={errors.studentName?.message} {...register('studentName')} />
          <Input label="Date of birth" required type="date" max={today} error={errors.dateOfBirth?.message} {...register('dateOfBirth')} />
          <Select label="Preferred coaching program" placeholder="Not sure yet" options={programs.map((p) => ({ value: p._id, label: p.title }))} {...register('program')} />
          <Select label="Preferred batch" placeholder="No preference" options={levels.map((l) => l.title)} {...register('preferredBatch')} />
          <Textarea className="span-2" label="Previous cricket experience" rows={3} hint="E.g. school team, club cricket, or new to the game" error={errors.experience?.message} {...register('experience')} />
        </div>
      </fieldset>
      <fieldset className="form-section">
        <legend>Parent / guardian contact</legend>
        <div className="form-grid">
          <Input label="Parent or guardian name" hint="Required for players under 18" autoComplete="name" error={errors.guardianName?.message} {...register('guardianName')} />
          <Input label="Contact phone" required type="tel" autoComplete="tel" error={errors.phone?.message} {...register('phone')} />
          <Input label="Email" type="email" autoComplete="email" hint="Optional" error={errors.email?.message} {...register('email')} />
          <Textarea className="span-2" label="Anything else we should know?" rows={3} error={errors.message?.message} {...register('message')} />
        </div>
      </fieldset>
      <label className="check">
        <input type="checkbox" {...register('consent')} />
        <span>I agree that 3S Sports Cricket Academy may contact me about this enquiry. See our <a href="/privacy" style={{ color: 'var(--orange-text)' }}>privacy policy</a>.</span>
      </label>
      {errors.consent && <p className="field__error">{errors.consent.message}</p>}
      <Honeypot {...register('website')} />
      <div className="form-actions" style={{ justifyContent: 'flex-start' }}>
        <Button type="submit" size="lg" loading={isSubmitting}>Submit registration enquiry</Button>
      </div>
    </form>
  );
}
