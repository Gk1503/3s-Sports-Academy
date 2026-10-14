import { useParams } from 'react-router-dom';
import { Printer } from 'lucide-react';
import { useApiQuery } from '../../hooks/useApi';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { usePublicHome } from '../../hooks/usePublicHome';
import { PageHeader } from '../../components/ui/misc';
import { Button } from '../../components/ui/Button';
import { ErrorState, PageLoader, Badge } from '../../components/ui/Feedback';
import { date, dateTime, fullName, money, titleCase } from '../../utils/format';

export default function ReceiptPage() {
  const { id } = useParams();
  const q = useApiQuery(`/payments/${id}/receipt`);
  const site = usePublicHome();
  const t = q.data?.data;
  useDocumentTitle(t ? `Receipt ${t.receiptNumber}` : 'Receipt');
  if (q.isLoading) return <PageLoader />;
  if (q.isError) return <ErrorState error={q.error} onRetry={q.refetch} />;
  const c = site.data?.settings?.contact || {};
  const a = t.assignment || {};
  return (
    <>
      <PageHeader title="Payment receipt" breadcrumbs={[{ label: 'Portal', to: '/portal' }, { label: 'Receipt' }]} actions={<Button icon={Printer} onClick={() => window.print()}>Print</Button>} />
      <article className="receipt">
        <header className="receipt__head">
          <div className="row" style={{ alignItems: 'center' }}>
            <img src="/media/brand/logo.webp" alt="" width="56" height="56" style={{ borderRadius: 8 }} />
            <div>
              <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', color: 'var(--navy-800)' }}>3S Sports Cricket Academy</strong>
              <div className="cell-sub">{[c.phone, c.email].filter(Boolean).join(' · ')}</div>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="cell-sub">Receipt no.</div>
            <strong className="tabular">{t.receiptNumber}</strong>
            {t.reversed && <div><Badge tone="danger">Reversed</Badge></div>}
          </div>
        </header>
        <div className="row row--between" style={{ alignItems: 'flex-start' }}>
          <dl className="kv" style={{ flex: 1, minWidth: 260 }}>
            <dt>Received from</dt><dd>{t.student?.guardian?.name ? `${t.student.guardian.name} (for ${fullName(t.student)})` : fullName(t.student)}</dd>
            <dt>Student code</dt><dd>{t.student?.studentCode}</dd>
            <dt>Towards</dt><dd>{a.title}{a.periodStart ? ` (from ${date(a.periodStart)})` : ''}</dd>
            <dt>Payment date</dt><dd>{date(t.paidAt)}</dd>
            <dt>Method</dt><dd>{titleCase(t.method)}{t.reference ? ` · Ref ${t.reference}` : ''}</dd>
            {t.note && <><dt>Note</dt><dd>{t.note}</dd></>}
            <dt>Balance after payment</dt><dd>{money(Math.max(0, (a.amountDue || 0) - (a.discount || 0) - (a.amountPaid || 0)))} (current)</dd>
          </dl>
          <div style={{ textAlign: 'right' }}>
            <div className="cell-sub">Amount received</div>
            <div className="receipt__amount tabular">{money(t.amount)}</div>
          </div>
        </div>
        <hr className="divider" />
        <p className="cell-sub" style={{ margin: 0 }}>Recorded by {t.recordedBy?.name} on {dateTime(t.createdAt)}. This is a computer-generated receipt.</p>
      </article>
    </>
  );
}
