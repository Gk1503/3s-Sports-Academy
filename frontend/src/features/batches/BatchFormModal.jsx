import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Modal } from '../../components/ui/Modal';
import { Input, Select, Textarea } from '../../components/ui/Field';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Feedback';
import { post, patch } from '../../services/api';
import { useApiMutation } from '../../hooks/useApi';
import { useAuth } from '../../context/AuthContext';
import { useCoachOptions, useProgramOptions, toOptions } from '../shared/options';
import { DAYS, BATCH_STATUSES } from '../../utils/constants';
import { titleCase, toInputDate } from '../../utils/format';

const defaults = (b) => ({
  name: b?.name || '', program: b?.program?._id || '', coach: b?.coach?._id || '', assistantCoaches: (b?.assistantCoaches || []).map((c) => c._id),
  days: b?.days || [], startTime: b?.startTime || '', endTime: b?.endTime || '', location: b?.location || '', capacity: b?.capacity ?? 25,
  status: b?.status || 'active', startDate: toInputDate(b?.startDate), endDate: toInputDate(b?.endDate), description: b?.description || '',
});

function BatchFormModalForm({ open, batch, onClose }) {
  const { user } = useAuth();
  const scheduleOnly = user.role === 'senior_coach'; // server enforces the same restriction
  const coaches = useCoachOptions();
  const programs = useProgramOptions(!scheduleOnly);
  const [error, setError] = useState('');
  const { register, handleSubmit, control, formState: { errors } } = useForm({ defaultValues: defaults(batch) });
  const save = useApiMutation((body) => (batch?._id ? patch(`/batches/${batch._id}`, body) : post('/batches', body)), {
    invalidate: ['/batches', '/students', '/reports'],
    success: batch?._id ? 'Batch updated' : 'Batch created',
    onSuccess: onClose,
    onError: (e) => setError(e.details?.map((d) => `${d.path}: ${d.message}`).join(' · ') || e.message),
  });
  const submit = (v) => {
    const schedule = { days: v.days, startTime: v.startTime || undefined, endTime: v.endTime || undefined, location: v.location };
    if (scheduleOnly) return save.mutate(schedule);
    save.mutate({
      ...schedule, name: v.name, program: v.program || null, coach: v.coach || null, assistantCoaches: v.assistantCoaches.filter((c) => c !== v.coach),
      capacity: Number(v.capacity), status: v.status, startDate: v.startDate || null, endDate: v.endDate || null, description: v.description,
    });
  };
  return (
    <Modal open={open} onClose={onClose} title={batch?._id ? `Edit ${batch.name}` : 'New batch'} size="lg">
      <form onSubmit={handleSubmit(submit)} noValidate>
        {error && <div style={{ marginBottom: 12 }}><Alert tone="danger">{error}</Alert></div>}
        {scheduleOnly && <div style={{ marginBottom: 12 }}><Alert>As a senior coach you can update the schedule and location of batches you oversee.</Alert></div>}
        <div className="form-grid">
          {!scheduleOnly && (
            <>
              <Input label="Batch name" required error={errors.name?.message} {...register('name', { required: 'Name is required' })} />
              <Select label="Program" placeholder="—" options={toOptions(programs.data, (p) => p.title)} {...register('program')} />
              <Select label="Lead coach" placeholder="Unassigned" options={toOptions(coaches.data)} {...register('coach')} />
              <Input label="Capacity" type="number" min="1" max="500" {...register('capacity')} />
            </>
          )}
          <div className="field span-2">
            <span className="field__label">Training days</span>
            <Controller control={control} name="days" render={({ field }) => (
              <div className="chip-group" role="group" aria-label="Training days">
                {DAYS.map((d) => {
                  const on = field.value.includes(d.value);
                  return <button key={d.value} type="button" className="chip" aria-pressed={on} onClick={() => field.onChange(on ? field.value.filter((x) => x !== d.value) : [...field.value, d.value])}>{d.label}</button>;
                })}
              </div>
            )} />
          </div>
          <Input label="Start time" type="time" {...register('startTime')} />
          <Input label="End time" type="time" {...register('endTime')} />
          <Input className="span-2" label="Location / ground" {...register('location')} />
          {!scheduleOnly && (
            <>
              <div className="field span-2">
                <span className="field__label">Assistant coaches</span>
                <Controller control={control} name="assistantCoaches" render={({ field }) => (
                  <div className="chip-group">
                    {(coaches.data || []).map((c) => {
                      const on = field.value.includes(c._id);
                      return <button key={c._id} type="button" className="chip" aria-pressed={on} onClick={() => field.onChange(on ? field.value.filter((x) => x !== c._id) : [...field.value, c._id])}>{c.name}</button>;
                    })}
                  </div>
                )} />
              </div>
              <Select label="Status" options={BATCH_STATUSES.map((s) => ({ value: s, label: titleCase(s) }))} {...register('status')} />
              <div />
              <Input label="Start date" type="date" {...register('startDate')} />
              <Input label="End date" type="date" {...register('endDate')} />
              <Textarea className="span-2" label="Description" rows={2} {...register('description')} />
            </>
          )}
        </div>
        <p className="field__hint" style={{ marginTop: 8 }}>The system prevents double-booking a coach on overlapping days and times.</p>
        <div className="form-actions">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={save.isPending}>Save batch</Button>
        </div>
      </form>
    </Modal>
  );
}

/** Mounted only while open so every opening starts from fresh form state. */
export function BatchFormModal(props) {
  return props.open ? <BatchFormModalForm {...props} /> : null;
}
