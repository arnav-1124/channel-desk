/**
 * Pure SVG architectural motion layer behind the Landing Page Hero.
 * Zero CSS gradients (100% Rule 05 theme-token compliant) — adapts crisply
 * to both sleek dark slate and clean light mode automatically.
 */
export function HeroBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden select-none">
      {/* Drifting crisp architectural dot matrix */}
      <svg className="absolute -inset-8 w-[calc(100%+4rem)] h-[calc(100%+4rem)] opacity-[0.22] dark:opacity-[0.16] cd-grid-drift">
        <defs>
          <pattern id="cd-hero-dots" width="32" height="32" patternUnits="userSpaceOnUse">
            <circle cx="1.5" cy="1.5" r="1" fill="var(--muted-foreground)" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#cd-hero-dots)" />
      </svg>

      {/* Concentric rotating hairline orbital rings + traveling slate nodes */}
      <svg
        viewBox="0 0 1200 720"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full opacity-[0.55] dark:opacity-[0.42]"
      >
        <g className="cd-orbit-spin" style={{ transformOrigin: '600px 260px' }}>
          <circle cx="600" cy="260" r="245" fill="none" stroke="var(--border)" strokeWidth="1" strokeDasharray="4 10" />
          <circle cx="845" cy="260" r="3.5" fill="var(--foreground)" opacity="0.8" />
          <circle cx="355" cy="260" r="2.5" fill="var(--muted-foreground)" opacity="0.65" />
        </g>

        <g className="cd-orbit-spin-rev" style={{ transformOrigin: '600px 260px' }}>
          <circle cx="600" cy="260" r="385" fill="none" stroke="var(--border)" strokeWidth="1" opacity="0.7" />
          <circle cx="600" cy="-125" r="3" fill="var(--muted-foreground)" opacity="0.75" />
          <circle cx="985" cy="260" r="4" fill="var(--foreground)" opacity="0.7" />
          <circle cx="215" cy="260" r="2.5" fill="var(--muted-foreground)" opacity="0.55" />
        </g>

        {/* Subtle geometric architectural circuit traces with traveling light pulses */}
        <path
          d="M 0 180 L 210 180 L 260 230 L 390 230"
          fill="none"
          stroke="var(--border)"
          strokeWidth="1"
        />
        <path
          d="M 0 180 L 210 180 L 260 230 L 390 230"
          fill="none"
          stroke="var(--foreground)"
          strokeWidth="1.5"
          className="cd-pulse-trace"
        />

        <path
          d="M 1200 180 L 990 180 L 940 230 L 810 230"
          fill="none"
          stroke="var(--border)"
          strokeWidth="1"
        />
        <path
          d="M 1200 180 L 990 180 L 940 230 L 810 230"
          fill="none"
          stroke="var(--foreground)"
          strokeWidth="1.5"
          className="cd-pulse-trace-delay"
        />

        <path
          d="M 0 430 L 170 430 L 220 380 L 340 380"
          fill="none"
          stroke="var(--border)"
          strokeWidth="1"
          opacity="0.65"
        />
        <path
          d="M 1200 430 L 1030 430 L 980 380 L 860 380"
          fill="none"
          stroke="var(--border)"
          strokeWidth="1"
          opacity="0.65"
        />

        {/* Crisp corner drafting crosshairs */}
        {[
          [110, 96],
          [1090, 96],
          [140, 520],
          [1060, 520],
        ].map(([x, y]) => (
          <g key={`${x}-${y}`} opacity="0.5">
            <line x1={x - 7} y1={y} x2={x + 7} y2={y} stroke="var(--muted-foreground)" strokeWidth="1" />
            <line x1={x} y1={y - 7} x2={x} y2={y + 7} stroke="var(--muted-foreground)" strokeWidth="1" />
          </g>
        ))}
      </svg>

      {/* Subtle floating monochrome edge chips (desktop only) */}
      <div className="hidden lg:flex absolute top-28 left-10 xl:left-20 px-2.5 py-1 rounded-md border border-border bg-card/85 text-[0.625rem] font-mono text-muted-foreground items-center gap-1.5 cd-float-slow">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
        Live 2-Way Sync
      </div>
      <div
        className="hidden lg:flex absolute top-44 right-10 xl:right-20 px-2.5 py-1 rounded-md border border-border bg-card/85 text-[0.625rem] font-mono text-muted-foreground items-center gap-1.5 cd-float-slow"
        style={{ animationDelay: '1.6s' }}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-foreground" />
        32 Free Tools
      </div>
      <div
        className="hidden xl:flex absolute top-[340px] left-14 px-2.5 py-1 rounded-md border border-border bg-card/85 text-[0.625rem] font-mono text-muted-foreground items-center gap-1.5 cd-float-slow"
        style={{ animationDelay: '0.8s' }}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
        Zero Ads · $0/mo
      </div>
    </div>
  );
}
