import { usePublicHome } from '../../hooks/usePublicHome';
import { useSeo } from '../../hooks/useSeo';
import { PageHero } from '../../components/public/Reveal';

function Contact() {
  const { data } = usePublicHome();
  const c = data?.settings?.contact || {};
  return <p>Questions? Contact us at {c.email ? <a href={`mailto:${c.email}`} style={{ color: 'var(--lime-text)' }}>{c.email}</a> : 'the academy'}{c.phone ? ` or ${c.phone}` : ''}.</p>;
}

export function PrivacyPage() {
  useSeo({ title: 'Privacy Policy', description: 'How 3S Sports Cricket Academy collects, uses and protects personal information.', path: '/privacy' });
  return (
    <>
      <PageHero title="Privacy Policy" text="How we collect, use and protect personal information." />
      <section className="section"><div className="container prose">
        <p className="muted">This policy describes the academy's practices for this website. The academy should review it with its own advisers before relying on it.</p>
        <h2>Information we collect</h2>
        <p>This website has no accounts or sign-ups and does not store personal information. The contact form does not send anything itself: it opens your own email app with your message ready to send. If you email or call the academy, we receive the details you choose to share, such as your name, phone number and message. For enrolled students, the academy keeps the information needed to run training, such as batch, attendance and fee records, outside this website.</p>
        <h2>How we use it</h2>
        <p>We use this information to answer your questions, manage enrolment, and schedule training and matches. We do not sell personal information. Payment card details are never stored by this website.</p>
        <h2>Your choices</h2>
        <p>You may ask us to correct or delete personal information we hold about you at any time.</p>
        <h2>Contact</h2>
        <Contact />
      </div></section>
    </>
  );
}

export function TermsPage() {
  useSeo({ title: 'Terms & Conditions', description: 'Terms for using the 3S Sports Cricket Academy website.', path: '/terms' });
  return (
    <>
      <PageHero title="Terms & Conditions" text="Terms for using this website." />
      <section className="section"><div className="container prose">
        <p className="muted">These general terms cover use of this website. Enrolment, fees, refunds and code-of-conduct terms are agreed with the academy directly.</p>
        <h2>Use of the website</h2>
        <p>Content on this website is provided for general information about 3S Sports Cricket Academy. Program details, schedules and events may change; please confirm current details with the academy.</p>
        <h2>Photos and media</h2>
        <p>Photos and videos on this website belong to the academy. Please contact us if you would like an image featuring you or your child removed.</p>
        <h2>Contact</h2>
        <Contact />
      </div></section>
    </>
  );
}
