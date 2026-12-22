import { StrictMode, Suspense, lazy, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { titleFor } from "./data/pages.js";
import Home from "./site/Home.jsx";
import "./site/base.css";

const Work = lazy(() => import("./site/Work.jsx"));
const Lab = lazy(() => import("./site/Lab.jsx"));
const Trail = lazy(() => import("./site/Trail.jsx"));

function App() {
  const { pathname } = useLocation();
  useEffect(() => {
    document.title = titleFor(pathname);
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <Suspense fallback={null}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/professional" element={<Work />} />
        <Route path="/projects" element={<Lab />} />
        <Route path="/personal" element={<Trail />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
