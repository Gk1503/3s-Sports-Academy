import { usePublicHome } from '../../hooks/usePublicHome';
import { useSeo } from '../../hooks/useSeo';
import { PageHero } from '../../components/public/Reveal';

function Contact() {
  const { data } = usePublicHome();
  const c = data?.settings?.contact || {};
  return <p>Questions? Contact us at {c.email ? <a href={`mailto:${c.email}`} style={{ color: 'var(--orange-text)' }}>{c.email}</a> : 'the academy'}{c.phone ? ` or ${c.phone}` : ''}.</p>;
}

export function PrivacyPage() {
  useSeo({ title: 'Privacy Policy', description: 'How 3S Sports Cricket Academy collects, uses and protects personal information.', path: '/privacy' });
  return (
    <>
      <PageHero title="Privacy Policy" text="How we collect, use and protect personal information." />
      <section className="section"><div className="container prose">
        <p className="muted">This policy describes the academy's practices for this website and portal. The academy should review it with its own advisers before relying on it.</p>
        <h2>Information we collect</h2>
        <p>When you submit an enquiry or registration form we collect the details you provide, such as the player's name and date of birth, a parent or guardian's name, phone number and email, and any message you include. For enrolled students, the academy records information needed to run training: batch membership, attendance, fee records, training notes and performance observations.</p>
        <h2>How we use it</h2>
        <p>We use this information to respond to enquiries, manage enrolment, schedule training and matches, track attendance and progress, manage fees, and send relevant academy updates. We do not sell personal information.</p>
        <h2>Who can see it</h2>
        <p>Access to student records is limited by role: administrators manage records, coaches see information about students in their own batches, and athletes can see only their own records. Payment card details are never stored by this website.</p>
        <h2>Retention and your choices</h2>
        <p>You may ask us to correct or delete personal information, or to stop sending updates, at any time. Newsletter subscribers can unsubscribe by contacting us.</p>
        <h2>Contact</h2>
        <Contact />
      </div></section>
    </>
  );
}

export function TermsPage() {
  useSeo({ title: 'Terms & Conditions', description: 'Terms for using the 3S Sports Cricket Academy website and portal.', path: '/terms' });
  return (
    <>
      <PageHero title="Terms & Conditions" text="Terms for using this website and the academy portal." />
      <section className="section"><div className="container prose">
        <p className="muted">These general terms cover use of this website. Enrolment, fees, refunds and code-of-conduct terms are agreed with the academy directly.</p>
        <h2>Use of the website</h2>
        <p>Content on this website is provided for general information about 3S Sports Cricket Academy. Program details, schedules and events may change; please confirm current details with the academy.</p>
        <h2>Portal accounts</h2>
        <p>Portal logins are issued by the academy to students, parents and staff. Keep your password confidential and tell the academy immediately if you suspect unauthorised access. Accounts may be deactivated when a student leaves or a staff role ends.</p>
        <h2>Photos and media</h2>
        <p>Photos and videos on this website belong to the academy. Please contact us if you would like an image featuring you or your child removed.</p>
        <h2>Contact</h2>
        <Contact />
      </div></section>
    </>
  );
}
