import { useMemo, useState } from 'react';
import { Modal } from '../../components/ui/Modal';
import { Input, Select, Textarea } from '../../components/ui/Field';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Feedback';
import { post, patch } from '../../services/api';
import { useApiMutation } from '../../hooks/useApi';
import { useMetrics, useStudentOptions } from '../shared/options';
import { PERF_CATEGORIES } from '../../utils/constants';
import { isoDay, titleCase, toInputDate } from '../../utils/format';

/** Record (or edit) a performance entry. Only the metrics that are filled in are saved. */
function PerformanceRecordModalForm({ open, onClose, studentId, record }) {
  const metrics = useMetrics();
  const students = useStudentOptions(!studentId && !record);
  const [form, setForm] = useState(() => ({
      student: record?.student?._id || studentId || '',
      category: record?.category || 'batting',
      date: record ? toInputDate(record.date) : isoDay(),
      observations: record?.observations || '',
  }));
  const [values, setValues] = useState(() => Object.fromEntries((record?.metrics || []).map((m) => [m.key, String(m.value)])));
  const [error, setError] = useState('');

  const defs = useMemo(() => (metrics.data || []).filter((m) => m.isActive && m.category === form.category), [metrics.data, form.category]);
  const save = useApiMutation((body) => (record ? patch(`/performance/${record._id}`, body) : post('/performance', body)), {
    invalidate: ['/performance', '/reports'],
    success: record ? 'Record updated' : 'Performance recorded',
    onSuccess: onClose,
    onError: (e) => setError(e.message),
  });

  const submit = (e) => {
    e.preventDefault();
    if (!form.student) return setError('Choose a student');
    const list = defs.filter((d) => values[d.key] !== undefined && values[d.key] !== '').map((d) => ({ key: d.key, value: Number(values[d.key]) }));
    if (list.some((m) => Number.isNaN(m.value))) return setError('Metric values must be numbers');
    if (!list.length && !form.observations.trim()) return setError('Enter at least one metric or an observation');
    save.mutate({ student: form.student, category: form.category, date: form.date, metrics: list, observations: form.observations.trim() || undefined });
  };

  return (
    <Modal open={open} onClose={onClose} title={record ? 'Edit performance record' : 'Record performance'} size="lg">
      <form onSubmit={submit} noValidate>
        {error && <div style={{ marginBottom: 12 }}><Alert tone="danger">{error}</Alert></div>}
        <div className="form-grid">
          {!studentId && !record && (
            <Select className="span-2" label="Student" required placeholder="Choose a student" options={students.data || []} value={form.student} onChange={(e) => setForm((f) => ({ ...f, student: e.target.value }))} />
          )}
          <Select label="Category" options={PERF_CATEGORIES.map((c) => ({ value: c, label: titleCase(c) }))} value={form.category} disabled={Boolean(record)} onChange={(e) => { setForm((f) => ({ ...f, category: e.target.value })); setValues({}); }} />
          <Input label="Date" type="date" max={isoDay()} value={form.date || ''} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} />
        </div>
        <p className="detail-label" style={{ marginTop: 16 }}>Metrics <span className="muted" style={{ fontWeight: 400 }}>— fill in only what you measured</span></p>
        <div className="metric-grid">
          {defs.map((d) => (
            <Input
              key={d.key}
              type="number"
              step="any"
              label={`${d.label}${d.unit ? ` (${d.unit})` : ''}`}
              hint={d.type === 'rating' ? `Rating ${d.min ?? 1}–${d.max ?? 10}` : d.higherIsBetter === false ? 'Lower is better' : undefined}
              min={d.min}
              max={d.max}
              value={values[d.key] ?? ''}
              onChange={(e) => setValues((v) => ({ ...v, [d.key]: e.target.value }))}
            />
          ))}
          {defs.length === 0 && <p className="muted">No active metrics for this category. Administrators can add metrics in Settings.</p>}
        </div>
        <Textarea label="Observations & technique notes" rows={3} value={form.observations || ''} onChange={(e) => setForm((f) => ({ ...f, observations: e.target.value }))} style={{ marginTop: 16 }} />
        <div className="form-actions">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={save.isPending}>Save</Button>
        </div>
      </form>
    </Modal>
  );
}

/** Mounted only while open so every opening starts from fresh form state. */
export function PerformanceRecordModal(props) {
  return props.open ? <PerformanceRecordModalForm {...props} /> : null;
}
