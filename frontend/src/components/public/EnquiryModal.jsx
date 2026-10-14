import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { post } from '../../services/api';
import { Modal } from '../ui/Modal';
import { Input, Textarea, Honeypot } from '../ui/Field';
import { Button } from '../ui/Button';
import { phoneRule, optionalEmail, requiredText, compact } from '../../utils/validation';

const schema = z.object({ name: requiredText('Name', 2, 120), phone: phoneRule, email: optionalEmail, message: z.string().max(2000).optional(), website: z.string().optional() });

/** Quick enquiry about a specific program or event. target: { type: 'program'|'event', id, title } */
export function EnquiryModal({ target, onClose }) {
  const [sent, setSent] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema) });
  const onSubmit = async (v) => {
    try {
      await post('/enquiries', compact({ ...v, type: target.type, [target.type]: target.id }));
      setSent(true);
    } catch (err) {
      toast.error(err.message);
    }
  };
  return (
    <Modal open={Boolean(target)} onClose={onClose} title={sent ? 'Enquiry sent' : `Enquire: ${target?.title ?? ''}`}>
      {sent ? (
        <>
          <p>Thank you! The academy team will contact you about <strong>{target?.title}</strong>.</p>
          <Button onClick={onClose}>Close</Button>
        </>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="stack">
          <Input label="Your name" required autoComplete="name" error={errors.name?.message} {...register('name')} />
          <Input label="Phone" required type="tel" autoComplete="tel" error={errors.phone?.message} {...register('phone')} />
          <Input label="Email" type="email" hint="Optional" error={errors.email?.message} {...register('email')} />
          <Textarea label="Message" rows={3} hint="Optional — e.g. player's age and experience" {...register('message')} />
          <Honeypot {...register('website')} />
          <Button type="submit" block loading={isSubmitting}>Send enquiry</Button>
        </form>
      )}
    </Modal>
  );
}
