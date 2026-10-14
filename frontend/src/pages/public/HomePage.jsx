import { usePublicHome } from '../../hooks/usePublicHome';
import { useSeo } from '../../hooks/useSeo';
import { ErrorState } from '../../components/ui/Feedback';
import { AnnouncementStrip, TestimonialsSection, FixturesSection } from '../../components/public/sections';
import {
  HomeHero, HomeIntro, HomePrograms, HomeExperience, HomeWay, HomeReel, HomeCoaches, HomeGallery, HomeFacilities, HomeJoin, HomeContact,
} from '../../components/public/home/HomeSections';

export default function HomePage() {
  useSeo({
    title: null,
    description: 'Cricket coaching in batting, bowling, fielding and fitness at 3S Sports Cricket Academy. Develop your skills, strengthen your mindset and join the academy.',
    path: '/',
  });
  const { data, isLoading, isError, error, refetch } = usePublicHome();
  const d = data || { programs: [], coaches: [], testimonials: [], facilities: [], events: [], matches: [], gallery: [], announcements: [] };
  const hasFixtures = d.matches.length > 0 || d.events.length > 0;
  return (
    <>
      <HomeHero settings={d.settings} programs={d.programs} />
      <AnnouncementStrip announcements={d.announcements} />
      {isError && (
        <div className="container section">
          <ErrorState error={error} onRetry={refetch} title="Some academy content could not be loaded" />
        </div>
      )}
      <HomeIntro settings={d.settings} />
      <HomePrograms programs={d.programs} loading={isLoading} />
      <HomeExperience />
      <HomeWay />
      <HomeCoaches coaches={d.coaches} mentor={d.settings?.mentor} loading={isLoading} />
      <HomeReel settings={d.settings} />
      <HomeGallery gallery={d.gallery} />
      <HomeFacilities facilities={d.facilities} />
      {/* Only testimonials an admin has confirmed permission for are returned by the API. */}
      <TestimonialsSection testimonials={d.testimonials} />
      {hasFixtures && <FixturesSection matches={d.matches} events={d.events} social={d.settings?.social} />}
      <HomeJoin />
      <HomeContact contact={d.settings?.contact} />
    </>
  );
}
