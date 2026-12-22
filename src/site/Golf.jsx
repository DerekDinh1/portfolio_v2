import { useState } from "react";
import meadow from "../assets/film/golf.webp";

// Every shot misses. Each entry is the ball's flight and where it ends up.
const SHOTS = [
  { d: "M64 177 Q200 -60 362 56", line: "Into the trees." },
  { d: "M64 177 Q120 0 190 96", line: "Water hazard." },
  { d: "M64 177 Q260 -90 430 10", line: "Never seen again." },
  { d: "M64 177 Q110 60 176 184", line: "On the footpath. Play it as it lies." },
];

export default function Golf() {
  const [n, setN] = useState(0);
  const shot = n ? SHOTS[(n - 1) % SHOTS.length] : null;
  return (
    <div className="tr-golf">
      <svg viewBox="0 0 400 210" role="img" aria-label="A flag planted in the lakeside meadow, with a footpath and the lake in the way">
        <image href={meadow} width="400" height="210" preserveAspectRatio="xMidYMid slice" />
        <ellipse cx="349" cy="177" rx="4" ry="1.3" fill="#24381a" />
        <path d="M349 177 L334 181" stroke="#24381a" strokeWidth="1.6" opacity="0.4" />
        <line x1="349" y1="177" x2="349" y2="131" stroke="#fbf5e6" strokeWidth="1.8" />
        <path d="M350 132 Q359 129 372 136 Q360 138 350 145Z" fill="#c8472f" />
        <ellipse cx="66" cy="180" rx="5" ry="1.4" fill="#24381a" opacity="0.5" />
        {shot ? (
          <g key={n}>
            <path d={shot.d} className="tr-trace" pathLength="1" />
            <circle r="3.2" fill="#fff" stroke="#444" strokeWidth="0.5">
              <animateMotion dur="1.2s" fill="freeze" path={shot.d} calcMode="spline" keyPoints="0;1" keyTimes="0;1" keySplines="0.2 0.5 0.6 1" />
            </circle>
          </g>
        ) : (
          <circle cx="64" cy="177" r="3.2" fill="#fff" stroke="#444" strokeWidth="0.5" />
        )}
      </svg>
      <button type="button" onClick={() => setN(n + 1)}>Take a swing</button>
      <p aria-live="polite">{shot ? `${shot.line} Balls lost: ${n}.` : "Balls lost: 0, so far."}</p>
    </div>
  );
}
