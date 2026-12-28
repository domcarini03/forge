export function Plates() {
  return (
    <svg aria-hidden="true" className="plates" viewBox="0 0 260 200">
      <defs>
        <linearGradient id="steel" x2="0" y2="1">
          {[
            "#e5dfff",
            "#8463de",
            "#322169",
            "#120d25",
            "#6947c6",
            "#1b103e",
            "#070613",
          ].map((c, i) => (
            <stop key={c} offset={i / 6} stopColor={c} />
          ))}
        </linearGradient>
        <linearGradient id="face" x2=".75" y2="1">
          <stop stopColor="#af93ff" />
          <stop offset=".45" stopColor="#5739a6" />
          <stop offset="1" stopColor="#160e32" />
        </linearGradient>
        <g id="plate">
          <path
            d="M-24 -87H0V87H-24A56 87 0 0 1 -24 -87"
            fill="url(#steel)"
            stroke="#20133f"
          />
          <ellipse rx="56" ry="87" fill="url(#face)" stroke="#bfaaff" />
          <ellipse
            rx="49"
            ry="77"
            fill="none"
            stroke="#291b55"
            strokeWidth="4"
          />
          <ellipse rx="46" ry="73" fill="none" stroke="#beabff" opacity=".6" />
          <ellipse rx="27" ry="42" fill="url(#steel)" stroke="#9874fa" />
          <ellipse rx="23" ry="36" fill="url(#face)" />
        </g>
      </defs>
      <g transform="translate(144 104) rotate(28)">
        <rect x="-174" y="-16" width="175" height="32" fill="url(#steel)" />
        {[-67, -34, 0].map((x) => (
          <use key={x} href="#plate" x={x} />
        ))}
        <path d="M0 -22H100V22H0A14 22 0 0 1 0 -22" fill="url(#steel)" />
        {Array.from({ length: 22 }, (_, i) => (
          <ellipse
            key={i}
            cx={24 + i * 3}
            rx="14"
            ry="22"
            stroke="#100820"
            opacity=".4"
            fill="none"
          />
        ))}
        <ellipse cx="100" rx="14" ry="22" fill="url(#face)" stroke="#dccaff" />
      </g>
    </svg>
  );
}
