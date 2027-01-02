import { useEffect, useRef } from 'react';

/**
 * 5-scene scroll-choreographed universe exclusively for the Landing Page.
 * Performance-first for low-end laptops & phones:
 * - Zero backdrop-blur anywhere
 * - Zero CSS gradients
 * - Off-screen scenes are automatically hidden & paused (`visibility: hidden`,
 *   `data-active="false"`) so at most 1-2 lightweight scenes draw at once.
 */

function smoothBand(p: number, enter: number, fullA: number, fullB: number, exit: number): number {
  if (p <= enter || p >= exit) return 0;
  if (p >= fullA && p <= fullB) return 1;
  if (p < fullA) {
    const t = (p - enter) / (fullA - enter);
    return t * t * (3 - 2 * t);
  }
  const t = (exit - p) / (exit - fullB);
  return t * t * (3 - 2 * t);
}

const ECLIPSE_STARS: ReadonlyArray<[number, number, number]> = [
  [82, 118, 1.3], [164, 248, 0.9], [238, 72, 1.5], [340, 312, 1.0], [452, 142, 1.2],
  [578, 88, 1.1], [842, 92, 1.4], [978, 174, 1.0], [1124, 68, 1.35], [1246, 224, 0.9],
  [1368, 116, 1.5], [1484, 268, 1.1], [118, 540, 1.1], [276, 620, 1.3], [488, 712, 0.95],
  [1086, 742, 1.1], [1338, 610, 1.4], [1498, 738, 1.0],
];

const METEORS: ReadonlyArray<[number, number, number, string]> = [
  [210, 80, 155, '0s'],
  [960, 60, 175, '3.6s'],
];

const BEACON_NODES: ReadonlyArray<[number, number, number]> = [
  [220, 210, 3.4], [430, 135, 2.3], [620, 310, 4.2], [350, 490, 2.9],
  [860, 185, 2.7], [1060, 335, 3.6], [1240, 200, 2.4], [1390, 455, 3.2],
  [1165, 645, 2.6], [920, 565, 2.2],
];

const BEACON_EDGES: ReadonlyArray<[number, number]> = [
  [0, 1], [1, 2], [0, 3], [2, 3], [2, 4], [4, 5], [5, 6], [5, 7], [7, 8], [8, 9], [2, 9],
];

const RISING_STREAMS: ReadonlyArray<[number, number, string, string]> = [
  [180, 860, '13s', '0s'], [480, 890, '15s', '-4s'],
  [840, 850, '14s', '-7s'], [1180, 880, '12s', '-2s'], [1420, 840, '16s', '-9s'],
];

const ZENITH_SPOKES: ReadonlyArray<[number, number]> = [
  [0, 140], [280, 0], [600, 0], [1000, 0], [1320, 0], [1600, 140],
];

function applyScene(el: HTMLDivElement | null, weight: number, transform: string) {
  if (!el) return;
  const active = weight > 0.01;
  el.style.visibility = active ? 'visible' : 'hidden';
  el.dataset.active = active ? 'true' : 'false';
  el.style.opacity = active ? weight.toFixed(3) : '0';
  if (active) el.style.transform = transform;
}

