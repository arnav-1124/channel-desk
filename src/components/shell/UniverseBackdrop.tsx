/**
 * Ultra-lightweight celestial backdrop shared across every in-app page.
 * Zero backdrop-blur cost, zero CSS gradients, zero per-dot repaints.
 * Only one tiny slow rotation runs on desktop (paused automatically on mobile
 * and prefers-reduced-motion) so low-end laptops and phones stay at 60fps.
 */

const STARS: ReadonlyArray<[number, number, number, number]> = [
  [52, 68, 1.2, 0.44], [128, 212, 0.95, 0.34], [198, 96, 1.3, 0.48], [268, 326, 0.9, 0.30],
  [342, 148, 1.4, 0.50], [418, 52, 1.0, 0.36], [488, 274, 1.15, 0.42], [562, 122, 1.0, 0.36],
  [642, 348, 1.35, 0.46], [718, 78, 0.9, 0.32], [792, 232, 1.4, 0.50], [868, 156, 1.0, 0.38],
  [944, 310, 1.2, 0.42], [1018, 60, 1.1, 0.36], [1096, 198, 1.45, 0.52], [1174, 112, 0.95, 0.32],
  [1256, 290, 1.2, 0.44], [1338, 76, 1.3, 0.48], [1422, 224, 0.95, 0.36], [1496, 134, 1.35, 0.48],
  [82, 448, 1.25, 0.42], [174, 572, 0.95, 0.34], [254, 494, 1.35, 0.48], [348, 618, 1.05, 0.36],
  [442, 534, 1.2, 0.42], [534, 682, 0.9, 0.32], [628, 498, 1.4, 0.50], [722, 626, 1.1, 0.38],
  [818, 470, 1.25, 0.44], [912, 594, 0.95, 0.34], [1006, 444, 1.35, 0.46], [1102, 660, 1.05, 0.36],
  [1198, 520, 1.4, 0.50], [1294, 628, 0.9, 0.32], [1388, 482, 1.2, 0.42], [1482, 602, 1.1, 0.38],
  [112, 788, 1.2, 0.42], [252, 842, 0.95, 0.32], [398, 760, 1.35, 0.48], [552, 870, 1.0, 0.34],
  [712, 796, 1.25, 0.44], [876, 862, 0.9, 0.32], [1042, 748, 1.4, 0.50], [1214, 830, 1.1, 0.36],
  [1392, 774, 1.25, 0.42], [1518, 860, 1.0, 0.34],
];

const CONSTELLATION_LINES: ReadonlyArray<[number, number, number, number]> = [
  [198, 96, 342, 148],
  [342, 148, 488, 274],
  [642, 348, 792, 232],
  [1096, 198, 1256, 290],
  [1256, 290, 1422, 224],
  [254, 494, 442, 534],
  [912, 594, 1198, 520],
];

export function UniverseBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none bg-background">
      <svg
        viewBox="0 0 1600 920"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full"
      >
        {/* Static subtle coordinate dots (0 runtime CPU/GPU cost) */}
        <defs>
          <pattern id="cd-universe-dots" width="64" height="64" patternUnits="userSpaceOnUse">
            <circle cx="1.5" cy="1.5" r="0.9" fill="var(--muted-foreground)" opacity="0.24" />
          </pattern>
        </defs>
        <rect width="1600" height="920" fill="url(#cd-universe-dots)" />

        {/* Quiet horizon curve + constellation links */}
        <circle cx="880" cy="1780" r="980" fill="none" stroke="var(--border)" strokeWidth="1" opacity="0.7" />
        <circle cx="880" cy="440" r="560" fill="none" stroke="var(--border)" strokeWidth="1" opacity="0.52" />

        {CONSTELLATION_LINES.map(([x1, y1, x2, y2], i) => (
          <line key={`l-${i}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--border)" strokeWidth="0.9" opacity="0.7" />
        ))}

        {/* Static crisp starfield (zero per-dot timers or twinkle repaints) */}
        {STARS.map(([cx, cy, r, op], i) => (
          <circle key={i} cx={cx} cy={cy} r={r} fill="var(--foreground)" opacity={op} />
        ))}

        {/* Single ultra-slow desktop orbital ring */}
        <g className="cd-orbit-spin cd-desktop-anim" style={{ transformOrigin: '880px 440px' }}>
          <circle
            cx="880"
            cy="440"
            r="360"
            fill="none"
            stroke="var(--border)"
            strokeWidth="1"
            strokeDasharray="4 14"
            opacity="0.82"
          />
          <circle cx="1240" cy="440" r="3" fill="var(--foreground)" opacity="0.55" />
        </g>
      </svg>
    </div>
  );
}
