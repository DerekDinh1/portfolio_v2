import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { PROJECTS } from "../data/index.js";
import Dock from "./Dock.jsx";
import "./lab.css";

const COLORS = ["#ff5c8a", "#ffb020", "#2f6bff", "#17b890", "#8b5cf6", "#ff6a3d"];
const CARD_W = 340;
const CARD_H = 392;
// hand-placed scatter, in canvas units around the centre
const SCATTER = [[-590, -250, -4], [-180, -330, 3], [250, -240, -2], [-480, 190, 3], [-60, 150, -3], [370, 210, 4]];
const TAGS = ["Claude Code", "Supabase", "Cloudflare", "React", "JavaScript"];
const uses = (p, tag) => [...p.tech, ...p.builtWith].includes(tag);

function Shot({ p }) {
  const [src, setSrc] = useState(null);
  useEffect(() => {
    let live = true;
    p.loadScreenshot?.().then((m) => live && setSrc(m.default));
    return () => {
      live = false;
    };
  }, [p]);
  if (p.loadScreenshot) return <div className="lb-shot">{src ? <img src={src} alt={`${p.name} screenshot`} draggable={false} /> : null}</div>;
  // UVoice has no screenshot: a voice turning into words
  return (
    <div className="lb-shot lb-wave" aria-hidden="true">
      {Array.from({ length: 30 }, (_, i) => (
        <i key={i} style={{ "--d": `${-(i * 137) % 1100}ms`, "--h": `${24 + ((i * 53) % 62)}%` }} />
      ))}
    </div>
  );
}

function layout(mode, w) {
  if (mode === "tidy") {
    const cols = w < 1180 ? 2 : 3;
    return PROJECTS.map((_, i) => ({
      x: ((i % cols) - (cols - 1) / 2) * (CARD_W + 28) - CARD_W / 2,
      y: (Math.floor(i / cols) - (Math.ceil(PROJECTS.length / cols) - 1) / 2) * (CARD_H + 28) - CARD_H / 2,
      r: 0,
    }));
  }
  return SCATTER.map(([x, y, r]) => ({ x: x - CARD_W / 2 + 60, y: y - CARD_H / 2 + 60, r }));
}

const fit = (mode) => {
  const w = window.innerWidth;
  const h = window.innerHeight - 232;
  const box = mode === "tidy" ? (w < 1180 ? [760, 1290] : [1110, 850]) : [1420, 920];
  return Math.min(1, Math.max(0.42, Math.min(w / box[0], h / box[1])));
};

export default function Lab() {
  const [mode, setMode] = useState("scatter");
  const [cards, setCards] = useState(() => layout("scatter", window.innerWidth).map((c, i) => ({ ...c, z: i })));
  const [view, setView] = useState(() => ({ x: 0, y: 0, k: fit("scatter") }));
  const [tag, setTag] = useState(null);
  const [small, setSmall] = useState(window.innerWidth < 760);
  const [moving, setMoving] = useState(false);
  const top = useRef(10);
  const stage = useRef(null);

  useLayoutEffect(() => {
    const on = () => setSmall(window.innerWidth < 760);
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);

  // wheel pans, pinch or ctrl+wheel zooms
  useEffect(() => {
    const el = stage.current;
    if (!el || small) return undefined;
    const wheel = (e) => {
      e.preventDefault();
      setView((v) =>
        e.ctrlKey || e.metaKey
          ? { ...v, k: Math.max(0.35, Math.min(1.5, v.k * (1 - e.deltaY * 0.01))) }
          : { ...v, x: Math.max(-800, Math.min(800, v.x - e.deltaX)), y: Math.max(-700, Math.min(700, v.y - e.deltaY)) },
      );
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, [small]);

  const drag = (e, apply) => {
    if (small || e.button !== 0 || e.target.closest("a")) return;
    e.stopPropagation();
    const el = e.currentTarget;
    const sx = e.clientX;
    const sy = e.clientY;
    el.setPointerCapture(e.pointerId);
    setMoving(true);
    const move = (ev) => apply(ev.clientX - sx, ev.clientY - sy);
    const up = () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      setMoving(false);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
  };

  const panStart = (e) => {
    const from = view;
    drag(e, (dx, dy) => setView({ ...from, x: from.x + dx, y: from.y + dy }));
  };
  const cardStart = (i) => (e) => {
    const from = cards[i];
    top.current += 1;
    const z = top.current;
    setCards((all) => all.map((c, j) => (j === i ? { ...c, z } : c)));
    drag(e, (dx, dy) => setCards((all) => all.map((c, j) => (j === i ? { ...c, x: from.x + dx / view.k, y: from.y + dy / view.k } : c))));
  };

  const arrange = (next) => {
    setMode(next);
    setCards((all) => layout(next, window.innerWidth).map((c, i) => ({ ...c, z: all[i].z })));
    setView({ x: 0, y: 0, k: fit(next) });
  };

  const linked = tag ? cards.filter((_, i) => uses(PROJECTS[i], tag)) : [];

  return (
    <main className="world lb" style={{ "--gx": `${view.x}px`, "--gy": `${view.y}px`, "--gk": view.k }}>
      <header className="lb-head">
        <h1>
          Things I <span>built</span> after hours.
        </h1>
        <p>{small ? "Six small apps. Tap one to try it." : "Drag the windows around. Scroll to pan, pinch to zoom."}</p>
      </header>

      <div className={`lb-stage${moving ? " moving" : ""}`} ref={stage} onPointerDown={panStart}>
        <div className="lb-canvas" style={small ? undefined : { transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})` }}>
          {!small && linked.length > 1 ? (
            <svg className="lb-wires" aria-hidden="true">
              <polyline points={linked.map((c) => `${c.x + CARD_W / 2},${c.y + CARD_H / 2}`).join(" ")} />
            </svg>
          ) : null}
          {PROJECTS.map((p, i) => (
            <article
              key={p.name}
              className={`lb-card${tag && !uses(p, tag) ? " off" : ""}`}
              style={{ "--c": COLORS[i], "--x": `${cards[i].x}px`, "--y": `${cards[i].y}px`, "--r": `${cards[i].r}deg`, "--i": i, zIndex: cards[i].z }}
              onPointerDown={cardStart(i)}
            >
              <header>
                <i />
                <i />
                <i />
                <b>{p.name}</b>
                <span title={p.url}>{p.url.replace(/^https:\/\//, "").replace(/^derekdinh1\./, "…").replace(/^github\.com\/DerekDinh1/, "github.com/…").replace(/\/$/, "")}</span>
              </header>
              <Shot p={p} />
              <div className="lb-body">
                <h2>{p.what}</h2>
                <p>{p.outcome}</p>
                <ul>
                  {p.tech.slice(0, 4).map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
                <a href={p.url} target="_blank" rel="noopener noreferrer">
                  {p.status === "live" ? "Try it" : "View source"} ↗
                </a>
              </div>
            </article>
          ))}
        </div>
      </div>

      <div className="lb-tools">
        <div role="group" aria-label="Highlight by tool">
          {TAGS.map((t) => (
            <button key={t} type="button" aria-pressed={tag === t} className={tag === t ? "on" : ""} onClick={() => setTag(tag === t ? null : t)}>
              {t}
            </button>
          ))}
        </div>
        {small ? null : (
          <button type="button" className="lb-arrange" onClick={() => arrange(mode === "tidy" ? "scatter" : "tidy")}>
            {mode === "tidy" ? "Make a mess" : "Tidy up"}
          </button>
        )}
      </div>
      <Dock />
    </main>
  );
}
