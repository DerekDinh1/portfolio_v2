import { NavLink } from "react-router-dom";

const LINKS = [
  ["/", "Home"],
  ["/professional", "Professional"],
  ["/projects", "Projects"],
  ["/personal", "Personal"],
];

export default function Dock() {
  return (
    <nav className="dock" aria-label="Sections">
      {LINKS.map(([to, label]) => (
        <NavLink key={to} to={to} end className={({ isActive }) => (isActive ? "on" : "")}>
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
