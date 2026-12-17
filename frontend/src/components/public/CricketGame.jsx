import { useCallback, useEffect, useRef, useState } from 'react';
import { BallSvg, BatSvg, StumpsSvg } from './CricketArt';
import '../../styles/game.css';

/**
 * "Hit a SIX": a tiny timing game. The bowler runs in, the ball pitches and bounces up to the bat;
 * tap / click / press Space as it reaches the glowing ring. Closer to the ring = bigger shot.
 * An over is 6 balls; 3 wickets ends it early.
 */
const TARGET = 0.78; // ball progress (0..1) at which it is exactly at the bat
const PITCH_AT = 0.45; // where the ball pitches (bounces)
const BALLS_PER_OVER = 6;
const MAX_WICKETS = 3;
const BEST_KEY = '3s-cricket-best';
const readBest = () => { try { return Number(localStorage.getItem(BEST_KEY)) || 0; } catch { return 0; } };
const OUTCOMES = {
  six: { runs: 6, text: 'SIX!', kind: 'six' },
  four: { runs: 4, text: 'FOUR!', kind: 'four' },
  single: { runs: 1, text: 'Edged — 1 run', kind: 'single' },
  early: { runs: 0, text: 'Too early!', kind: 'dot' },
  late: { runs: 0, text: 'Too late!', kind: 'dot' },
  out: { runs: 0, text: 'BOWLED!', kind: 'out' },
};

/** The ground, drawn once: sky, stands with crowd, ad boards, mown stripes, pitch and creases (perspective). */
function Field() {
  const stripes = [64, 72, 84, 100, 122, 152, 192, 246, 320];
  return (
    <svg className="cg__field" viewBox="0 0 400 320" preserveAspectRatio="none" aria-hidden focusable="false">
      <defs>
        <linearGradient id="cgSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5fb4ff" /><stop offset="1" stopColor="#cfeaff" /></linearGradient>
        <linearGradient id="cgPitch" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#cdb078" /><stop offset="1" stopColor="#dcc28a" /></linearGradient>
        <pattern id="cgCrowd" width="9" height="7" patternUnits="userSpaceOnUse">
          <rect width="9" height="7" fill="#3a3f4a" />
          <circle cx="2.5" cy="2.5" r="1.6" fill="#f2c9a0" /><circle cx="7" cy="5" r="1.6" fill="#e3a56f" />
          <rect x="1" y="3.8" width="3" height="3" fill="#2f9bd8" /><rect x="5.5" y="6" width="3" height="1" fill="#d63a3a" />
        </pattern>
      </defs>
      <rect width="400" height="70" fill="url(#cgSky)" />
      <ellipse cx="70" cy="18" rx="34" ry="9" fill="#fff" opacity="0.7" /><ellipse cx="320" cy="26" rx="42" ry="10" fill="#fff" opacity="0.6" />
      {/* floodlight towers */}
      <g stroke="#5d6672" strokeWidth="2"><line x1="38" y1="64" x2="38" y2="8" /><line x1="362" y1="64" x2="362" y2="8" /></g>
      <g fill="#fff6c9" stroke="#8a919b"><rect x="28" y="4" width="20" height="10" rx="1" /><rect x="352" y="4" width="20" height="10" rx="1" /></g>
      {/* stands + crowd */}
      <rect x="0" y="34" width="400" height="26" fill="url(#cgCrowd)" />
      <path d="M0 34h400v-3H0z" fill="#2a2f38" />
      {/* ad boards */}
      <g>{Array.from({ length: 10 }).map((_, i) => (
        <g key={i}><rect x={i * 40} y="58" width="40" height="9" fill={i % 2 ? '#fff' : '#ccff00'} /><text x={i * 40 + 20} y="65.5" textAnchor="middle" fontSize="6.5" fontWeight="800" fill="#0a2a1d" fontFamily="Barlow Condensed, Arial Narrow, sans-serif" letterSpacing="0.6">3S SPORTS</text></g>
      ))}</g>
      {/* mown grass stripes (taller towards the camera = perspective) */}
      {stripes.slice(0, -1).map((y, i) => (
        <rect key={y} x="0" y={y + 3} width="400" height={stripes[i + 1] - y + 0.6} fill={i % 2 ? '#3a8a35' : '#4a9b41'} />
      ))}
      {/* boundary rope */}
      <path d="M0 70 Q200 62 400 70" stroke="#fff" strokeWidth="2" fill="none" opacity="0.9" />
      {/* the pitch */}
      <polygon points="188,76 212,76 300,320 100,320" fill="url(#cgPitch)" />
      <polygon points="188,76 212,76 300,320 100,320" fill="none" stroke="#b79a62" strokeWidth="1" />
      <path d="M196 140l4 22-3 30M206 210l-6 24 5 30" stroke="#a98f5c" strokeWidth="0.8" fill="none" opacity="0.7" />
      <ellipse cx="200" cy="170" rx="26" ry="38" fill="#b89d68" opacity="0.28" />
      {/* creases: far (bowler) end */}
      <g stroke="#fff" strokeWidth="1.2" opacity="0.95">
        <line x1="187" y1="84" x2="213" y2="84" />
        <line x1="188.5" y1="76" x2="187" y2="92" />
        <line x1="211.5" y1="76" x2="213" y2="92" />
      </g>
      {/* creases: near (batter) end */}
      <g stroke="#fff" strokeWidth="2.4" opacity="0.95">
        <line x1="116" y1="262" x2="284" y2="262" />
        <line x1="150" y1="294" x2="250" y2="294" strokeDasharray="0" />
        <line x1="128" y1="262" x2="119" y2="320" />
        <line x1="272" y1="262" x2="281" y2="320" />
      </g>
      <line x1="193" y1="76" x2="193" y2="320" stroke="#fff" strokeWidth="0" />
    </svg>
  );
}

