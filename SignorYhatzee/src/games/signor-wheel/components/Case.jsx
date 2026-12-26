// La cassa chiusa, e come si apre: scattano i ganci, il coperchio si alza, esce la luce
export default function Case() {
  return (
    <svg className="wheel-case" viewBox="0 0 200 150" aria-hidden="true">
      <defs>
        <linearGradient id="wheel-case-front" x2="0" y2="1"><stop stopColor="#565f73" /><stop offset="1" stopColor="#2b303c" /></linearGradient>
        <linearGradient id="wheel-case-top" x2="0" y2="1"><stop stopColor="#7d879e" /><stop offset="1" stopColor="#5a6479" /></linearGradient>
        <linearGradient id="wheel-case-light" y1="1" x2="0" y2="0"><stop stopColor="#ffe9a8" /><stop offset="1" stopColor="#ffc94d" stopOpacity="0" /></linearGradient>
      </defs>
      <ellipse cx="100" cy="139" rx="86" ry="8" fill="#000" opacity=".45" />
      {/* L'interno, che si vede quando il coperchio è alzato */}
      <path d="M34 48h132l14 24H20z" fill="#0c0e13" />
      <path className="wheel-case-light" d="M24 71L-10 -30h220L176 71z" fill="url(#wheel-case-light)" />
      <g stroke="#14171e" strokeWidth="2" strokeLinejoin="round">
        <path d="M20 72h160l-6 64H26z" fill="url(#wheel-case-front)" />
        <path d="M44 72l3 64M156 72l-3 64" fill="none" />
        <path d="M66 88h68v34H66z" fill="#191c24" />
        <path d="M22 92h22M24 114h22M156 92h22M154 114h22" fill="none" stroke="#c084fc" strokeWidth="4" />
      </g>
      <text x="100" y="112" textAnchor="middle" fontSize="20" fontWeight="900" fill="#ffc94d">SC ★</text>
      <g className="wheel-case-lid" stroke="#14171e" strokeWidth="2" strokeLinejoin="round">
        <path d="M34 44h132l16 22H18z" fill="url(#wheel-case-top)" />
        <path d="M58 44l-9 22M142 44l9 22" fill="none" />
        <path d="M18 66h164v12H18z" fill="#8b5cf6" />
      </g>
      <g className="wheel-case-latches" fill="#d7dce6" stroke="#14171e" strokeWidth="2">
        <rect x="50" y="68" width="16" height="17" rx="2" />
        <rect x="134" y="68" width="16" height="17" rx="2" />
      </g>
    </svg>
  );
}
