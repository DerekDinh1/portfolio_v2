import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CONTACT, CONTACT_BLURB, EARLIER_EXPERIENCE, EDUCATION, EXPERIENCE, FOCUS, PROFESSIONAL_THROUGLINE, RESUME_PDF, SKILLS } from "../data/index.js";
import Dock from "./Dock.jsx";
import "./work.css";

const NAV = [["impact", "Impact"], ["case", "Case study"], ["experience", "Experience"], ["capabilities", "Capabilities"], ["contact", "Contact"]];

const RESULTS = [
  ["70%+", "of tickets now resolve automatically", "Spring Health"],
  ["500+", "Apple endpoints managed with Jamf Pro", "Valtech"],
  ["60%", "reduction in ticket resolution times", "Handshake"],
  ["95%", "uptime across managed macOS endpoints", "Handshake"],
];

const CASE = [
  ["Situation", "IT requests arrived across department platforms and company channels, with Tier 1 and Tier 2 tickets the clearest candidates for automation."],
  ["Approach", "Designed and built agentic AI with Console, ChatGPT and Claude. Wrote the runbooks and playbooks the assist bot follows, and rebuilt IT SOPs and documentation so that people and agents could both use them."],
  ["Outcome", "Over 70% of tickets now resolve automatically, and IT stays the senior escalation point for the problems that need judgment."],
];

const jump = (id) => (e) => {
  e.preventDefault();
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
};

function Role({ job, open }) {
  const [lead, ...rest] = job.points;
  return (
    <article className="wk-role">
      <p className="wk-dates">{job.when.replace(" to ", " – ")}</p>
      <div>
        <h3>{job.role}</h3>
        <p className="wk-org">{job.org}</p>
        <ul>
          <li>{lead}</li>
          {open ? rest.map((p) => <li key={p}>{p}</li>) : null}
        </ul>
        {!open && rest.length ? (
          <details>
            <summary>{rest.length} more</summary>
            <ul>{rest.map((p) => <li key={p}>{p}</li>)}</ul>
          </details>
        ) : null}
      </div>
    </article>
  );
}

export default function Work() {
  const [here, setHere] = useState("");

  // underline the section being read
  useEffect(() => {
    const seen = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && setHere(e.target.id)), { rootMargin: "-30% 0px -60% 0px" });
    ["top", ...NAV.map(([id]) => id)].forEach((id) => {
      const el = document.getElementById(id);
      if (el) seen.observe(el);
    });
    return () => seen.disconnect();
  }, []);

  return (
    <main className="world wk">
      <header className="wk-bar">
        <a href="#top" onClick={jump("top")} className="wk-name">Derek Dinh</a>
        <nav aria-label="On this page">
          {NAV.map(([id, l]) => (
            <a key={id} href={`#${id}`} onClick={jump(id)} className={here === id ? "on" : ""}>{l}</a>
          ))}
        </nav>
        <div className="wk-end">
          <Link to="/">Home</Link>
          <Link to="/projects">Projects</Link>
          <Link to="/personal">Personal</Link>
          <a className="wk-btn solid small" href={RESUME_PDF} download>Résumé (PDF)</a>
        </div>
      </header>

      <section className="wk-hero wk-wrap" id="top">
        <div>
          <p className="wk-kicker">Senior IT · Automation · AI Operations</p>
          <h1>IT operations and automation, built around the people who use them.</h1>
          <p className="wk-lede">{PROFESSIONAL_THROUGLINE}</p>
          <div className="wk-actions">
            <a className="wk-btn solid" href={RESUME_PDF} download>Download résumé</a>
            <a className="wk-btn" href={CONTACT.linkedin} target="_blank" rel="noopener noreferrer">Connect on LinkedIn</a>
          </div>
        </div>
        <aside className="wk-facts" aria-label="At a glance">
          <h2>At a glance</h2>
          <dl>
            <div><dt>Experience</dt><dd>9+ years in IT support, security and systems</dd></div>
            <div><dt>Most recent</dt><dd>{EXPERIENCE[0].role}, {EXPERIENCE[0].org}</dd></div>
            <div><dt>Seeking</dt><dd>Senior IT, automation and AI operations roles</dd></div>
            <div><dt>Education</dt><dd>BTech, Information Technology, {EDUCATION[0].school}</dd></div>
          </dl>
        </aside>
      </section>

      <section className="wk-results" id="impact" aria-label="Measured results">
        <dl className="wk-wrap">
          {RESULTS.map(([n, l, org]) => (
            <div key={l}>
              <dd>{n}</dd>
              <dt>{l}</dt>
              <span>{org}</span>
            </div>
          ))}
        </dl>
      </section>

      <section className="wk-section wk-wrap" id="case">
        <h2>Case study</h2>
        <div>
          <h3 className="wk-title">An agentic service desk at Spring Health</h3>
          <dl className="wk-case">
            {CASE.map(([h, p]) => (
              <div key={h}><dt>{h}</dt><dd>{p}</dd></div>
            ))}
          </dl>
          <figure className="wk-figure">
            <figcaption>Where tickets are resolved</figcaption>
            <div className="wk-split">
              <span style={{ flexGrow: 70 }}><b>70%+</b> resolved automatically</span>
              <span style={{ flexGrow: 30 }}><b>&lt;30%</b> handled by people</span>
            </div>
          </figure>
          <h4>What I focus on</h4>
          <ol className="wk-focus">{FOCUS.map((f) => <li key={f}>{f}</li>)}</ol>
        </div>
      </section>

      <section className="wk-section wk-wrap" id="experience">
        <h2>Experience</h2>
        <div>
          {EXPERIENCE.map((job, i) => <Role key={job.org} job={job} open={i < 2} />)}
          <h4>Earlier roles</h4>
          <table className="wk-table">
            <tbody>
              {EARLIER_EXPERIENCE.map((e) => (
                <tr key={e.role}><th scope="row">{e.role}</th><td>{e.org}</td><td>{e.when.replace(" to ", " – ")}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="wk-section wk-wrap" id="capabilities">
        <h2>Capabilities</h2>
        <div>
          {SKILLS.map((g) => (
            <div className="wk-skill" key={g.h}>
              <h3>{g.h}</h3>
              <p>{g.items.join(" · ")}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="wk-section wk-wrap">
        <h2>Education</h2>
        <div>
          {EDUCATION.map((e) => (
            <div className="wk-skill" key={e.school}>
              <h3>{e.school}<span>{e.year.replace(" to ", " – ")}</span></h3>
              <p>{e.degree}{e.minors ? `. ${e.minors}.` : ""}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="wk-contact" id="contact">
        <div className="wk-wrap">
          <h2>{CONTACT_BLURB.professional}</h2>
          <div className="wk-actions">
            <a className="wk-btn light" href={CONTACT.linkedin} target="_blank" rel="noopener noreferrer">Message me on LinkedIn</a>
            <a className="wk-btn ghost" href={RESUME_PDF} download>Download résumé</a>
          </div>
        </div>
      </footer>
      <Dock />
    </main>
  );
}
