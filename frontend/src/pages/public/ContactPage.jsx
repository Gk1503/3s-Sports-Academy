import { usePublicHome } from '../../hooks/usePublicHome';
import { useSeo } from '../../hooks/useSeo';
import { PageHero, SectionHead } from '../../components/public/Reveal';
import { ContactCards } from '../../components/public/sections';
import { ContactForm } from '../../components/public/ContactForm';

export default function ContactPage() {
  useSeo({ title: 'Contact', description: 'Contact 3S Sports Cricket Academy by phone or email, or send a message online.', path: '/contact' });
  const { data } = usePublicHome();
  const s = data?.settings || {};
  return (
    <>
      <PageHero eyebrow="Contact" title="Get in Touch with 3S SPORTS" text="We’d love to hear from you! Reach out for training, collaborations, or queries." image="/media/site/facility-turf.webp" />
      <section className="section">
        <div className="container contact-grid">
          <div>
            <h2>Contact details</h2>
            <p className="muted">Call, email or send us a message — we usually respond within a working day.</p>
            <ContactCards contact={s.contact} social={s.social} />
          </div>
          <div className="card form-card">
            <h2 style={{ fontSize: 'var(--fs-xl)' }}>Send us a message</h2>
            <ContactForm />
          </div>
        </div>
      </section>
      {s.contact?.mapEmbedUrl && (
        <section className="section section--blue">
          <div className="container">
            <SectionHead eyebrow="Location" title="Our Location" text={s.contact.address || s.contact.mapLabel} />
            <iframe className="map-frame" title={`Map showing ${s.contact.mapLabel || 'the academy location'}`} src={s.contact.mapEmbedUrl} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
          </div>
        </section>
      )}
    </>
  );
}
