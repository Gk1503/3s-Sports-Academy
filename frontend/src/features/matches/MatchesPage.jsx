import { useState } from 'react';
import { Plus, Pencil, Trash2, Globe } from 'lucide-react';
import { useApiMutation, useApiQuery } from '../../hooks/useApi';
import { useListParams } from '../../hooks/useListParams';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useAuth, hasRole } from '../../context/AuthContext';
import { del } from '../../services/api';
import { PageHeader, SearchInput, Tabs, Toolbar } from '../../components/ui/misc';
import { DataTable } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { StatusBadge, Badge } from '../../components/ui/Feedback';
import { ContentManager } from '../../components/portal/ContentManager';
import { MatchFormModal } from './MatchFormModal';
import { MATCH_STATUSES } from '../../utils/constants';
import { date, dateTime, titleCase } from '../../utils/format';

function Matches({ canManage, isAdmin }) {
  const [params, set] = useListParams();
  const [editing, setEditing] = useState(null);
  const [removing, setRemoving] = useState(null);
  const tournaments = useApiQuery('/tournaments', { limit: 100 });
  const q = useApiQuery('/matches', params, { keepPrevious: true });
  const remove = useApiMutation((id) => del(`/matches/${id}`), { invalidate: ['/matches', '/public'], success: 'Match deleted', onSuccess: () => setRemoving(null) });
  return (
    <div className="card">
      <Toolbar>
        <SearchInput value={params.q} onChange={(q2) => set({ q: q2 })} placeholder="Search title, opponent, venue…" />
        <select className="select" aria-label="When" value={params.when || ''} onChange={(e) => set({ when: e.target.value })}><option value="">All dates</option><option value="upcoming">Upcoming</option><option value="past">Past</option></select>
        <select className="select" aria-label="Status" value={params.status || ''} onChange={(e) => set({ status: e.target.value })}><option value="">All statuses</option>{MATCH_STATUSES.map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}</select>
        <select className="select" aria-label="Tournament" value={params.tournament || ''} onChange={(e) => set({ tournament: e.target.value })}><option value="">All tournaments</option>{tournaments.data?.data?.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}</select>
        <div className="toolbar__grow" />
        {canManage && <Button icon={Plus} onClick={() => setEditing({})}>New match</Button>}
      </Toolbar>
      <DataTable
        query={q}
        rows={q.data?.data}
        meta={q.data?.meta}
        onPage={(page) => set({ page }, { resetPage: false })}
        empty={{ title: 'No matches found' }}
        columns={[
          { key: 'date', header: 'Date', render: (m) => dateTime(m.date) },
          { key: 'title', header: 'Match', render: (m) => <><div className="cell-title">{m.title}</div><div className="cell-sub">{m.teamName || '3S Sports'} vs {m.opponent || 'TBC'} · {titleCase(m.matchType)}{m.tournament ? ` · ${m.tournament.name}` : ''}</div></> },
          { key: 'venue', header: 'Venue', render: (m) => m.venue || '—' },
          { key: 'squad', header: 'Squad', align: 'right', render: (m) => m.squad?.length || 0 },
          { key: 'result', header: 'Result', render: (m) => (m.result?.outcome ? <><StatusBadge status={m.result.outcome} /><div className="cell-sub">{m.result.ourScore}{m.result.opponentScore ? ` vs ${m.result.opponentScore}` : ''}</div></> : <StatusBadge status={m.status} />) },
          { key: 'web', header: 'Website', render: (m) => (m.isPublished ? <Badge tone="success"><Globe size={12} /> {m.resultPublished ? 'With result' : 'Fixture'}</Badge> : <Badge>Private</Badge>) },
          ...(canManage ? [{ key: 'a', header: '', render: (m) => (
            <div className="inline-actions">
              <Button variant="ghost" size="sm" icon={Pencil} aria-label="Edit match" onClick={() => setEditing(m)} />
              {isAdmin && <Button variant="ghost" size="sm" icon={Trash2} aria-label="Delete match" onClick={() => setRemoving(m)} />}
            </div>
          ) }] : []),
        ]}
      />
      <MatchFormModal open={Boolean(editing)} match={editing?._id ? editing : null} onClose={() => setEditing(null)} />
      <ConfirmDialog open={Boolean(removing)} onClose={() => setRemoving(null)} onConfirm={() => remove.mutate(removing._id)} loading={remove.isPending} title="Delete match?" message={`"${removing?.title}" and its squad record will be deleted.`} confirmLabel="Delete" />
    </div>
  );
}

const TOURNAMENT_FIELDS = [
  { name: 'name', label: 'Name', required: true, span: 2 },
  { name: 'organizer', label: 'Organizer' },
  { name: 'venue', label: 'Venue' },
  { name: 'startDate', label: 'Start date', type: 'date', required: true },
  { name: 'endDate', label: 'End date', type: 'date', nullable: true },
  { name: 'status', label: 'Status', type: 'select', options: ['upcoming', 'ongoing', 'completed', 'cancelled'], default: 'upcoming' },
  { name: 'isPublished', label: 'Show on website', type: 'checkbox' },
  { name: 'description', label: 'Description', type: 'textarea' },
  { name: 'result', label: 'Result / achievement', hint: 'Only enter verified results', span: 2 },
];

export default function MatchesPage() {
  useDocumentTitle('Matches & Tournaments');
  const { user } = useAuth();
  const [tab, setTab] = useState('matches');
  const canManage = hasRole(user, 'admin', 'senior_coach');
  return (
    <>
      <PageHeader title="Matches & Tournaments" subtitle="Fixtures, squads, results and publishing to the website" breadcrumbs={[{ label: 'Portal', to: '/portal' }, { label: 'Matches' }]} />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'matches', label: 'Matches' }, { value: 'tournaments', label: 'Tournaments' }]} />
      {tab === 'matches' && <Matches canManage={canManage} isAdmin={user.role === 'admin'} />}
      {tab === 'tournaments' && (user.role === 'admin' ? (
        <ContentManager resource="/tournaments" title="Tournaments" singular="Tournament" defaultSort="-startDate" fields={TOURNAMENT_FIELDS}
          columns={[
            { key: 'name', header: 'Tournament', render: (t) => <><div className="cell-title">{t.name}</div><div className="cell-sub">{t.organizer}</div></> },
            { key: 'dates', header: 'Dates', render: (t) => `${date(t.startDate)}${t.endDate ? ` – ${date(t.endDate)}` : ''}` },
            { key: 'venue', header: 'Venue', render: (t) => t.venue || '—' },
            { key: 'status2', header: 'Stage', render: (t) => <StatusBadge status={t.status} /> },
          ]} />
      ) : <TournamentList />)}
    </>
  );
}

function TournamentList() {
  const q = useApiQuery('/tournaments', { limit: 50, sort: '-startDate' });
  return (
    <div className="card">
      <DataTable query={q} rows={q.data?.data} empty={{ title: 'No tournaments' }} columns={[
        { key: 'name', header: 'Tournament', render: (t) => <span className="cell-title">{t.name}</span> },
        { key: 'dates', header: 'Dates', render: (t) => `${date(t.startDate)}${t.endDate ? ` – ${date(t.endDate)}` : ''}` },
        { key: 'venue', header: 'Venue', render: (t) => t.venue || '—' },
        { key: 'status', header: 'Stage', render: (t) => <StatusBadge status={t.status} /> },
      ]} />
    </div>
  );
}