function Bowler({ active }) {
  return (
    <svg className={`cg__bowler ${active ? 'is-run' : ''}`} viewBox="0 0 30 56" aria-hidden focusable="false">
      <circle cx="15" cy="7" r="5.5" fill="#f0c9a0" /><path d="M9.5 5.5a5.6 5.6 0 0 1 11 0z" fill="#1f4fd8" />
      <rect x="9" y="13" width="12" height="20" rx="3" fill="#f6f6f6" />
      <rect x="9.5" y="32" width="5" height="21" rx="2" fill="#fff" /><rect x="15.5" y="32" width="5" height="21" rx="2" fill="#fff" />
      <line className="cg__bowler-arm" x1="21" y1="15" x2="21" y2="-2" stroke="#f0c9a0" strokeWidth="3.6" strokeLinecap="round" />
    </svg>
  );
}

export function CricketGame() {
  const [phase, setPhase] = useState('idle'); // idle | ready | bowling | result | over
  const [score, setScore] = useState({ runs: 0, balls: 0, wkts: 0 });
  const [msg, setMsg] = useState(null);
  const [fly, setFly] = useState('');
  const [swinging, setSwinging] = useState(false);
  const [best, setBest] = useState(readBest);
  const [newBest, setNewBest] = useState(false);
  const stageRef = useRef(null);
  const ballRef = useRef(null);
  const shadowRef = useRef(null);
  const scoreRef = useRef(score);
  const phaseRef = useRef(phase);
  const run = useRef({ active: false, elapsed: 0, last: 0, dur: 1.8, x: 0, raf: 0, timers: [] });
  phaseRef.current = phase;

  const later = (fn, ms) => { const id = setTimeout(fn, ms); run.current.timers.push(id); };

  /** Position the ball (and its ground shadow) for progress t, including the bounce arc. */
  const place = useCallback((t) => {
    const ball = ballRef.current;
    const sh = shadowRef.current;
    const stage = stageRef.current;
    if (!ball || !stage) return;
    const H = stage.clientHeight;
    const x = run.current.x * t;
    let off = 0;
    if (t < PITCH_AT) off = -0.17 * H * (1 - (t / PITCH_AT) ** 2); // released from height, drops onto the pitch
    else if (t < TARGET) off = -0.075 * H * Math.sin((Math.PI * (t - PITCH_AT)) / (TARGET - PITCH_AT)); // bounces up to the bat
    const s = 0.45 + Math.min(t, 1.08) * 0.95;
    const gy = 18 + 70 * Math.min(t, 1.08);
    ball.style.left = `${50 + x}%`;
    ball.style.top = `calc(${gy}% + ${off}px)`;
    ball.style.transform = `translate(-50%, -50%) scale(${s})`;
    if (sh) {
      sh.style.left = `${50 + x}%`;
      sh.style.top = `${gy}%`;
      sh.style.transform = `translate(-50%, -50%) scale(${s * (1 + off / (H * 0.4))}, ${s})`;
      sh.style.opacity = String(0.4 + (off / H) * 1.2);
    }
  }, []);

  const finish = useCallback((key) => {
    const r = run.current;
    if (!r.active) return; // already resolved (swing and "went past" can race)
    r.active = false;
    cancelAnimationFrame(r.raf);
    const o = OUTCOMES[key];
    const next = { runs: scoreRef.current.runs + o.runs, balls: scoreRef.current.balls + 1, wkts: scoreRef.current.wkts + (key === 'out' ? 1 : 0) };
    scoreRef.current = next;
    setScore(next);
    setMsg({ ...o, id: Math.random() });
    setFly(key === 'early' || key === 'late' ? 'dot' : key);
    setPhase('result');
    const over = next.balls >= BALLS_PER_OVER || next.wkts >= MAX_WICKETS;
    later(() => {
      if (over) {
        setMsg(null);
        setBest((b) => {
          setNewBest(next.runs > b);
          const nb = Math.max(b, next.runs);
          try { localStorage.setItem(BEST_KEY, String(nb)); } catch { /* private mode */ }
          return nb;
        });
        setPhase('over');
      } else {
        // eslint-disable-next-line no-use-before-define
        bowl();
      }
    }, 1500);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const deliver = useCallback(() => {
    const r = run.current;
    r.dur = 2.0 - Math.min(scoreRef.current.balls * 0.08, 0.4) - Math.random() * 0.15;
    r.x = (Math.random() - 0.5) * 18;
    r.elapsed = 0;
    r.last = performance.now();
    r.active = true;
    place(0);
    setPhase('bowling');
    const tick = (now) => {
      if (!r.active) return;
      r.elapsed += Math.min(now - r.last, 50); // never jumps if the tab was in the background
      r.last = now;
      const t = r.elapsed / 1000 / r.dur;
      place(t);
      if (t >= 1.06) finish('out'); // went past the bat into the stumps
      else r.raf = requestAnimationFrame(tick);
    };
    r.raf = requestAnimationFrame(tick);
  }, [finish, place]);

  /** Bowler runs in (short pause) and then the ball is delivered. */
  const bowl = useCallback(() => {
    setFly('');
    setMsg(null);
    setPhase('ready');
    place(0);
    later(deliver, 1000);
  }, [deliver, place]);

  const start = () => {
    scoreRef.current = { runs: 0, balls: 0, wkts: 0 };
    setScore(scoreRef.current);
    setNewBest(false);
    bowl();
  };

  const swing = useCallback(() => {
    if (phaseRef.current !== 'bowling') return;
    const r = run.current;
    if (!r.active) return;
    setSwinging(true);
    later(() => setSwinging(false), 280);
    const t = (r.elapsed + Math.min(performance.now() - r.last, 50)) / 1000 / r.dur;
    const d = Math.abs(t - TARGET);
    place(Math.min(t, 1));
    finish(d < 0.06 ? 'six' : d < 0.12 ? 'four' : d < 0.2 ? 'single' : t < TARGET ? 'early' : 'late');
  }, [finish, place]);

  useEffect(() => () => {
    const r = run.current;
    r.active = false;
    cancelAnimationFrame(r.raf);
    r.timers.forEach(clearTimeout);
  }, []);

  // While a game is running, Space swings the bat (and must not scroll the page).
  const playing = phase === 'ready' || phase === 'bowling' || phase === 'result';
  useEffect(() => {
    if (!playing) return undefined;
    const onWinKey = (e) => {
      if (e.code === 'Space') {
        e.preventDefault();
        swing();
      }
    };
    window.addEventListener('keydown', onWinKey);
    return () => window.removeEventListener('keydown', onWinKey);
  }, [playing, swing]);

  const onKey = (e) => {
    if (e.key === 'Enter' && (phase === 'idle' || phase === 'over')) {
      e.preventDefault();
      start();
    }
  };

  const ballVisible = phase === 'bowling' || phase === 'result';
  return (
    <section className="cg" aria-labelledby="cg-title">
      <div className="container cg__inner">
        <div className="cg__head">
          <span className="ab-eyebrow">Just for fun</span>
          <h2 id="cg-title" className="cg__title">Take guard. <em>Hit a SIX!</em></h2>
          <p className="cg__lede">Watch the bowler, follow the ball as it bounces, and swing (tap the pitch or press Space) just as it reaches the glowing ring. Perfect timing is a six — miss it and you’re bowled.</p>
        </div>

        <div className="cg__board" aria-live="polite">
          <div><span>Runs</span><strong>{score.runs}</strong></div>
          <div><span>Balls</span><strong>{Math.min(score.balls, BALLS_PER_OVER)}/{BALLS_PER_OVER}</strong></div>
          <div><span>Wickets</span><strong>{score.wkts}/{MAX_WICKETS}</strong></div>
          <div><span>Best</span><strong>{best}</strong></div>
        </div>

        <div
          ref={stageRef}
          className={`cg__stage ${phase === 'bowling' ? 'is-live' : ''}`}
          role="button"
          tabIndex={0}
          aria-label="Cricket game: tap or press space to swing the bat"
          onPointerDown={() => { if (phase === 'bowling') swing(); }}
          onKeyDown={onKey}
        >
          <Field />
          <Bowler active={phase === 'ready'} />
          <StumpsSvg className={`cg__stumps-far`} />
          <StumpsSvg className={`cg__stumps ${fly === 'out' ? 'is-hit' : ''}`} />
          <span className={`cg__ring ${phase === 'bowling' ? 'is-on' : ''}`} aria-hidden />

          <span ref={shadowRef} className="cg__shadow" style={{ opacity: 0 }} aria-hidden />
          <div ref={ballRef} className="cg__ball" style={{ opacity: ballVisible ? 1 : 0 }} aria-hidden>
            <BallSvg className={`cg__ball-svg ${fly ? `cg-fly--${fly}` : ''}`} />
          </div>

          <BatSvg className={`cg__bat ${swinging ? 'is-swing' : ''}`} />

          {phase === 'ready' && <div className="cg__ready">Here comes the bowler…</div>}
          {msg && <div key={msg.id} className={`cg__msg cg__msg--${msg.kind}`}>{msg.text}</div>}

          {(phase === 'idle' || phase === 'over') && (
            <div className="cg__overlay">
              {phase === 'over' ? (
                <>
                  <strong className="cg__final">{score.runs} runs</strong>
                  <span className="cg__sub">{newBest ? 'New personal best!' : `Your best: ${best}`}</span>
                </>
              ) : (
                <span className="cg__sub">6 balls · 3 wickets</span>
              )}
              <button type="button" className="cg__btn" onClick={(e) => { e.stopPropagation(); start(); }}>
                {phase === 'over' ? 'Play again' : 'Start batting'}
              </button>
            </div>
          )}
        </div>

        <button type="button" className="cg__swing" onClick={swing} disabled={phase !== 'bowling'}>
          {playing ? 'Swing!' : 'Press Start to play'}
        </button>
      </div>
    </section>
  );
}
