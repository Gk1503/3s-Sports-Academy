import { ArrowRight, ChevronDown, Quote } from 'lucide-react';
import { Button } from '../../ui/Button';
import { Skeleton } from '../../ui/Feedback';
import { Reveal } from '../Reveal';
import { HeroVideo, VideoPanel } from '../HeroVideo';
import { HeroSlideshow } from '../HeroSlideshow';
import { mediaUrl } from '../../../services/api';
import { responsive } from '../../../utils/media';

// Landscape (16:9) photos so they fill a desktop screen without being zoomed or cropped.
const HERO_SLIDES = [
  '/media/video/hero-poster-desktop.webp',
  '/media/gallery/ground.webp',
  '/media/gallery/3spl1.webp',
  '/media/gallery/all10.webp',
  '/media/gallery/event5.webp',
  '/media/gallery/wt10.webp',
  '/media/gallery/all5.webp',
];
// Portrait version of the first photo for phones (keep in sync with the preloads in index.html).
const HERO_MOBILE_FIRST = '/media/video/hero-poster-mobile.webp';
const FALLBACK_TITLE = 'Build your game. Own your future.';
const FALLBACK_LEDE = 'Develop your skills, strengthen your mindset, and take your cricket journey to the next level with 3S Sports Cricket Academy.';

/** "Build your game. Own your future." -> two lines, second in the accent colour. */
function splitTitle(title) {
  const m = title.match(/^(.+?[.!?])\s+(.+)$/);
  return m ? [m[1], m[2]] : [title, ''];
}

function Label({ children, light }) {
  return <span className={`label ${light ? 'label--light' : ''}`}>{children}</span>;
}

// ---------------------------------------------------------------- hero
export function HomeHero({ settings }) {
  const hero = settings?.hero || {};
  // Settings → Homepage hero video: a desktop video URL switches the hero to video; otherwise the photo slideshow.
  const video = hero.video?.desktopUrl ? hero.video : null;
  const [a, b] = splitTitle(hero.title || FALLBACK_TITLE);
  return (
    <section className="home-hero" aria-labelledby="home-hero-title">
      {video ? (
        <HeroVideo
          desktopSrc={video.desktopUrl}
          mobileSrc={video.mobileUrl}
          poster={video.posterUrl || HERO_SLIDES[0]}
          mobilePoster={video.mobilePosterUrl || HERO_MOBILE_FIRST}
          label="Background video of academy training"
        />
      ) : (
        <HeroSlideshow slides={HERO_SLIDES} mobileFirst={HERO_MOBILE_FIRST} />
      )}
      <div className="container home-hero__content">
        {/* CSS entrances: the headline and lede only move (never start invisible) so they paint immediately. */}
        <div className="hero-in hero-in--fade" style={{ '--d': '0.05s' }}>
          <Label light>3S Sports Cricket Academy</Label>
        </div>
        <h1 id="home-hero-title" className="home-hero__title">
          <span className="home-hero__line hero-in" style={{ '--d': '0.1s' }}>{a}</span>
          {b && <span className="home-hero__line home-hero__line--accent hero-in" style={{ '--d': '0.2s' }}>{b}</span>}
        </h1>
        <p className="home-hero__lede hero-in" style={{ '--d': '0.3s' }}>{hero.subtitle || FALLBACK_LEDE}</p>
        <div className="home-hero__actions hero-in hero-in--fade" style={{ '--d': '0.4s' }}>
          <Button href="#programs" size="lg" variant="light">Explore our programs</Button>
        </div>
      </div>
      <a href="#intro" className="home-hero__scroll" aria-label="Scroll to introduction">
        <span>Scroll</span>
        <ChevronDown size={18} aria-hidden />
      </a>
    </section>
  );
}

