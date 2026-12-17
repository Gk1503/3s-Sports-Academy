import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Compass, Eye, Layers, Quote, Target } from 'lucide-react';
import { usePublicHome } from '../../hooks/usePublicHome';
import { useSeo } from '../../hooks/useSeo';
import { useInViewOnce, usePrefersReducedMotion } from '../../hooks/useMotion';
import { Reveal } from '../../components/public/Reveal';
import { BallSvg, JoinCta, PitchScene, SeamDivider, StumpsSvg } from '../../components/public/CricketArt';
import { WhySection } from '../../components/public/sections';
import { mediaUrl } from '../../services/api';
import '../../styles/about.css';

/** "250+" -> counts 0 -> 250 once on screen, keeping the suffix. Non-numeric values show as is. */
function CountUp({ value }) {
  const ref = useRef(null);
  const inView = useInViewOnce(ref, { threshold: 0.4 });
  const reduce = usePrefersReducedMotion();
  const m = String(value).match(/^(\D*)([\d,.]+)(.*)$/);
  const target = m ? parseFloat(m[2].replace(/,/g, '')) : null;
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!inView || target == null || reduce) return undefined;
    let raf;
    const t0 = performance.now();
    const tick = (t) => {
      const p = Math.min((t - t0) / 1400, 1);
      setN(target * (1 - (1 - p) ** 3));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, target, reduce]);
  if (target == null) return <span ref={ref}>{value}</span>;
  const shown = reduce || !inView ? (reduce ? target : 0) : Math.round(n);
  return <span ref={ref}>{m[1]}{shown.toLocaleString('en-IN')}{m[3]}</span>;
}

