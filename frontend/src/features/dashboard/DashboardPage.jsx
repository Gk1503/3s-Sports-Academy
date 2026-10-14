import { Link } from 'react-router-dom';
import { CalendarDays, ClipboardCheck, GraduationCap, Inbox, Layers, Trophy, UserCog, Wallet, Activity, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useApiQuery } from '../../hooks/useApi';
import { useAuth } from '../../context/AuthContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { PageHeader, StatCard } from '../../components/ui/misc';
import { EmptyState, ErrorState, PageLoader, StatusBadge, Alert } from '../../components/ui/Feedback';
import { Button } from '../../components/ui/Button';
import { TrendChart, BarsChart, monthLabel, dayLabel, compactRupees } from '../../components/portal/Charts';
import { date, dateTime, money, titleCase, pct } from '../../utils/format';

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};

function ChartCard({ title, subtitle, children, span = 6 }) {
  return (
    <section className={`card chart-card span-${span}`}>
      <header className="card__header"><div><h2 className="card__title">{title}</h2>{subtitle && <p className="cell-sub" style={{ margin: 0 }}>{subtitle}</p>}</div></header>
      <div className="card__body">{children}</div>
    </section>
  );
}

function AdminDashboard({ d }) {
  const c = d.cards;
  return (
    <>
      <div className="stat-grid">
        <StatCard label="Active students" value={c.totalStudents} icon={GraduationCap} to="/portal/students?status=active" />
        <StatCard label="Active coaches" value={c.activeCoaches} icon={UserCog} to="/portal/coaches" />
        <StatCard label="Active batches" value={c.activeBatches} icon={Layers} to="/portal/batches?status=active" />
        <StatCard label="Today's attendance" value={c.todayAttendance.rate === null ? '—' : pct(c.todayAttendance.rate)} hint={`${c.todayAttendance.marked} records marked today`} icon={ClipboardCheck} tone="success" to="/portal/attendance" />
        <StatCard label="Pending enquiries" value={c.pendingEnquiries} icon={Inbox} tone="orange" to="/portal/enquiries?status=new" />
        <StatCard label="Outstanding fees" value={money(c.pendingFees.amount)} hint={`${c.pendingFees.count} open · ${c.pendingFees.overdue} overdue`} icon={Wallet} tone={c.pendingFees.overdue ? 'danger' : 'navy'} to="/portal/fees?status=overdue" />
        <StatCard label="Upcoming matches" value={c.upcomingMatches} icon={Trophy} to="/portal/matches" />
      </div>
      <div className="dash-grid">
        <ChartCard title="Attendance rate" subtitle="Last 30 days · present + late, excluding excused" span={8}>
          <TrendChart data={d.charts.attendance} x="date" y="rate" name="Attendance %" format={(v) => `${v}%`} xFormat={dayLabel} yDomain={[0, 100]} emptyTitle="No attendance recorded in the last 30 days" />
        </ChartCard>
        <ChartCard title="Students by program" subtitle="Active students" span={4}>
          <BarsChart data={d.charts.programs} x="program" y="count" name="Students" horizontal height={240} emptyTitle="No active students yet" />
        </ChartCard>
        <ChartCard title="New enrollments" subtitle="Students by enrollment month, last 12 months">
          <BarsChart data={d.charts.enrollment} x="month" y="count" name="New students" xFormat={monthLabel} />
        </ChartCard>
        <ChartCard title="Fee collection" subtitle="Net collected per month (payments minus refunds), last 6 months">
          <BarsChart data={d.charts.fees} x="month" y="net" name="Collected" xFormat={monthLabel} format={money} axisFormat={compactRupees} emptyTitle="No payments recorded yet" />
        </ChartCard>
        <ChartCard title="Performance tracking activity" subtitle="Performance records per month, last 6 months" span={6}>
          <BarsChart data={d.charts.performance} x="month" y="records" name="Records" xFormat={monthLabel} emptyTitle="No performance records yet" />
        </ChartCard>
        <section className="card span-6">
          <header className="card__header"><h2 className="card__title">Recent activity</h2><Button to="/portal/settings?tab=audit" variant="ghost" size="sm">Audit log</Button></header>
          {d.recentActivity.length === 0 ? <p className="empty-inline">No recent activity.</p> : (
            <ul className="list-plain">
              {d.recentActivity.map((a) => (
                <li key={a._id} className="activity-item">
                  <Activity size={16} aria-hidden style={{ color: 'var(--orange-500)', marginTop: 3, flexShrink: 0 }} />
                  <div><strong>{a.actor || 'System'}</strong> {titleCase(a.action).toLowerCase()} {titleCase(a.entity).toLowerCase()}{a.summary ? ` — ${a.summary}` : ''}<div className="cell-sub">{dateTime(a.at)}</div></div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}

function CoachDashboard({ d }) {
  const c = d.cards;
  return (
    <>
      <div className="stat-grid">
        <StatCard label="My batches" value={c.batches} icon={Layers} to="/portal/batches" />
        <StatCard label="My students" value={c.students} icon={GraduationCap} to="/portal/students" />
        <StatCard label="Batches today" value={c.todaysBatches} icon={CalendarDays} />
        <StatCard label="Attendance to mark" value={c.pendingAttendance} icon={ClipboardCheck} tone={c.pendingAttendance ? 'orange' : 'success'} to="/portal/attendance" />
      </div>
      <div className="dash-grid">
        <section className="card span-6">
          <header className="card__header"><h2 className="card__title">Today's batches</h2></header>
          {d.todaysBatches.length === 0 ? <p className="empty-inline">No batches scheduled today.</p> : (
            <ul className="list-plain">
              {d.todaysBatches.map((b) => (
                <li key={b._id} className="list-row">
                  <div><strong>{b.name}</strong><div className="cell-sub">{b.startTime}–{b.endTime}{b.location ? ` · ${b.location}` : ''}</div></div>
                  {b.attendanceMarked ? <StatusBadge status="present" label="Marked" /> : <Button size="sm" to={`/portal/attendance?batch=${b._id}`}>Mark attendance</Button>}
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="card span-6">
          <header className="card__header"><h2 className="card__title">Today's training sessions</h2><Button to="/portal/training" variant="ghost" size="sm">All sessions</Button></header>
          {d.todaySessions.length === 0 ? <p className="empty-inline">No sessions planned for today.</p> : (
            <ul className="list-plain">
              {d.todaySessions.map((s) => (
                <li key={s._id} className="list-row"><div><strong>{s.title}</strong><div className="cell-sub">{s.batch?.name} · {s.startTime || ''}</div></div><StatusBadge status={s.status} /></li>
              ))}
            </ul>
          )}
        </section>
        <ChartCard title="Attendance in my batches" subtitle="Last 30 days" span={8}>
          <TrendChart data={d.charts.attendance} x="date" y="rate" name="Attendance %" format={(v) => `${v}%`} xFormat={dayLabel} yDomain={[0, 100]} />
        </ChartCard>
        <section className="card span-4">
          <header className="card__header"><h2 className="card__title">Upcoming matches</h2></header>
          {d.upcomingMatches.length === 0 ? <p className="empty-inline">No upcoming matches.</p> : (
            <ul className="list-plain">{d.upcomingMatches.map((m) => <li key={m._id} className="list-row"><div><strong>{m.title}</strong><div className="cell-sub">{date(m.date)}{m.venue ? ` · ${m.venue}` : ''}</div></div></li>)}</ul>
          )}
        </section>
      </div>
    </>
  );
}

function AthleteDashboard({ d }) {
  if (!d.linked) return <EmptyState icon={AlertTriangle} title="Your account isn't linked to a student profile yet" message="Please contact the academy so they can link your login to your student record." />;
  const due = d.dueFees.reduce((s, f) => s + f.balance, 0);
  return (
    <>
      <div className="stat-grid">
        <StatCard label="Attendance (90 days)" value={pct(d.attendance90d.rate)} hint={`${d.attendance90d.present || 0} present · ${d.attendance90d.absent || 0} absent`} icon={ClipboardCheck} tone="success" to="/portal/me?tab=attendance" />
        <StatCard label="Fees due" value={money(due)} hint={d.dueFees.length ? `${d.dueFees.length} open fee record(s)` : 'Nothing due'} icon={Wallet} tone={d.dueFees.some((f) => f.status === 'overdue') ? 'danger' : 'navy'} to="/portal/me?tab=fees" />
        <StatCard label="Performance records" value={d.performanceRecords} icon={Activity} to="/portal/me?tab=performance" />
        <StatCard label="Upcoming matches" value={d.upcomingMatches.length} icon={Trophy} to="/portal/me?tab=matches" />
      </div>
      {d.dueFees.some((f) => f.status === 'overdue') && <div style={{ marginBottom: 16 }}><Alert tone="danger" icon={AlertTriangle}>You have an overdue fee. Please contact the academy office.</Alert></div>}
      <div className="dash-grid">
        <section className="card span-6">
          <header className="card__header"><h2 className="card__title">My batches</h2></header>
          {d.batches.length === 0 ? <p className="empty-inline">You are not assigned to a batch yet.</p> : (
            <ul className="list-plain">{d.batches.map((b) => <li key={b._id} className="list-row"><div><strong>{b.name}</strong><div className="cell-sub">{(b.days || []).map((x) => titleCase(x)).join(', ')} · {b.startTime}–{b.endTime}{b.location ? ` · ${b.location}` : ''}</div></div>{b.coach && <span className="cell-sub">Coach: {b.coach.name}</span>}</li>)}</ul>
          )}
        </section>
        <section className="card span-6">
          <header className="card__header"><h2 className="card__title">Upcoming training</h2></header>
          {d.upcomingSessions.length === 0 ? <p className="empty-inline">No upcoming sessions planned.</p> : (
            <ul className="list-plain">{d.upcomingSessions.map((s) => <li key={s._id} className="list-row"><div><strong>{s.title}</strong><div className="cell-sub">{date(s.date)} {s.startTime || ''} · {s.batch?.name}</div></div></li>)}</ul>
          )}
        </section>
        <section className="card span-6">
          <header className="card__header"><h2 className="card__title">Fees</h2></header>
          {d.dueFees.length === 0 ? <p className="empty-inline"><CheckCircle2 size={16} style={{ verticalAlign: '-3px', color: 'var(--success)' }} /> You're all paid up.</p> : (
            <ul className="list-plain">{d.dueFees.map((f) => <li key={f._id} className="list-row"><div><strong>{f.title}</strong><div className="cell-sub">Due {date(f.dueDate)}</div></div><div className="row"><span className="tabular">{money(f.balance)}</span><StatusBadge status={f.status} /></div></li>)}</ul>
          )}
        </section>
        <section className="card span-6">
          <header className="card__header"><h2 className="card__title">Upcoming matches</h2></header>
          {d.upcomingMatches.length === 0 ? <p className="empty-inline">You haven't been selected for an upcoming match yet.</p> : (
            <ul className="list-plain">{d.upcomingMatches.map((m) => <li key={m._id} className="list-row"><div><strong>{m.title}</strong><div className="cell-sub">{date(m.date)}{m.venue ? ` · ${m.venue}` : ''}</div></div></li>)}</ul>
          )}
        </section>
      </div>
    </>
  );
}

export default function DashboardPage() {
  useDocumentTitle('Dashboard');
  const { user } = useAuth();
  const q = useApiQuery('/reports/dashboard', undefined, { refetchInterval: 5 * 60_000 });
  return (
    <>
      <PageHeader title={`${greeting()}, ${user.name.split(' ')[0]}`} subtitle={new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} />
      {q.isLoading && <PageLoader />}
      {q.isError && <ErrorState error={q.error} onRetry={q.refetch} />}
      {q.data && (q.data.data.role === 'admin' ? <AdminDashboard d={q.data.data} /> : q.data.data.role === 'athlete' ? <AthleteDashboard d={q.data.data} /> : <CoachDashboard d={q.data.data} />)}
      {q.data && (
        <p className="cell-sub" style={{ marginTop: 16 }}>
          Figures are calculated live from academy records.{' '}
          {(user.role === 'admin' || user.role === 'senior_coach') && <Link to="/portal/reports" style={{ color: 'var(--orange-500)' }}>Open reports</Link>}
        </p>
      )}
    </>
  );
}
