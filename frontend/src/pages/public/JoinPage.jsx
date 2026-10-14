import { useSearchParams } from 'react-router-dom';
import { Phone } from 'lucide-react';
import { usePublicHome } from '../../hooks/usePublicHome';
import { useSeo } from '../../hooks/useSeo';
import { PageHero } from '../../components/public/Reveal';
import { RegistrationForm } from '../../components/public/RegistrationForm';
import { telHref } from '../../utils/format';

export default function JoinPage() {
  useSeo({ title: 'Join the Academy', description: 'Register interest in 3S Sports Cricket Academy and the team will recommend the right program and batch.', path: '/join' });
  const { data } = usePublicHome();
  const [sp] = useSearchParams();
  const s = data?.settings || {};
  return (
    <>
      <PageHero eyebrow="Admissions" title="Join the Academy" text="Register your interest and the academy team will help you choose the right program and batch." image="/media/site/hero-players.webp" />
      <section className="section">
        <div className="container join-grid">
          <div className="card form-card">
            <h2 style={{ fontSize: 'var(--fs-xl)' }}>Student registration enquiry</h2>
            <p className="muted">We only ask for what we need to contact you and recommend a batch. Fields marked * are required.</p>
            <RegistrationForm programs={data?.programs || []} levels={s.trainingLevels || []} defaultProgram={sp.get('program') || ''} />
          </div>
          <aside className="join-aside">
            <div className="card"><div className="card__body">
              <h3>What happens next?</h3>
              <ol className="steps">
                <li>We review your enquiry and call you to understand the player’s goals.</li>
                <li>We recommend a suitable program and batch, and share timings and fees.</li>
                <li>Once enrolled, the player gets a portal login to follow attendance, training and progress.</li>
              </ol>
            </div></div>
            {s.contact?.phone && (
              <div className="card"><div className="card__body">
                <h3>Prefer to talk?</h3>
                <a className="btn btn--outline btn--block" href={telHref(s.contact.phone)}><Phone size={18} aria-hidden /> {s.contact.phone}</a>
              </div></div>
            )}
          </aside>
        </div>
      </section>
    </>
  );
}
