import { Component, useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import '../../styles/intro.css';

// Captured once per document load: a refresh re-evaluates this module, client-side navigation does not.
const LOAD_PATH = typeof window !== 'undefined' ? window.location.pathname : '';
let played = false;

const SAFETY_MS = 7000; // the sequence is ~5.1s; if animation events never fire, reveal the page anyway

/** Plays only on a full page load (or refresh) of the homepage, once per load, and never for reduced motion.
 *  Pure, because StrictMode may call a state initializer twice; `played` is set from an effect. */
function shouldPlay() {
  if (played || LOAD_PATH !== '/' || window.location.pathname !== '/') return false;
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// One continuous line (drawn on a 600x400 grid, cropped to 540x360 by the viewBox), side-on batter facing right with the bat lifted behind:
// ground -> back shoe and pad -> back of torso -> gloves -> bat -> top arm -> helmet -> chest ->
// front pad and shoe -> ground. Smoothed through these points with a Catmull-Rom spline.
const POINTS = [
  // flat ground from the left
  [40, 362], [100, 362], [138, 362],
  // back (left) shoe
  [146, 353], [158, 345], [176, 348], [190, 356], [184, 364], [150, 364], [146, 356], [160, 342],
  // back pad: outer edge, knee roll, inner edge, inner groove loop
  [150, 318], [140, 290], [143, 270], [156, 261], [170, 268], [173, 296], [176, 328], [168, 343], [160, 330], [154, 302], [156, 282], [162, 302], [166, 330],
  // back thigh and back of the torso up to the back shoulder
  [158, 290], [152, 262], [160, 236], [168, 212], [166, 186], [168, 160], [173, 139],
  // lower arm out to the gloves
  [158, 151], [136, 158], [116, 161], [104, 165], [99, 155], [109, 146], [119, 152],
  // bat: handle, back edge of the blade, toe, face of the blade, back down to the top hand
  [119, 140], [122, 126], [121, 112], [127, 80], [134, 50], [141, 32], [149, 28], [155, 37], [152, 70], [145, 104], [135, 126], [128, 135], [124, 147],
  // top arm across to the front shoulder
  [141, 143], [165, 135], [188, 129], [205, 133], [213, 146], [205, 150], [196, 132],
  // neck, grille, peak, helmet dome
  [195, 124], [201, 117], [207, 108], [213, 111], [215, 101], [223, 99], [219, 94], [213, 80], [197, 73], [181, 79], [174, 95], [178, 111], [189, 120],
  // chest down to the front hip
  [203, 138], [210, 162], [214, 186], [212, 210],
  // front thigh, front pad with its groove, front shoe
  [224, 240], [236, 268], [229, 281], [214, 258], [197, 238], [183, 252], [175, 266], [189, 248], [207, 254], [226, 278], [242, 275], [254, 284], [264, 316], [273, 345], [265, 352], [257, 340], [248, 312], [245, 292], [253, 318], [262, 342], [262, 352], [281, 352], [289, 360], [264, 364], [256, 357], [270, 356],
  // flat ground to the right
  [300, 359], [420, 359], [560, 358],
];

function splinePath(pts) {
  const f = (n) => n.toFixed(1);
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const [p1, p2] = [pts[i], pts[i + 1]];
    const p3 = pts[i + 2] || p2;
    d += ` C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${p2[0]} ${p2[1]}`;
  }
  return d;
}
const LINE = splinePath(POINTS);

function PencilIntro({ onDone }) {
  const skipRef = useRef(null);
  const finished = useRef(false);
  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    onDone();
  }, [onDone]);

  useEffect(() => {
    const html = document.documentElement;
    html.classList.add('intro-active'); // locks scroll and holds the hero entrance animations
    const t = setTimeout(finish, SAFETY_MS);
    const onKey = (e) => {
      if (e.key === 'Escape') finish();
      // Keep keyboard focus on the overlay's only control while the page underneath is covered.
      if (e.key === 'Tab') {
        e.preventDefault();
        skipRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', onKey);
      html.classList.remove('intro-active');
    };
  }, [finish]);

  return (
    <div
      className="pencil-intro"
      data-testid="intro"
      onAnimationStart={(e) => e.animationName === 'pencil-out' && document.documentElement.classList.remove('intro-active')}
      onAnimationEnd={(e) => e.animationName === 'pencil-out' && finish()}
    >
      <div className="pencil-intro__art">
        <svg className="pencil-intro__svg" viewBox="30 15 540 360" aria-hidden="true">
          {/* a faint second pass, slightly offset and lagging, gives the graphite double-line feel */}
          <path className="pencil-intro__line pencil-intro__line--ghost" d={LINE} pathLength="1" />
          <path className="pencil-intro__line" d={LINE} pathLength="1" />
        </svg>
      </div>
      <button ref={skipRef} type="button" className="pencil-intro__skip" onClick={finish}>
        Skip intro
      </button>
    </div>
  );
}

/** Any failure inside the intro just reveals the page. */
class IntroBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    document.documentElement.classList.remove('intro-active');
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Self-drawing, single-line cricket batter over the real, already-rendered page. Removed from the DOM when done. */
export function IntroGate() {
  const [show, setShow] = useState(shouldPlay);
  const done = useCallback(() => setShow(false), []);
  useEffect(() => {
    played = true; // returning to Home through client-side navigation never replays it
  }, []);
  if (!show) return null;
  return createPortal(
    <IntroBoundary>
      <PencilIntro onDone={done} />
    </IntroBoundary>,
    document.body,
  );
}