export default function AboutPage() {
  useSeo({ title: 'About the Academy', description: 'About 3S Sports Cricket Academy: vision, mission, coaching philosophy, training levels and the head coach’s message.', path: '/about' });
  const { data } = usePublicHome();
  const s = data?.settings || {};
  const about = s.about || {};
  const mentor = s.mentor;
  const pillars = [
    { icon: Compass, title: 'Coaching philosophy', text: about.philosophy },
    { icon: Layers, title: 'Training methodology', text: about.methodology },
    { icon: Target, title: 'Player development', text: s.trainingLevels?.length ? 'Players train in batches matched to their age and level — from fundamentals for beginners to strategy, mental strength and match simulation for advanced players.' : null },
  ].filter((p) => p.text);

  return (
    <>
      {/* ---------- Hero ---------- */}
      <section className="ab-hero">
        <img className="ab-hero__bg" src="/media/gallery/wt1.webp" alt="" />
        <div className="container ab-hero__inner">
          <span className="ab-eyebrow hero-in hero-in--fade">About us</span>
          <h1 className="ab-hero__title hero-in" style={{ '--d': '0.1s' }}>
            Building better cricketers for a <em>brighter tomorrow.</em>
          </h1>
          <p className="ab-hero__lede hero-in" style={{ '--d': '0.2s' }}>Excellence, Discipline &amp; Team Spirit — The Future of Cricket Begins Here.</p>
        </div>
        <PitchScene />
      </section>

      {/* ---------- Story ---------- */}
      <section className="ab-section">
        <div className="container ab-story">
          <Reveal className="ab-mosaic">
            <img className="ab-mosaic__a" src="/media/gallery/3spl5.webp" alt="3S Sports players in team kit" loading="lazy" />
            <img className="ab-mosaic__b" src="/media/gallery/all8.webp" alt="Young batters practising" loading="lazy" />
            <img className="ab-mosaic__c" src="/media/gallery/tp1.webp" alt="The academy squad on the ground" loading="lazy" />
            <span className="ab-mosaic__badge" aria-hidden>3S</span>
          </Reveal>
          <Reveal delay={0.1} className="ab-story__text">
            <span className="ab-eyebrow ab-eyebrow--dark">Who we are</span>
            <h2 className="ab-h2">A professional academy with a <em>player-first</em> mindset.</h2>
            <p className="ab-lead">{about.intro || 'Loading…'}</p>
            <Link to="/contact" className="ab-link">Talk to our coaches <ArrowRight size={18} aria-hidden /></Link>
          </Reveal>
        </div>

        {(about.vision || about.mission) && (
          <div className="container ab-vm">
            {about.vision && (
              <Reveal className="ab-vm__card ab-vm__card--green">
                <StumpsSvg className="ab-vm__art ab-vm__art--stumps" />
                <Eye size={30} aria-hidden />
                <h3>Our vision</h3>
                <p>{about.vision}</p>
              </Reveal>
            )}
            {about.mission && (
              <Reveal className="ab-vm__card ab-vm__card--lime" delay={0.1}>
                <BallSvg className="ab-vm__art ab-vm__art--ball" />
                <Target size={30} aria-hidden />
                <h3>Our mission</h3>
                <p>{about.mission}</p>
              </Reveal>
            )}
          </div>
        )}
      </section>

      {/* ---------- Stats ---------- */}
      {s.stats?.length > 0 && (
        <section className="ab-stats" aria-label="Academy statistics">
          <BallSvg className="ab-stats__ball ab-stats__ball--a" />
          <BallSvg className="ab-stats__ball ab-stats__ball--b" />
          <div className="container ab-stats__grid">
            {s.stats.map((st) => (
              <Reveal key={st.label} className="ab-stat">
                <strong><CountUp value={st.value} /></strong>
                <span>{st.label}</span>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* ---------- Approach ---------- */}
      <SeamDivider />
      {pillars.length > 0 && (
        <section className="ab-section ab-approach">
          <div className="container">
            <Reveal className="ab-head">
              <span className="ab-eyebrow ab-eyebrow--dark">How we coach</span>
              <h2 className="ab-h2">Our approach to <em>player development</em></h2>
            </Reveal>
            <div className="ab-pillars">
              {pillars.map(({ icon: Icon, title, text }, i) => (
                <Reveal key={title} className="ab-pillar" delay={i * 0.08}>
                  <span className="ab-pillar__num">0{i + 1}</span>
                  <div className="ab-pillar__icon"><Icon size={24} aria-hidden /></div>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ---------- Head coach ---------- */}
      {mentor?.message && (
        <section className="ab-mentor" aria-labelledby="ab-mentor-h">
          <div className="container ab-mentor__grid">
            <Reveal className="ab-mentor__photo">
              <img src={mediaUrl(mentor.photo?.url || '/media/coaches/sachin.webp')} alt={`${mentor.name}, ${mentor.designation}`} loading="lazy" />
            </Reveal>
            <Reveal delay={0.1}>
              <span className="ab-eyebrow" id="ab-mentor-h">From the head coach</span>
              <Quote size={44} className="ab-mentor__q" aria-hidden />
              <blockquote>{mentor.message}</blockquote>
              <p className="ab-mentor__name">{mentor.name}</p>
              <p className="ab-mentor__role">{mentor.designation}</p>
            </Reveal>
          </div>
        </section>
      )}

      {/* ---------- Training levels ---------- */}
      {s.trainingLevels?.length > 0 && (
        <section className="ab-section">
          <div className="container">
            <Reveal className="ab-head">
              <span className="ab-eyebrow ab-eyebrow--dark">Training levels</span>
              <h2 className="ab-h2">A pathway for <em>every player</em></h2>
              <p className="ab-lead">Batches are organised by age and ability so every player is challenged at the right level.</p>
            </Reveal>
            <ol className="ab-steps">
              {s.trainingLevels.map((l, i) => (
                <Reveal as="li" key={l.title} className="ab-step" delay={i * 0.08}>
                  <span className="ab-step__dot">{i + 1}</span>
                  <h3>{l.title}</h3>
                  <p>{l.description}</p>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>
      )}

      <SeamDivider />
      <WhySection />

      <JoinCta />
    </>
  );
}
