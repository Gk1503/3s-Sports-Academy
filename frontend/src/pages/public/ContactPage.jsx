import { Mail, MapPin, Phone } from 'lucide-react';
import { usePublicHome } from '../../hooks/usePublicHome';
import { useSeo } from '../../hooks/useSeo';
import { PageHero, SectionHead } from '../../components/public/Reveal';
import { ContactForm } from '../../components/public/ContactForm';
import { InstagramIcon, YoutubeIcon, FacebookIcon } from '../../components/icons/SocialIcons';
import { Skeleton } from '../../components/ui/Feedback';
import { telHref } from '../../utils/format';

const SOCIAL = [
  { key: 'instagram', label: 'Instagram', Icon: InstagramIcon },
  { key: 'youtube', label: 'YouTube', Icon: YoutubeIcon },
  { key: 'facebook', label: 'Facebook', Icon: FacebookIcon },
];

/** One row per configured contact channel: phone, email, address, then social profiles. */
function ContactDetails({ contact = {}, social = {} }) {
  const rows = [
    contact.phone && { Icon: Phone, text: contact.phone, href: telHref(contact.phone) },
    contact.email && { Icon: Mail, text: contact.email, href: `mailto:${contact.email}` },
    (contact.address || contact.mapLabel) && { Icon: MapPin, text: contact.address || contact.mapLabel },
    ...SOCIAL.filter((s) => social[s.key]).map((s) => ({ Icon: s.Icon, text: s.label, href: social[s.key], external: true })),
  ].filter(Boolean);
  return (
    <ul className="contact-list">
      {rows.map(({ Icon, text, href, external }) => (
        <li key={text}>
          <Icon aria-hidden />
          {href ? (
            <a href={href} {...(external && { target: '_blank', rel: 'noopener noreferrer', 'aria-label': `3S Sports on ${text} (opens in a new tab)` })}>{text}</a>
          ) : (
            <span>{text}</span>
          )}
        </li>
      ))}
    </ul>
  );
}

export default function ContactPage() {
  useSeo({ title: 'Contact', description: 'Contact 3S Sports Cricket Academy by phone or email, send a message, or find the ground on the map.', path: '/contact' });
  const { data, isLoading } = usePublicHome();
  const s = data?.settings || {};
  return (
    <>
      <PageHero eyebrow="Contact" title="Get in Touch with 3S SPORTS" text="We’d love to hear from you! Reach out for training, collaborations, or queries." image="/media/site/facility-turf.webp" wide />
      <section className="section section--tint">
        {/* Two equal cards side by side: contact details and the message form. */}
        <div className="container contact-layout">
          <div className="card contact-panel">
            <h2>Contact Details</h2>
            {/* Reserve the list's space while loading so the layout does not jump. */}
            {isLoading ? (
              <div className="contact-list" aria-hidden="true">
                {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} height={22} radius={4} />)}
              </div>
            ) : (
              <ContactDetails contact={s.contact} social={s.social} />
            )}
          </div>
          {s.contact?.email && (
            <div className="card contact-panel">
              <h2>Send Us a Message</h2>
              <ContactForm to={s.contact.email} />
            </div>
          )}
        </div>
      </section>
      {s.contact?.mapEmbedUrl && (
        <section className="section">
          <div className="container">
            <SectionHead eyebrow="Location" title="Our Location" text={s.contact.address || s.contact.mapLabel} />
            <iframe className="map-frame" title={`Map showing ${s.contact.mapLabel || 'the academy location'}`} src={s.contact.mapEmbedUrl} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
          </div>
        </section>
      )}
    </>
  );
}
