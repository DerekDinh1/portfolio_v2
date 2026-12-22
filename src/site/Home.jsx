import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CONTACT } from "../data/index.js";
import { WORLDS, createField } from "./field.js";
import "./home.css";

const CARDS = [
  { title: "Professional", line: "9+ years in IT. Now with agents.", hint: "Read the profile" },
  { title: "Projects", line: "Six small apps, built after hours.", hint: "Open the canvas" },
  { title: "Personal", line: "Trails, anime, golf and a new baby.", hint: "Start the hike" },
];

let seen = false; // once opened, coming back skips straight to the three worlds

export default function Home() {
  const navigate = useNavigate();
  const canvasRef = useRef(null);
  const fieldRef = useRef(null);
  const rootRef = useRef(null);
  const [phase, setPhase] = useState(seen ? "open" : "idle");
  const [spots, setSpots] = useState([]);

  useEffect(() => {
    const field = createField(canvasRef.current);
    fieldRef.current = field;
    if (seen) field.settle();
    const place = () => setSpots(WORLDS.map((_, i) => field.anchor(i)));
    place();
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("resize", place);
      field.dispose();
    };
  }, []);

  const open = async () => {
    if (phase !== "idle") return;
    seen = true;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      fieldRef.current.settle();
      setPhase("open");
      return;
    }
    setPhase("charging");
    await document.fonts?.ready;
    setTimeout(() => {
      if (!fieldRef.current) return;
      fieldRef.current.detonate(rootRef.current.querySelectorAll("[data-shard]"));
      setPhase("open");
    }, 520);
  };

  const enter = (i) => {
    if (phase === "diving") return;
    setPhase("diving");
    fieldRef.current.dive(i);
    setTimeout(() => navigate(WORLDS[i].path), 720);
  };

  // the name is the button, and it leans toward the cursor
  const lean = (e) => {
    const b = e.currentTarget.querySelector(".home-btn");
    const r = b.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    const near = Math.abs(dx) < r.width / 2 + 90 && Math.abs(dy) < r.height / 2 + 90;
    b.style.setProperty("--mx", near ? `${dx * 0.05}px` : "0px");
    b.style.setProperty("--my", near ? `${dy * 0.1}px` : "0px");
  };

  return (
    <main className={`home is-${phase}`} ref={rootRef} onPointerMove={phase === "idle" ? lean : undefined}>
      <canvas ref={canvasRef} className="home-field" aria-hidden="true" />

      {phase === "idle" || phase === "charging" ? (
        <div className="home-front">
          <h1>
            <button type="button" className="home-btn" onClick={open} data-shard>
              <span data-shard>Derek Dinh</span>
            </button>
          </h1>
        </div>
      ) : (
        <>
          <p className="home-pick">Pick a world.</p>
          {spots.map((s, i) => (
            <button
              key={CARDS[i].title}
              type="button"
              className={`home-world w${i}`}
              style={{ left: s.x - s.r * 1.35, top: s.y - s.r * 1.3, width: s.r * 2.7, height: s.r * 2.6 }}
              onClick={() => enter(i)}
              onPointerEnter={() => fieldRef.current.setHover(i)}
              onPointerLeave={() => phase !== "diving" && fieldRef.current.setHover(-1)}
              onFocus={() => fieldRef.current.setHover(i)}
              onBlur={() => phase !== "diving" && fieldRef.current.setHover(-1)}
            >
              <span className="home-label">
                <strong>{CARDS[i].title}</strong>
                <span>{CARDS[i].line}</span>
                <em>{CARDS[i].hint} →</em>
              </span>
            </button>
          ))}
        </>
      )}

      <footer className="home-foot">
        <a href={CONTACT.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>
        <a href={CONTACT.github} target="_blank" rel="noopener noreferrer">GitHub</a>
      </footer>
    </main>
  );
}
