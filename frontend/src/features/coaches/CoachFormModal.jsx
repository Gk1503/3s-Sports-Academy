import { useState } from 'react';
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import { Plus, X } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { Input, Select, Textarea, Checkbox } from '../../components/ui/Field';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Feedback';
import { post, patch } from '../../services/api';
import { useApiMutation, useApiQuery } from '../../hooks/useApi';
import { useCoachOptions } from '../shared/options';
import { DAYS, SPECIALIZATIONS } from '../../utils/constants';
import { titleCase, toInputDate } from '../../utils/format';
import { compact } from '../../utils/validation';

const defaults = (c) => ({
  name: c?.name || '', email: c?.email || '', username: c?.username || '', role: c?.role || 'coach', phone: c?.profile?.phone || '',
  specializations: c?.profile?.specializations || [], supervisor: c?.profile?.supervisor?._id || '', availability: c?.profile?.availability || [],
  joinedOn: toInputDate(c?.profile?.joinedOn), employmentType: c?.profile?.employmentType || 'full_time', notes: c?.profile?.notes || '',
  publicProfile: c?.profile?.publicProfile?._id || c?.profile?.publicProfile || '', isActive: c?.isActive ?? true,
});

function CoachFormModalForm({ open, coach, onClose, onCreated }) {
  const isEdit = Boolean(coach?._id);
  const coaches = useCoachOptions();
  const publicProfiles = useApiQuery('/coach-profiles', { limit: 100 });
  const [error, setError] = useState('');
  const { register, control, handleSubmit, formState: { errors } } = useForm({ defaultValues: defaults(coach) });
  const avail = useFieldArray({ control, name: 'availability' });
  const save = useApiMutation((body) => (isEdit ? patch(`/coaches/${coach._id}`, body) : post('/coaches', body)), {
    invalidate: ['/coaches', '/batches', '/reports'],
    success: isEdit ? 'Coach updated' : 'Coach account created',
    onSuccess: (r) => { onClose(); if (!isEdit) onCreated?.(r); },
    onError: (e) => setError(e.details?.map((d) => `${d.path}: ${d.message}`).join(' · ') || e.message),
  });
  const submit = (v) => {
    const body = compact({
      name: v.name, email: v.email, phone: v.phone, specializations: v.specializations, availability: v.availability.filter((a) => a.start && a.end),
      supervisor: v.supervisor || (isEdit ? null : undefined), joinedOn: v.joinedOn, employmentType: v.employmentType, notes: v.notes,
      publicProfile: v.publicProfile || (isEdit ? null : undefined),
    });
    if (isEdit) body.isActive = v.isActive;
    else Object.assign(body, { username: v.username.trim().toLowerCase(), role: v.role });
    save.mutate(body);
  };
  return (
    <Modal open={open} onClose={onClose} title={isEdit ? `Edit ${coach.name}` : 'Add coach'} size="lg">
      <form onSubmit={handleSubmit(submit)} noValidate>
        {error && <div style={{ marginBottom: 12 }}><Alert tone="danger">{error}</Alert></div>}
        <fieldset className="form-section"><legend>Account</legend>
          <div className="form-grid">
            <Input label="Full name" required error={errors.name?.message} {...register('name', { required: 'Name is required' })} />
            <Input label="Email" type="email" {...register('email')} />
            {!isEdit && <Input label="Username" required hint="Used to sign in" error={errors.username?.message} {...register('username', { required: 'Username is required', pattern: { value: /^[a-z0-9._-]{3,40}$/i, message: '3–40 letters, numbers, dot, dash or underscore' } })} />}
            {!isEdit && <Select label="Role" options={[{ value: 'coach', label: 'Coach' }, { value: 'senior_coach', label: 'Senior Coach' }]} {...register('role')} />}
            <Input label="Phone" type="tel" {...register('phone')} />
            {isEdit && <div style={{ alignSelf: 'end' }}><Checkbox label="Account active" {...register('isActive')} /></div>}
          </div>
        </fieldset>
        <fieldset className="form-section"><legend>Coaching</legend>
          <div className="form-grid">
            <div className="field span-2">
              <span className="field__label">Specializations</span>
              <Controller control={control} name="specializations" render={({ field }) => (
                <div className="chip-group">{SPECIALIZATIONS.map((s) => { const on = field.value.includes(s); return <button key={s} type="button" className="chip" aria-pressed={on} onClick={() => field.onChange(on ? field.value.filter((x) => x !== s) : [...field.value, s])}>{titleCase(s)}</button>; })}</div>
              )} />
            </div>
            <Select label="Supervising senior coach" placeholder="None" options={(coaches.data || []).filter((c) => c.role === 'senior_coach' && c._id !== coach?._id).map((c) => ({ value: c._id, label: c.name }))} {...register('supervisor')} />
            <Select label="Public website profile" placeholder="Not linked" hint="Links to a profile on the Coaches page" options={(publicProfiles.data?.data || []).map((p) => ({ value: p._id, label: p.name }))} {...register('publicProfile')} />
            <Input label="Joined on" type="date" {...register('joinedOn')} />
            <Select label="Employment type" options={['full_time', 'part_time', 'contract', 'volunteer'].map((v) => ({ value: v, label: titleCase(v) }))} {...register('employmentType')} />
          </div>
        </fieldset>
        <fieldset className="form-section"><legend>Availability</legend>
          {avail.fields.map((f, i) => (
            <div key={f.id} className="row" style={{ marginBottom: 8, flexWrap: 'nowrap' }}>
              <select className="select" style={{ maxWidth: 120 }} aria-label="Day" {...register(`availability.${i}.day`)}>{DAYS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}</select>
              <input className="input" type="time" aria-label="From" {...register(`availability.${i}.start`)} />
              <input className="input" type="time" aria-label="To" {...register(`availability.${i}.end`)} />
              <Button variant="ghost" size="sm" icon={X} aria-label="Remove slot" onClick={() => avail.remove(i)} />
            </div>
          ))}
          <Button variant="outline" size="sm" icon={Plus} onClick={() => avail.append({ day: 'mon', start: '07:00', end: '09:00' })}>Add time slot</Button>
        </fieldset>
        <Textarea label="Private notes" rows={2} hint="Visible to administrators only" {...register('notes')} />
        <div className="form-actions">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={save.isPending}>{isEdit ? 'Save changes' : 'Create coach'}</Button>
        </div>
      </form>
    </Modal>
  );
}

/** Mounted only while open so every opening starts from fresh form state. */
export function CoachFormModal(props) {
  return props.open ? <CoachFormModalForm {...props} /> : null;
}
