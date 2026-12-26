export default function Duck() {
  return (
    <svg viewBox="0 0 120 80" className="roulette-duck-svg" aria-hidden="true">
      <g stroke="#3f2a05" strokeWidth="2.5" strokeLinejoin="round">
        <path d="M8 46c-6-10-4-18 2-22 4 8 12 12 24 12 4-14 14-24 28-22 13 2 19 13 16 24-2 8-8 11-8 18 0 12-12 18-32 18S14 64 8 46z" fill="#fde047" />
        <path d="M26 50c8-6 22-5 28 2-4 10-22 11-28-2z" fill="#facc15" />
        <g className="roulette-barrel">
          <path d="M75 26h34v9H75z" fill="#94a3b8" />
          <path d="M106 23h7v15h-7z" fill="#64748b" />
        </g>
        <path d="M72 22c8-3 14 0 16 4v10c-6 4-14 3-17-1z" fill="#fb923c" />
        <circle cx="63" cy="25" r="4" fill="#111827" />
        <path d="M55 16l12 4" fill="none" strokeWidth="3.5" />
      </g>
    </svg>
  );
}
