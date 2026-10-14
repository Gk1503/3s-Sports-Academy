import { useState } from 'react';
import { Modal } from '../../components/ui/Modal';
import { Input, Select, Textarea, Checkbox } from '../../components/ui/Field';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Feedback';
import { post, patch } from '../../services/api';
import { useApiMutation, useApiQuery } from '../../hooks/useApi';
import { useStudentOptions } from '../shared/options';
import { StudentPicker } from '../shared/StudentPicker';
import { MATCH_STATUSES, MATCH_TYPES, OUTCOMES } from '../../utils/constants';
import { titleCase } from '../../utils/format';

const localDT = (v) => (v ? new Date(new Date(v).getTime() - new Date(v).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '');

function MatchFormModalForm({ open, match, onClose }) {
  const tournaments = useApiQuery('/tournaments', { limit: 100 });
  const students = useStudentOptions();
  const [f, setF] = useState(() => ({
      title: match?.title || '', matchType: match?.matchType || 'practice', tournament: match?.tournament?._id || '', format: match?.format || '', date: localDT(match?.date),
      venue: match?.venue || '', teamName: match?.teamName || '3S Sports', opponent: match?.opponent || '', status: match?.status || 'scheduled',
      outcome: match?.result?.outcome || '', ourScore: match?.result?.ourScore || '', opponentScore: match?.result?.opponentScore || '', summary: match?.result?.summary || '',
      internalNotes: match?.internalNotes || '', isPublished: match?.isPublished ?? false, resultPublished: match?.resultPublished ?? false,
  }));
  const [squad, setSquad] = useState(() => (match?.squad || []).map((s) => s.student?._id || s.student));
  const [captain, setCaptain] = useState(() => (match?.squad || []).find((s) => s.isCaptain)?.student?._id || '');
  const [error, setError] = useState('');
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const save = useApiMutation((body) => (match?._id ? patch(`/matches/${match._id}`, body) : post('/matches', body)), {
    invalidate: ['/matches', '/public', '/reports'],
    success: match?._id ? 'Match updated' : 'Match created',
    onSuccess: onClose,
    onError: (e) => setError(e.details?.map((d) => `${d.path}: ${d.message}`).join(' · ') || e.message),
  });
  const submit = (e) => {
    e.preventDefault();
    if (!f.title.trim() || !f.date) return setError('Title and date are required');
    save.mutate({
      title: f.title, matchType: f.matchType, tournament: f.tournament || null, format: f.format, date: new Date(f.date).toISOString(), venue: f.venue, teamName: f.teamName, opponent: f.opponent, status: f.status,
      result: { outcome: f.outcome || null, ourScore: f.ourScore, opponentScore: f.opponentScore, summary: f.summary },
      squad: squad.map((s) => ({ student: s, isCaptain: s === captain })), internalNotes: f.internalNotes, isPublished: f.isPublished, resultPublished: f.status === 'completed' && f.resultPublished,
    });
  };
  const nameOf = (id) => students.data?.find((s) => s.value === id)?.label || id;
  return (
    <Modal open={open} onClose={onClose} title={match?._id ? 'Edit match' : 'New match'} size="xl">
      <form onSubmit={submit} noValidate>
        {error && <div style={{ marginBottom: 12 }}><Alert tone="danger">{error}</Alert></div>}
        <fieldset className="form-section"><legend>Fixture</legend>
          <div className="form-grid">
            <Input className="span-2" label="Title" required value={f.title || ''} onChange={set('title')} placeholder="e.g. 3S Sports U-14 vs City Club" />
            <Select label="Type" value={f.matchType} onChange={set('matchType')} options={MATCH_TYPES.map((v) => ({ value: v, label: titleCase(v) }))} />
            <Select label="Tournament" placeholder="None" value={f.tournament} onChange={set('tournament')} options={(tournaments.data?.data || []).map((t) => ({ value: t._id, label: t.name }))} />
            <Input label="Date & time" type="datetime-local" required value={f.date || ''} onChange={set('date')} />
            <Input label="Format" placeholder="e.g. T20, 30 overs" value={f.format || ''} onChange={set('format')} />
            <Input label="Our team" value={f.teamName || ''} onChange={set('teamName')} />
            <Input label="Opponent" value={f.opponent || ''} onChange={set('opponent')} />
            <Input className="span-2" label="Venue" value={f.venue || ''} onChange={set('venue')} />
          </div>
        </fieldset>
        <fieldset className="form-section"><legend>Squad ({squad.length})</legend>
          <StudentPicker options={students.data} value={squad} onChange={(v) => { setSquad(v); if (!v.includes(captain)) setCaptain(''); }} height={200} />
          {squad.length > 0 && <Select label="Captain" placeholder="Not set" value={captain} onChange={(e) => setCaptain(e.target.value)} options={squad.map((s) => ({ value: s, label: nameOf(s) }))} className="mt" />}
        </fieldset>
        <fieldset className="form-section"><legend>Result</legend>
          <div className="form-grid">
            <Select label="Status" value={f.status} onChange={set('status')} options={MATCH_STATUSES.map((v) => ({ value: v, label: titleCase(v) }))} />
            <Select label="Outcome" placeholder="—" value={f.outcome} onChange={set('outcome')} options={OUTCOMES.map((v) => ({ value: v, label: titleCase(v) }))} />
            <Input label="Our score" placeholder="e.g. 142/6 (20)" value={f.ourScore || ''} onChange={set('ourScore')} />
            <Input label="Opponent score" value={f.opponentScore || ''} onChange={set('opponentScore')} />
            <Textarea className="span-2" label="Score summary" rows={2} value={f.summary || ''} onChange={set('summary')} />
            <Textarea className="span-2" label="Internal notes" hint="Private to staff — never shown on the website" rows={2} value={f.internalNotes || ''} onChange={set('internalNotes')} />
          </div>
        </fieldset>
        <fieldset className="form-section"><legend>Website</legend>
          <div className="row">
            <Checkbox label="Show this fixture on the public website" checked={Boolean(f.isPublished)} onChange={set('isPublished')} />
            <Checkbox label="Publish the result" checked={Boolean(f.resultPublished)} disabled={f.status !== 'completed'} onChange={set('resultPublished')} />
          </div>
          <p className="field__hint">Squad and internal notes are never published. Results can be published only for completed matches.</p>
        </fieldset>
        <div className="form-actions">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={save.isPending}>Save match</Button>
        </div>
      </form>
    </Modal>
  );
}

/** Mounted only while open so every opening starts from fresh form state. */
export function MatchFormModal(props) {
  return props.open ? <MatchFormModalForm {...props} /> : null;
}
