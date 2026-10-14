import { useEffect, useState } from 'react';
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import { Plus, X } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { Input, Select, Textarea } from '../../components/ui/Field';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Feedback';
import { post, patch } from '../../services/api';
import { useApiMutation } from '../../hooks/useApi';
import { useBatchOptions, useCoachOptions, toOptions } from '../shared/options';
import { SESSION_FOCUS } from '../../utils/constants';
import { isoDay, titleCase, toInputDate } from '../../utils/format';

const defaults = (s, batch) => ({
  batch: s?.batch?._id || batch || '', date: s ? toInputDate(s.date) : isoDay(), startTime: s?.startTime || '', endTime: s?.endTime || '', title: s?.title || '',
  focus: s?.focus || [], objectives: (s?.objectives || []).join('\n'), drills: s?.drills || [], coachNotes: s?.coachNotes || '', status: s?.status || 'scheduled', coach: s?.coach?._id || '',
});

function SessionFormModalForm({ open, session, onClose, defaultBatch }) {
  const batches = useBatchOptions();
  const coaches = useCoachOptions();
  const [error, setError] = useState('');
  const { register, control, handleSubmit, setValue, watch, formState: { errors } } = useForm({ defaultValues: defaults(session, defaultBatch) });
  const drills = useFieldArray({ control, name: 'drills' });
  const batchId = watch('batch');
  useEffect(() => {
    // Pre-fill times from the batch schedule for new sessions.
    if (session || !batchId) return;
    const b = batches.data?.find((x) => x._id === batchId);
    if (b?.startTime) { setValue('startTime', b.startTime); setValue('endTime', b.endTime); }
  }, [batchId, batches.data, session, setValue]);

  const save = useApiMutation((body) => (session ? patch(`/training/${session._id}`, body) : post('/training', body)), {
    invalidate: ['/training', '/reports'],
    success: session ? 'Session updated' : 'Session created — players have been notified',
    onSuccess: onClose,
    onError: (e) => setError(e.details?.map((d) => `${d.path}: ${d.message}`).join(' · ') || e.message),
  });
  const submit = (v) => save.mutate({
    batch: v.batch, date: v.date, startTime: v.startTime || undefined, endTime: v.endTime || undefined, title: v.title, focus: v.focus,
    objectives: v.objectives.split('\n').map((x) => x.trim()).filter(Boolean), coachNotes: v.coachNotes, status: v.status, coach: v.coach || undefined,
    drills: v.drills.filter((d) => d.name?.trim()).map((d) => ({ name: d.name.trim(), durationMin: d.durationMin === '' || d.durationMin === undefined ? undefined : Number(d.durationMin), notes: d.notes || undefined })),
  });
  return (
    <Modal open={open} onClose={onClose} title={session ? 'Edit training session' : 'New training session'} size="lg">
      <form onSubmit={handleSubmit(submit)} noValidate>
        {error && <div style={{ marginBottom: 12 }}><Alert tone="danger">{error}</Alert></div>}
        <div className="form-grid">
          <Select label="Batch" required placeholder="Choose a batch" options={toOptions(batches.data)} error={errors.batch?.message} {...register('batch', { required: 'Choose a batch' })} />
          <Input label="Title" required placeholder="e.g. Front-foot drives & catching" error={errors.title?.message} {...register('title', { required: 'Title is required' })} />
          <Input label="Date" type="date" required {...register('date', { required: true })} />
          <Select label="Status" options={['scheduled', 'completed', 'cancelled'].map((s) => ({ value: s, label: titleCase(s) }))} {...register('status')} />
          <Input label="Start time" type="time" {...register('startTime')} />
          <Input label="End time" type="time" {...register('endTime')} />
          <Select label="Coach" placeholder="Me" options={toOptions(coaches.data)} {...register('coach')} />
          <div />
          <div className="field span-2">
            <span className="field__label">Focus areas</span>
            <Controller control={control} name="focus" render={({ field }) => (
              <div className="chip-group">{SESSION_FOCUS.map((f) => { const on = field.value.includes(f); return <button key={f} type="button" className="chip" aria-pressed={on} onClick={() => field.onChange(on ? field.value.filter((x) => x !== f) : [...field.value, f])}>{titleCase(f)}</button>; })}</div>
            )} />
          </div>
          <Textarea className="span-2" label="Training objectives" hint="One per line" rows={3} {...register('objectives')} />
        </div>
        <p className="detail-label" style={{ marginTop: 16 }}>Drills & exercises</p>
        {drills.fields.map((f, i) => (
          <div key={f.id} className="row" style={{ marginBottom: 8, flexWrap: 'nowrap', alignItems: 'flex-start' }}>
            <input className="input" placeholder="Drill name" aria-label="Drill name" {...register(`drills.${i}.name`)} />
            <input className="input" type="number" min="0" placeholder="Min" aria-label="Duration in minutes" style={{ maxWidth: 90 }} {...register(`drills.${i}.durationMin`)} />
            <input className="input" placeholder="Notes" aria-label="Drill notes" {...register(`drills.${i}.notes`)} />
            <Button variant="ghost" size="sm" icon={X} aria-label="Remove drill" onClick={() => drills.remove(i)} />
          </div>
        ))}
        <Button variant="outline" size="sm" icon={Plus} onClick={() => drills.append({ name: '', durationMin: '', notes: '' })}>Add drill</Button>
        <Textarea label="Coach notes" hint="Private to staff — not shown to athletes" rows={3} {...register('coachNotes')} style={{ marginTop: 16 }} />
        <div className="form-actions">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={save.isPending}>Save session</Button>
        </div>
      </form>
    </Modal>
  );
}

/** Mounted only while open so every opening starts from fresh form state. */
export function SessionFormModal(props) {
  return props.open ? <SessionFormModalForm {...props} /> : null;
}
