import { Compass, Layers, Sparkles, Target } from 'lucide-react';
import { usePublicHome } from '../../hooks/usePublicHome';
import { useSeo } from '../../hooks/useSeo';
import { PageHero, Reveal, SectionHead } from '../../components/public/Reveal';
import { IntroSection, MentorSection, WhySection, FacilitiesSection, CTASection, StatsSection } from '../../components/public/sections';

export default function AboutPage() {
  useSeo({ title: 'About the Academy', description: 'About 3S Sports Cricket Academy: vision, mission, coaching philosophy, training levels and the head coach’s message.', path: '/about' });
  const { data, isLoading } = usePublicHome();
  const s = data?.settings || {};
  const pillars = [
    { icon: Compass, title: 'Coaching philosophy', text: s.about?.philosophy },
    { icon: Layers, title: 'Training methodology', text: s.about?.methodology },
    { icon: Target, title: 'Player development approach', text: s.trainingLevels?.length ? 'Players train in batches matched to their age and level — from fundamentals for beginners to strategy, mental strength and match simulation for advanced players.' : null },
  ].filter((p) => p.text);
  return (
    <>
      <PageHero eyebrow="About us" title="Building Better Cricketers For A Brighter Tomorrow" text="Excellence, Discipline & Team Spirit — The Future of Cricket Begins Here." image="/media/site/about-training.webp" />
      <IntroSection settings={s} showLink={false} />
      <StatsSection stats={s.stats} />
      {pillars.length > 0 && (
        <section className="section section--blue">
          <div className="container">
            <SectionHead center eyebrow="How we coach" title="Our Approach to Player Development" />
            <div className="why-grid">
              {pillars.map(({ icon: Icon, title, text }, i) => (
                <Reveal key={title} className="why-card" delay={i * 0.06}>
                  <div className="why-card__icon"><Icon size={22} aria-hidden /></div>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}
      <MentorSection mentor={s.mentor} />
      {s.trainingLevels?.length > 0 && (
        <section className="section">
          <div className="container">
            <SectionHead eyebrow="Training levels" title="A Pathway for Every Player" text="Batches are organised by age and ability so every player is challenged at the right level." />
            <div className="levels">
              {s.trainingLevels.map((l, i) => (
                <Reveal key={l.title} className="level-card" delay={i * 0.06}>
                  <h3><Sparkles size={16} aria-hidden style={{ color: 'var(--orange-text)', marginRight: 6, verticalAlign: '-2px' }} />{l.title}</h3>
                  <p>{l.description}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}
      <WhySection />
      <FacilitiesSection facilities={data?.facilities || []} loading={isLoading} />
      <CTASection />
    </>
  );
}
