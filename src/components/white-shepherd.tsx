import type { WeatherScene } from "@/lib/weather-effects";

/** Lightweight vector mascot: white coat, upright ears and a bushy shepherd tail. */
export function WhiteShepherd({ scene }: { scene: WeatherScene }) {
  return (
    <svg className="weather-dog" viewBox="-54 0 240 120" fill="none">
      <ellipse cx="85" cy="110" rx="68" ry="4" fill="#000" opacity=".16" />
      {scene === "snow" && (
        <g className="dog-tracks" fill="#d5e6ee" opacity=".5">
          {[-42, -18, 6].map((x, i) => (
            <g
              key={x}
              transform={`translate(${x} ${104 + (i % 2) * 6}) rotate(90)`}
            >
              <ellipse rx="3" ry="4" />
              <circle cx="-4" cy="-4" r="1.7" />
              <circle cy="-6" r="1.7" />
              <circle cx="4" cy="-4" r="1.7" />
            </g>
          ))}
        </g>
      )}
      {scene === "rain" && (
        <g
          className="dog-splash"
          stroke="#9ac8d9"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <path d="m55 108-7-5m12 6 1-7m66 6 7-5m-14 6-1-8" />
          <ellipse cx="87" cy="111" rx="43" ry="2" />
        </g>
      )}
      <g className="dog-body">
        <g className="dog-tail">
          <path
            d="M42 61C25 57 21 41 8 38c2 11 0 20 9 29 7 8 16 11 27 9"
            fill="#e2e8eb"
            stroke="#b2c2ca"
            strokeWidth="1.2"
          />
          <path
            d="M37 67C25 63 22 53 16 49"
            stroke="#f9fcff"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </g>
        <g className="dog-leg dog-leg-far-back">
          <path
            d="m53 72 11 12-11 12 3 10h9"
            stroke="#afc0ca"
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
        <g className="dog-leg dog-leg-far-front">
          <path
            d="m113 69-2 22 13 14h7"
            stroke="#bccbd2"
            strokeWidth="7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
        <path
          d="M39 61c9-11 26-10 45-9l24-7 17 20-6 18c-18 6-25 0-40 1l-30 2c-12-4-16-16-10-25Z"
          fill="#f2f5f6"
          stroke="#bdcbd2"
          strokeWidth="1.2"
        />
        <path
          d="M44 76c18 8 34-1 48 3"
          stroke="#d8e2e7"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <g className="dog-leg dog-leg-near-back">
          <path
            d="M43 68c10-1 18 7 21 15L53 96l1 7h7q5 1 4 5H48l-3-12 9-12-14-4Z"
            fill="#f8fbfc"
            stroke="#c5d1d7"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </g>
        <g className="dog-leg dog-leg-near-front">
          <path
            d="m107 71 3 19-1 17h10"
            stroke="#f8fbfc"
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
        <path
          d="m99 53 4-18 18-9 15 26-13 30-7-3-4 9-6-10-8-2 4-9-6-3Z"
          fill="#fff"
          stroke="#c5d1d7"
          strokeWidth="1.2"
        />
        {scene === "rain" && (
          <>
            <path
              d="m43 58 48-5 10 13-7 15c-16-5-32 2-52-3Z"
              fill="#d3a54c"
              stroke="#f0ce7d"
              strokeWidth="1.4"
            />
            <path d="m47 63 43-5m-22 1-2 20" stroke="#f7dca1" strokeWidth="2" />
          </>
        )}
        <path
          d="m111 49 15 8"
          stroke="#659e92"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <circle cx="124" cy="59" r="3" fill="#e7c876" />
        <g className="dog-head">
          <path
            d="m113 31-2-26 14 17 7-19 6 28"
            fill="#f7fafb"
            stroke="#becdd5"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <path d="m115 14 2 14 6-3m10-11-3 13 5 1" fill="#d6c5c6" />
          <path
            d="M113 28c6-11 23-10 28 1l4 9 20 5-2 11-22 3-13 7-14-14-5-11Z"
            fill="#fff"
            stroke="#becdd5"
            strokeWidth="1.2"
          />
          <path d="m141 48 20 2-9 7-12-1" fill="#dfe7eb" />
          <path d="m159 42 9 2-1 6-7 1-3-4Z" fill="#263a44" />
          <path
            d="m141 54 12 1"
            stroke="#506774"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <ellipse cx="136" cy="35" rx="2.3" ry="2.6" fill="#253d4a" />
          <circle cx="136.5" cy="34" r=".7" fill="white" />
          <path d="m140 57 5 1-1 6c-3 3-5 0-4-2Z" fill="#db9eaa" />
          {scene === "walk" && (
            <g>
              <circle cx="157" cy="58" r="7" fill="#c7b96a" />
              <path d="M152 53q8 4 3 11" stroke="#fff7cb" strokeWidth="1.5" />
            </g>
          )}
        </g>
      </g>
      {scene === "winter" && (
        <g className="dog-breath" fill="#dcebf1">
          <ellipse cx="170" cy="52" rx="7" ry="3" />
          <ellipse cx="181" cy="49" rx="5" ry="2.5" />
        </g>
      )}
      {scene === "leaves" && (
        <g className="dog-leaf">
          <path d="M166 77c-14-3-17 10-10 13 10 5 15-5 10-13Z" fill="#d79840" />
          <path d="m151 94 12-13" stroke="#916436" strokeWidth="1.3" />
        </g>
      )}
    </svg>
  );
}
