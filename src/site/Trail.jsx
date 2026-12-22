import { useEffect, useRef, useState } from "react";
import { PERSONAL, RECOMMENDATIONS } from "../data/index.js";
import Dock from "./Dock.jsx";
import Golf from "./Golf.jsx";
import { createFilm } from "./film.js";
import "./trail.css";

function Picks({ group }) {
  const [i, setI] = useState(0);
  const item = group.items[i];
  return (
    <div className="tr-picks">
      <div role="tablist">
        {group.items.map((it, j) => (
          <button key={it.name} type="button" role="tab" aria-selected={i === j} className={i === j ? "on" : ""} onClick={() => setI(j)}>
            {it.name}
          </button>
        ))}
      </div>
      <p key={item.name}>{item.blurb}</p>
    </div>
  );
}

const by = (kind) => RECOMMENDATIONS.find((r) => r.kind.startsWith(kind));
const STOPS = [
  { time: "6:10 am", place: "Trailhead", title: "Off the clock.", body: <p>Golf, anime, games and Colorado trails. Scroll to hike: it takes about a day.</p> },
  { time: "9:30 am", place: "First switchback", title: "Trails I go back to", body: <><p>The best debugging happens above tree line.</p><Picks group={by("Trails")} /></> },
  { time: "11:45 am", place: "The meadow", title: "Golf, technically", body: <><p>Losing golf balls on purpose, apparently.</p><Golf /></> },
  { time: "2:00 pm", place: "Shade break", title: "Anime and manga", body: <><p>Always a few series behind, and at peace with it.</p><Picks group={by("Anime")} /></> },
  { time: "4:20 pm", place: "The ridge", title: "Games on rotation", body: <><p>Cozy sims to boss rushes. The backlog never really ends.</p><Picks group={by("Games")} /></> },
  { time: "7:40 pm", place: "Golden hour", title: "Worth watching", body: <><p>Ask me for a recommendation. I have several ready.</p><Picks group={by("Movies")} /></> },
  { time: "9:15 pm", place: "Camp", title: "Stories by the fire", body: <ul className="tr-facts">{PERSONAL.facts.map((f) => <li key={f}>{f}</li>)}</ul> },
];

// the elevation profile that doubles as the menu
const PROFILE = [[0, 38], [1, 30], [2, 26], [3, 18], [4, 6], [5, 17], [6, 32]].map(([i, y]) => [8 + i * 34, y]);

export default function Trail() {
  const canvas = useRef(null);
  const [stop, setStop] = useState(0);

  useEffect(() => {
    const scene = createFilm(canvas.current);
    const max = () => document.documentElement.scrollHeight - window.innerHeight;
    const target = () => (max() > 0 ? Math.min(1, Math.max(0, window.scrollY / max())) : 0);
    let shown = target();
    let raf = 0;
    // the light eases toward wherever the page has been scrolled to
    const tick = () => {
      const goal = target();
      shown = Math.abs(goal - shown) < 0.001 ? goal : shown + (goal - shown) * 0.14;
      scene.time(shown);
      setStop(Math.round(goal * (STOPS.length - 1)));
      raf = shown === goal ? 0 : requestAnimationFrame(tick);
    };
    const scroll = () => {
      raf ||= requestAnimationFrame(tick);
    };
    const resize = () => {
      scene.resize();
      scroll();
    };
    tick();
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("resize", resize);
      scene.dispose();
    };
  }, []);

  const go = (i) => window.scrollTo({ top: (i / (STOPS.length - 1)) * (document.documentElement.scrollHeight - window.innerHeight), behavior: "smooth" });

  return (
    <main className="world tr">
      <canvas ref={canvas} className="tr-scene" aria-hidden="true" />

      <nav className="tr-map" aria-label="Stops on the hike">
        <p>{STOPS[stop].place}</p>
        <svg viewBox="0 0 220 46">
          <polyline points={PROFILE.map((p) => p.join(",")).join(" ")} />
          {PROFILE.map(([x, y], i) => (
            <circle key={STOPS[i].place} cx={x} cy={y} r={stop === i ? 5 : 3} className={stop === i ? "on" : ""} />
          ))}
        </svg>
        <div>
          {STOPS.map((s, i) => (
            <button key={s.place} type="button" aria-label={s.place} aria-current={stop === i} onClick={() => go(i)} />
          ))}
        </div>
      </nav>

      {STOPS.map((s, i) => (
        <section key={s.place} className={`tr-stop${stop === i ? " here" : ""}${i % 2 ? " right" : ""}`}>
          <div className="tr-card">
            <p className="tr-time">
              <span>{s.place}</span>
              <span>{s.time}</span>
            </p>
            {i === 0 ? <h1>{s.title}</h1> : <h2>{s.title}</h2>}
            {s.body}
          </div>
        </section>
      ))}
      <Dock />
    </main>
  );
}