// ---------------------------------------------------------------- intro
export function HomeIntro({ settings }) {
  const about = settings?.about || {};
  return (
    <section className="section section--paper" id="intro" aria-labelledby="intro-title">
      <div className="container home-intro">
        <Reveal className="home-intro__text">
          <Label>About the academy</Label>
          <h2 id="intro-title" className="display">Where talent meets discipline.</h2>
          {about.intro ? <p className="home-intro__lead">{about.intro}</p> : <Skeleton height={110} />}
          <dl className="home-intro__pillars">
            {about.vision && (<div><dt>Vision</dt><dd>{about.vision}</dd></div>)}
            {about.mission && (<div><dt>Mission</dt><dd>{about.mission}</dd></div>)}
          </dl>
          <Button to="/about" variant="outline" iconRight={ArrowRight}>About 3S Sports</Button>
        </Reveal>
        <div className="home-intro__art">
          <div className="home-intro__panel">
            <img src={mediaUrl('/media/site/batter-sketch.webp')} alt="" className="home-intro__sketch" loading="lazy" decoding="async" width="1038" height="1158" />
          </div>
          <Reveal className="home-intro__photo" delay={0.15}>
            <img {...responsive('/media/site/about-training.webp')} sizes="(max-width: 900px) 58vw, 26vw" alt="A 3S Sports coach briefing players before a session" loading="lazy" decoding="async" width="1800" height="1013" />
          </Reveal>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- programs
export function HomePrograms({ programs, loading }) {
  return (
    <section className="section section--ink" id="programs" aria-labelledby="programs-title">
      <div className="container">
        <Reveal className="section-intro">
          <div>
            <Label light>Training programs</Label>
            <h2 id="programs-title" className="display">Four disciplines.<br />One complete cricketer.</h2>
          </div>
          <p>Focused coaching across every core skill of the game, delivered in age- and level-appropriate batches.</p>
        </Reveal>
        <div className="program-tiles">
          {loading && Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} height={420} radius={6} style={{ background: 'rgba(255,255,255,0.06)' }} />)}
          {programs.map((p, i) => (
            <Reveal key={p._id} as="article" className="program-tile" delay={i * 0.07}>
              {p.image?.url && <img {...responsive(p.image.url, p.image.thumbUrl)} sizes="(max-width: 560px) 100vw, (max-width: 1080px) 50vw, 25vw" alt="" loading="lazy" decoding="async" />}
              <div className="program-tile__body">
                <span className="program-tile__num">{String(i + 1).padStart(2, '0')}</span>
                <h3>{p.title}</h3>
                <p>{p.summary}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- training experience
const ACTIVITIES = [
  { title: 'Net practice', text: 'Repetition against pace and spin in netted lanes.', img: '/media/site/facility-nets.webp' },
  { title: 'Batting drills', text: 'Footwork, balance and shot selection, one drill at a time.', img: '/media/gallery/practice.webp' },
  { title: 'Match practice', text: 'Game situations on the ground, with coaches watching.', img: '/media/gallery/all2.webp' },
  { title: 'Fitness & conditioning', text: 'Warm-ups, mobility and conditioning work.', img: '/media/site/program-fitness.webp' },
  { title: 'Coach briefings', text: 'Coaches explain the focus and talk players through it.', img: '/media/site/mentor-session.webp' },
  { title: 'Team spirit', text: 'Players who train together and back each other.', img: '/media/gallery/all9-thumb.webp' },
];

export function HomeExperience() {
  return (
    <section className="section" aria-labelledby="experience-title">
      <div className="container experience">
        <div className="experience__intro">
          <Reveal>
            <Label>Inside a 3S session</Label>
            <h2 id="experience-title" className="display">Real training.<br />Real progress.</h2>
            <Button to="/gallery" variant="outline" iconRight={ArrowRight}>See the gallery</Button>
          </Reveal>
          <div className="experience__ink">
            <img src={mediaUrl('/media/site/batter-cut-sketch.webp')} alt="" className="experience__sketch" loading="lazy" decoding="async" width="798" height="600" />
          </div>
        </div>
        <ul className="experience__grid">
          {ACTIVITIES.map((a, i) => (
            <Reveal key={a.title} as="li" className="activity" delay={(i % 3) * 0.06}>
              <img {...responsive(a.img)} sizes="(max-width: 960px) 50vw, 28vw" alt="" loading="lazy" decoding="async" />
              <div className="activity__text">
                <h3>{a.title}</h3>
                <p>{a.text}</p>
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- video
export function HomeReel({ settings }) {
  return (
    <section className="section reel" aria-labelledby="reel-title">
      <div className="container reel__grid">
        <Reveal className="reel__text">
          <Label light>Character & mindset</Label>
          <h2 id="reel-title" className="display">Every session builds something.</h2>
          <p>{settings?.about?.philosophy || 'We combine the wisdom of traditional coaching with advanced performance techniques.'}</p>
          <Button to="/about" variant="light" iconRight={ArrowRight}>Our coaching approach</Button>
        </Reveal>
        <Reveal className="reel__media" delay={0.1}>
          <VideoPanel
            src="/media/gallery/bcmsvideo.mp4"
            poster="/media/video/mindset-poster.webp"
            caption="A Building Character mindset session at 3S Sports Cricket Academy."
          />
        </Reveal>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- coaches
export function HomeCoaches({ coaches, mentor, loading }) {
  const head = coaches.find((c) => c.isHeadCoach);
  const others = coaches.filter((c) => c !== head);
  return (
    <section className="section section--paper" id="coaches" aria-labelledby="coaches-title">
      <div className="container">
        <Reveal className="section-intro">
          <div>
            <Label>Coaching team</Label>
            <h2 id="coaches-title" className="display">Meet our coaches.</h2>
          </div>
        </Reveal>
        {loading && <Skeleton height={380} radius={6} />}
        {head && (
          <Reveal className="head-coach">
            <div className="head-coach__photo">
              <img {...responsive(head.photo?.url, head.photo?.thumbUrl)} sizes="(max-width: 900px) 100vw, 380px" alt={`${head.name}, ${head.designation}`} loading="lazy" decoding="async" />
            </div>
            <div className="head-coach__body">
              <Quote size={44} className="head-coach__mark" aria-hidden />
              {mentor?.message && <blockquote>{mentor.message}</blockquote>}
              <p className="head-coach__name">{head.name}</p>
              <p className="head-coach__role">{head.designation}{head.experience ? ` · ${head.experience} experience` : ''}</p>
            </div>
          </Reveal>
        )}
        <ul className="coach-row">
          {others.map((c, i) => (
            <Reveal key={c._id} as="li" className="coach-portrait" delay={i * 0.06}>
              <div className="coach-portrait__img">
                <img {...responsive(c.photo?.url, c.photo?.thumbUrl)} sizes="(max-width: 900px) 50vw, 25vw" alt={`${c.name}, ${c.designation || 'coach'}`} loading="lazy" decoding="async" />
              </div>
              <h3>{c.name}</h3>
              <p>{[c.designation, c.experience && `${c.experience} experience`].filter(Boolean).join(' · ')}</p>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- facilities
export function HomeFacilities({ facilities }) {
  if (!facilities?.length) return null;
  return (
    <section className="section section--paper" aria-labelledby="facilities-title">
      <div className="container">
        <Reveal className="section-intro">
          <div>
            <Label>Facilities</Label>
            <h2 id="facilities-title" className="display">Where players train.</h2>
          </div>
          <Button to="/facilities" variant="outline" iconRight={ArrowRight}>All facilities</Button>
        </Reveal>
        <ul className="facility-strip">
          {facilities.slice(0, 4).map((f, i) => (
            <Reveal key={f._id} as="li" className="facility-strip__item" delay={i * 0.06}>
              {f.image?.url && <img {...responsive(f.image.url, f.image.thumbUrl)} sizes="(max-width: 480px) 100vw, (max-width: 1000px) 50vw, 25vw" alt="" loading="lazy" decoding="async" />}
              <div>
                <h3>{f.title}</h3>
                {f.description && <p>{f.description}</p>}
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
