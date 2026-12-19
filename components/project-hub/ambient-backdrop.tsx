export function AmbientProjectBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden opacity-75 dark:opacity-20"
    >
      <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[var(--cg-primary)]/10 blur-3xl" />
      <div className="absolute -left-24 top-64 h-64 w-64 rounded-full bg-[var(--cg-accent)]/15 blur-2xl" />
      <svg
        className="absolute right-0 top-0 h-[360px] w-full max-w-[440px] opacity-65"
        viewBox="0 0 393 380"
        fill="none"
        preserveAspectRatio="xMidYMin slice"
      >
        <defs>
          <linearGradient id="cg-hub-top" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#D1FAE5" stopOpacity="0.75" />
          </linearGradient>
          <linearGradient id="cg-hub-left" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#A7F3D0" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#6EE7B7" stopOpacity="0.42" />
          </linearGradient>
          <linearGradient id="cg-hub-right" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#34D399" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#059669" stopOpacity="0.34" />
          </linearGradient>
          <radialGradient id="cg-hub-sphere" cx="32%" cy="28%" r="68%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
            <stop offset="35%" stopColor="#A7F3D0" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#10B981" stopOpacity="0.3" />
          </radialGradient>
        </defs>
        <g transform="translate(302, 22)">
          <polygon
            points="46,0 92,24 46,48 0,24"
            fill="url(#cg-hub-top)"
            stroke="#FFFFFF"
            strokeOpacity="0.85"
            strokeWidth="1"
          />
          <polygon points="0,24 46,48 46,100 0,76" fill="url(#cg-hub-left)" />
          <polygon points="92,24 46,48 46,100 92,76" fill="url(#cg-hub-right)" />
        </g>
        <circle cx="8" cy="230" r="30" fill="url(#cg-hub-sphere)" />
        <circle cx="272" cy="48" r="10" fill="url(#cg-hub-sphere)" />
      </svg>
    </div>
  );
}
