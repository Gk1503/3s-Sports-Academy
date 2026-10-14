import { usePublicHome } from '../../hooks/usePublicHome';
import { useSeo } from '../../hooks/useSeo';
import { PageHero, SectionHead } from '../../components/public/Reveal';
import { FacilitiesGrid, CTASection } from '../../components/public/sections';
import { EmptyState, ErrorState } from '../../components/ui/Feedback';

export default function FacilitiesPage() {
  useSeo({ title: 'Facilities', description: 'The grounds, nets and practice areas where 3S Sports Cricket Academy players train.', path: '/facilities' });
  const { data, isLoading, isError, error, refetch } = usePublicHome();
  const facilities = data?.facilities || [];
  const contact = data?.settings?.contact;
  return (
    <>
      <PageHero eyebrow="Facilities" title="Our Training Environment" text="Practice areas for batting, bowling, fielding and conditioning." image="/media/site/facility-ground.webp" />
      <section className="section">
        <div className="container">
          <SectionHead eyebrow="Where we train" title="Grounds, Nets & Practice Areas" text={contact?.mapLabel ? `Training takes place at ${contact.mapLabel}.` : undefined} />
          {isError ? <ErrorState error={error} onRetry={refetch} /> : !isLoading && !facilities.length ? <EmptyState title="Facility details coming soon" /> : <FacilitiesGrid facilities={facilities} loading={isLoading} />}
        </div>
      </section>
      {contact?.mapEmbedUrl && (
        <section className="section section--blue">
          <div className="container">
            <SectionHead eyebrow="Location" title="Find Us" text={contact.address || contact.mapLabel} />
            <iframe className="map-frame" title={`Map showing ${contact.mapLabel || 'the academy location'}`} src={contact.mapEmbedUrl} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
          </div>
        </section>
      )}
      <CTASection />
    </>
  );
}
