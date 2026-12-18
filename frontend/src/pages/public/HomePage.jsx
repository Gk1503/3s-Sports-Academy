import { usePublicHome } from '../../hooks/usePublicHome';
import { useSeo } from '../../hooks/useSeo';
import { ErrorState } from '../../components/ui/Feedback';
import { JoinCta, SeamDivider } from '../../components/public/CricketArt';
import { CricketGame } from '../../components/public/CricketGame';
import { TestimonialsSection } from '../../components/public/sections';
import {
  HomeHero, HomeIntro, HomePrograms, HomeExperience, HomeReel, HomeCoaches, HomeFacilities, HomeAwards,
} from '../../components/public/home/HomeSections';

export default function HomePage() {
  useSeo({
    title: null,
    description: 'Cricket coaching in batting, bowling, fielding and fitness at 3S Sports Cricket Academy. Develop your skills and strengthen your mindset.',
    path: '/',
  });
  const { data, isLoading, isError, error, refetch } = usePublicHome();
  const d = data || { programs: [], coaches: [], testimonials: [], facilities: [] };
  return (
    <>
      <HomeHero settings={d.settings} />
      {isError && (
        <div className="container section">
          <ErrorState error={error} onRetry={refetch} title="Some academy content could not be loaded" />
        </div>
      )}
      <HomeIntro settings={d.settings} />
      <SeamDivider tone="green" />
      <HomePrograms programs={d.programs} loading={isLoading} />
      <HomeExperience />
      <SeamDivider tone="light" />
      <HomeCoaches coaches={d.coaches} mentor={d.settings?.mentor} loading={isLoading} />
      <HomeReel settings={d.settings} />
      <SeamDivider tone="paper" />
      <HomeFacilities facilities={d.facilities} />
      <HomeAwards />
      {/* Only testimonials with confirmed consent are returned by the API. */}
      <TestimonialsSection testimonials={d.testimonials} />
      <CricketGame />
      <JoinCta />
    </>
  );
}