export function LandingUniverse() {
  const s0Ref = useRef<HTMLDivElement | null>(null);
  const s1Ref = useRef<HTMLDivElement | null>(null);
  const s2Ref = useRef<HTMLDivElement | null>(null);
  const s3Ref = useRef<HTMLDivElement | null>(null);
  const s4Ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const scroller = s0Ref.current?.closest('.overflow-y-auto') as HTMLElement | null;
    if (!scroller) return;

    let rafId = 0;

    const apply = () => {
      rafId = 0;
      const maxScroll = Math.max(1, scroller.scrollHeight - scroller.clientHeight);
      const p = Math.min(1, Math.max(0, scroller.scrollTop / maxScroll));

      const w0 = p < 0.12 ? 1 : smoothBand(p, -0.05, 0.0, 0.12, 0.30);
      const w1 = smoothBand(p, 0.12, 0.25, 0.40, 0.56);
      const w2 = smoothBand(p, 0.36, 0.50, 0.64, 0.78);
      const w3 = smoothBand(p, 0.58, 0.70, 0.80, 0.92);
      const w4 = p > 0.92 ? 1 : smoothBand(p, 0.74, 0.88, 1.0, 1.2);

      applyScene(s0Ref.current, w0, `translate3d(0, ${(-p * 60).toFixed(1)}px, 0)`);
      applyScene(s1Ref.current, w1, `translate3d(0, ${((0.35 - p) * 70).toFixed(1)}px, 0)`);
      applyScene(s2Ref.current, w2, `translate3d(${((p - 0.56) * 32).toFixed(1)}px, 0, 0)`);
      applyScene(s3Ref.current, w3, `translate3d(0, ${((0.76 - p) * 55).toFixed(1)}px, 0)`);
      applyScene(s4Ref.current, w4, `translate3d(0, ${((1 - p) * 45).toFixed(1)}px, 0)`);
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(apply);
    };

    apply();
    scroller.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      scroller.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none bg-background">
      {/* SCENE 0 (Hero): Eclipse halo + 2 lightweight shooting meteors */}
      <div ref={s0Ref} data-active="true" className="lu-scene absolute inset-0" style={{ opacity: 1 }}>
        <svg viewBox="0 0 1600 920" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
          <circle cx="800" cy="310" r="220" fill="none" stroke="var(--foreground)" strokeWidth="1.25" opacity="0.28" />
          <circle cx="800" cy="310" r="275" fill="none" stroke="var(--border)" strokeWidth="1" opacity="0.9" />
          <circle cx="800" cy="310" r="360" fill="none" stroke="var(--border)" strokeWidth="0.9" opacity="0.58" />
          <g className="lu-arc-sweep cd-desktop-anim" style={{ transformOrigin: '800px 310px' }}>
            <path d="M 580 310 A 220 220 0 0 1 1020 310" fill="none" stroke="var(--foreground)" strokeWidth="1.6" opacity="0.5" />
            <circle cx="1020" cy="310" r="4" fill="var(--foreground)" opacity="0.72" />
          </g>
          {METEORS.map(([x, y, len, delay], idx) => (
            <line
              key={`m-${idx}`}
              x1={x}
              y1={y}
              x2={x + len}
              y2={y + len * 0.42}
              stroke="var(--foreground)"
              strokeWidth="1.25"
              strokeLinecap="round"
              className="lu-meteor cd-desktop-anim"
              style={{ animationDelay: delay }}
            />
          ))}
          {ECLIPSE_STARS.map(([cx, cy, r], i) => (
            <circle key={`es-${i}`} cx={cx} cy={cy} r={r} fill="var(--foreground)" opacity={0.32 + (i % 4) * 0.11} />
          ))}
        </svg>
      </div>

      {/* SCENE 1 (Preview): Tilted gyroscope ellipses & perspective rays */}
      <div ref={s1Ref} data-active="false" className="lu-scene absolute inset-0" style={{ opacity: 0, visibility: 'hidden' }}>
        <svg viewBox="0 0 1600 920" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
          <g opacity="0.42">
            {[
              [800, 460, 0, 90], [800, 460, 0, 840], [800, 460, 420, 0],
              [800, 460, 1180, 0], [800, 460, 420, 920], [800, 460, 1180, 920],
              [800, 460, 1600, 90], [800, 460, 1600, 840],
            ].map(([x1, y1, x2, y2], idx) => (
              <line key={`ray-${idx}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--border)" strokeWidth="1" />
            ))}
          </g>
          <g transform="translate(800 460)">
            <g className="lu-gyro-a cd-desktop-anim">
              <ellipse cx="0" cy="0" rx="520" ry="165" fill="none" stroke="var(--foreground)" strokeWidth="1.15" opacity="0.30" />
              <circle cx="520" cy="0" r="4.5" fill="var(--foreground)" opacity="0.72" />
            </g>
            <g className="lu-gyro-b cd-desktop-anim">
              <ellipse cx="0" cy="0" rx="450" ry="130" fill="none" stroke="var(--border)" strokeWidth="1.25" opacity="0.88" />
              <circle cx="-450" cy="0" r="3.5" fill="var(--muted-foreground)" opacity="0.72" />
            </g>
          </g>
        </svg>
      </div>

      {/* SCENE 2 (Features): Concentric radar ring & connected constellation */}
      <div ref={s2Ref} data-active="false" className="lu-scene absolute inset-0" style={{ opacity: 0, visibility: 'hidden' }}>
        <svg viewBox="0 0 1600 920" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
          <circle cx="620" cy="310" r="180" fill="none" stroke="var(--border)" strokeWidth="1" opacity="0.65" />
          <circle cx="620" cy="310" r="340" fill="none" stroke="var(--border)" strokeWidth="1" opacity="0.52" />
          <circle
            cx="620"
            cy="310"
            r="220"
            fill="none"
            stroke="var(--foreground)"
            strokeWidth="1"
            className="lu-sonar-ring cd-desktop-anim"
            style={{ transformOrigin: '620px 310px' }}
          />
          {BEACON_EDGES.map(([a, b], idx) => {
            const p1 = BEACON_NODES[a];
            const p2 = BEACON_NODES[b];
            return (
              <line key={`be-${idx}`} x1={p1[0]} y1={p1[1]} x2={p2[0]} y2={p2[1]} stroke="var(--border)" strokeWidth="1.1" opacity="0.82" />
            );
          })}
          {BEACON_NODES.map(([cx, cy, r], i) => (
            <g key={`bn-${i}`}>
              <circle cx={cx} cy={cy} r={r} fill="var(--foreground)" opacity="0.65" />
              <circle cx={cx} cy={cy} r={r * 3.2} fill="none" stroke="var(--border)" strokeWidth="0.9" opacity="0.6" />
            </g>
          ))}
        </svg>
      </div>

      {/* SCENE 3 (FAQ): Diagonal planetary ring band & rising starlight */}
      <div ref={s3Ref} data-active="false" className="lu-scene absolute inset-0" style={{ opacity: 0, visibility: 'hidden' }}>
        <svg viewBox="0 0 1600 920" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
          <g transform="translate(800 500) rotate(-14)">
            <ellipse cx="0" cy="0" rx="860" ry="150" fill="none" stroke="var(--foreground)" strokeWidth="1.1" opacity="0.28" />
            <ellipse cx="0" cy="0" rx="960" ry="190" fill="none" stroke="var(--border)" strokeWidth="1.25" opacity="0.84" />
            <ellipse cx="0" cy="0" rx="1080" ry="235" fill="none" stroke="var(--border)" strokeWidth="1" strokeDasharray="10 14" opacity="0.62" />
          </g>
          {RISING_STREAMS.map(([x, y, dur, delay], idx) => (
            <g key={`rs-${idx}`} className="lu-rise-stream cd-desktop-anim" style={{ animationDuration: dur, animationDelay: delay }}>
              <line x1={x} y1={y} x2={x} y2={y + 30} stroke="var(--foreground)" strokeWidth="1.2" opacity="0.4" />
              <circle cx={x} cy={y} r="2" fill="var(--foreground)" opacity="0.6" />
            </g>
          ))}
        </svg>
      </div>

      {/* SCENE 4 (Footer Zenith): Cathedral rays rising behind elevated footer deck */}
      <div ref={s4Ref} data-active="false" className="lu-scene absolute inset-0" style={{ opacity: 0, visibility: 'hidden' }}>
        <svg viewBox="0 0 1600 920" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
          {ZENITH_SPOKES.map(([x, y], idx) => (
            <line key={`zs-${idx}`} x1="800" y1="920" x2={x} y2={y} stroke="var(--border)" strokeWidth="1" opacity="0.72" />
          ))}
          <circle cx="800" cy="920" r="220" fill="none" stroke="var(--foreground)" strokeWidth="1" opacity="0.2" />
          <circle cx="800" cy="920" r="420" fill="none" stroke="var(--border)" strokeWidth="1" opacity="0.72" />
          <circle
            cx="800"
            cy="920"
            r="590"
            fill="none"
            stroke="var(--border)"
            strokeWidth="1"
            strokeDasharray="6 12"
            className="lu-arc-sweep cd-desktop-anim"
            style={{ transformOrigin: '800px 920px' }}
          />
        </svg>
      </div>
    </div>
  );
}
