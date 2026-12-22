// The particle field. The landing page's own words become the particles; on detonation they fly
// apart in 3D and settle into three slowly turning shapes: a network globe (work), a cube
// (projects) and a mountain (personal).
export const WORLDS = [
  { id: "work", path: "/professional", color: [196, 216, 232] },
  { id: "lab", path: "/projects", color: [90, 130, 255] },
  { id: "trail", path: "/personal", color: [255, 140, 82] },
];

const rand = (a, b) => a + Math.random() * (b - a);

function shapePoint(world, i, n) {
  if (world === 0) {
    // fibonacci sphere
    const y = 1 - (i / (n - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const a = i * 2.39996;
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  }
  if (world === 1) {
    // the twelve edges of a cube, with a smaller cube inside
    const s = i % 4 === 0 ? 0.42 : 0.78;
    const e = (i >> 2) % 12;
    const t = rand(-s, s);
    const u = e % 2 ? s : -s;
    const v = e % 4 > 1 ? s : -s;
    if (e < 4) return [t, u, v];
    if (e < 8) return [u, t, v];
    return [u, v, t];
  }
  // a range: rings of contour lines rising to a peak
  if (i % 9 === 0) {
    const a = rand(0, Math.PI * 2);
    const r = Math.sqrt(Math.random()) * 0.2;
    return [0.62 + Math.cos(a) * r, -0.72 + Math.sin(a) * r, 0]; // the sun
  }
  const level = (i % 14) / 13;
  const a = rand(0, Math.PI * 2);
  const wobble = 1 + Math.sin(a * 3 + level * 4) * 0.14 + Math.sin(a * 7) * 0.05;
  const r = (1 - level * 0.95) * 1.05 * wobble;
  return [Math.cos(a) * r, 0.62 - level * 1.35, Math.sin(a) * r];
}

function textPoints(nodes, step) {
  const pts = [];
  const c = document.createElement("canvas");
  const x = c.getContext("2d", { willReadFrequently: true });
  for (const el of nodes) {
    const box = el.getBoundingClientRect();
    const st = getComputedStyle(el);
    const w = Math.ceil(box.width);
    const h = Math.ceil(box.height);
    if (!w || !h) continue;
    c.width = w;
    c.height = h;
    const k = box.width / (el.offsetWidth || box.width); // the button is squeezed when it goes off
    x.font = `${st.fontStyle} ${st.fontWeight} ${parseFloat(st.fontSize) * k}px ${st.fontFamily}`;
    x.textBaseline = "middle";
    x.textAlign = "center";
    x.fillStyle = "#fff";
    x.strokeStyle = "#fff";
    x.lineWidth = step * 1.5;
    if (el.tagName === "BUTTON") {
      x.beginPath();
      x.roundRect(step, step, w - step * 2, h - step * 2, h / 2);
      x.stroke();
    } else x.fillText(el.textContent, w / 2, h / 2);
    const d = x.getImageData(0, 0, w, h).data;
    for (let py = 0; py < h; py += step) {
      for (let px = 0; px < w; px += step) if (d[(py * w + px) * 4 + 3] > 120) pts.push([box.left + px, box.top + py]);
    }
  }
  return pts;
}

export function createField(canvas) {
  const ctx = canvas.getContext("2d");
  let vw = 0;
  let vh = 0;
  let parts = [];
  let raf = 0;
  let t = 0;
  let boom = -1; // seconds since detonation
  let hover = -1;
  let dive = -1;
  let diveT = 0;
  const mouse = { x: 0, y: 0 };
  const grow = [0, 0, 0];
  let flashes = [];
  let last = performance.now();
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    vw = window.innerWidth;
    vh = window.innerHeight;
    canvas.width = vw * dpr;
    canvas.height = vh * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // where each shape sits: side by side, or stacked on tall screens
  function anchor(i) {
    const tall = vw < vh * 0.9;
    return tall
      ? { x: vw * 0.5, y: vh * (0.22 + i * 0.27), r: Math.min(vw * 0.2, vh * 0.085) }
      : { x: vw * (0.2 + i * 0.3), y: vh * 0.47, r: Math.min(vw * 0.105, vh * 0.2) };
  }

  function build(origins) {
    const total = Math.min(5200, Math.max(2400, Math.round((vw * vh) / 320)));
    const per = Math.floor(total / 3);
    parts = [];
    for (let i = 0; i < per * 3; i += 1) {
      const world = i % 3;
      const k = Math.floor(i / 3);
      const o = origins.length ? origins[(i * 7919) % origins.length] : [vw / 2, vh / 2];
      const dx = o[0] - vw / 2;
      const dy = o[1] - vh / 2;
      const a = Math.atan2(dy, dx) + rand(-0.7, 0.7);
      const sp = rand(200, 1500);
      parts.push({
        x: o[0],
        y: o[1],
        z: 0,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        vz: rand(-900, 900),
        world,
        home: shapePoint(world, k, per),
        delay: rand(0.55, 1.25),
        size: rand(1, 2.4),
      });
    }
  }

  function detonate(nodes) {
    build(textPoints(nodes, vw < 700 ? 3 : 4));
    boom = 0;
    flashes = [0, 0.09, 0.2].map((d) => ({ d }));
  }

  // skip the explosion: shapes already formed
  function settle() {
    build([]);
    boom = 10;
    for (const p of parts) {
      const a = anchor(p.world);
      p.x = a.x + p.home[0] * a.r;
      p.y = a.y + p.home[1] * a.r;
    }
  }

  function step(dt) {
    if (!still) t += dt;
    if (boom >= 0) boom += dt;
    if (dive >= 0) diveT += dt;
    for (let i = 0; i < 3; i += 1) grow[i] += ((hover === i ? 1 : 0) - grow[i]) * Math.min(1, dt * 8);
    for (const p of parts) {
      const a = anchor(p.world);
      if (boom < p.delay) {
        // free flight
        const drag = Math.pow(0.12, dt);
        p.vx *= drag;
        p.vy *= drag;
        p.vz *= drag;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        continue;
      }
      const spin = t * (0.22 + grow[p.world] * 0.7) + p.world * 1.7;
      const tilt = -0.32 + ((mouse.y / vh - 0.5) * 0.5);
      const yaw = spin + (mouse.x / vw - 0.5) * 0.9;
      const [hx, hy, hz] = p.home;
      const x1 = hx * Math.cos(yaw) - hz * Math.sin(yaw);
      const z1 = hx * Math.sin(yaw) + hz * Math.cos(yaw);
      const y2 = hy * Math.cos(tilt) - z1 * Math.sin(tilt);
      const z2 = hy * Math.sin(tilt) + z1 * Math.cos(tilt);
      let r = a.r * (1 + grow[p.world] * 0.22);
      let cx = a.x;
      let cy = a.y;
      if (dive === p.world) {
        const k = Math.min(1, diveT / 0.75) ** 3;
        r *= 1 + k * 16;
        cx += (vw / 2 - cx) * Math.min(1, diveT * 2);
        cy += (vh / 2 - cy) * Math.min(1, diveT * 2);
      }
      const persp = 1 / (1 - z2 * 0.22);
      const tx = cx + x1 * r * persp;
      const ty = cy + y2 * r * persp;
      const pull = Math.min(1, dt * (dive >= 0 ? 14 : 2 + Math.min(6, (boom - p.delay) * 5)));
      p.x += (tx - p.x) * pull;
      p.y += (ty - p.y) * pull;
      p.z += (z2 * 300 - p.z) * pull;
    }
  }

  function draw() {
    ctx.globalCompositeOperation = "source-over";
    // a short trail while things are moving fast
    ctx.fillStyle = boom >= 0 && boom < 1.6 ? "rgba(7,7,10,0.4)" : "rgba(7,7,10,0.78)";
    ctx.fillRect(0, 0, vw, vh);
    ctx.globalCompositeOperation = "lighter";
    const whiten = boom < 0 ? 1 : Math.max(0, 1 - boom / 1.3);
    for (let w = 0; w < 3; w += 1) {
      const c = WORLDS[w].color.map((v) => Math.round(v + (255 - v) * whiten));
      const faded = dive >= 0 && dive !== w ? Math.max(0, 1 - diveT * 3) : 1;
      for (const layer of [0, 1]) {
        // two depth layers: far ones dimmer
        ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${(layer ? 0.95 : 0.42) * faded * (hover < 0 || hover === w ? 1 : 0.45)})`;
        for (const p of parts) {
          if (p.world !== w || (p.z > 0) !== !!layer) continue;
          const s = p.size * Math.max(0.4, 1 + p.z / 700) * (1 + grow[w] * 0.3);
          ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
        }
      }
    }
    if (boom >= 0 && boom < 1.2) {
      for (const f of flashes) {
        const k = (boom - f.d) / 0.8;
        if (k < 0 || k > 1) continue;
        ctx.strokeStyle = `rgba(255,255,255,${(1 - k) * 0.3})`;
        ctx.lineWidth = 0.5 + (1 - k) * 3;
        ctx.beginPath();
        ctx.arc(vw / 2, vh / 2, k * k * Math.max(vw, vh), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = `rgba(255,255,255,${Math.max(0, 0.9 - boom * 5)})`;
      ctx.fillRect(0, 0, vw, vh);
    }
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    if (!parts.length) return;
    step(dt);
    draw();
  }

  const onMove = (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  };
  resize();
  mouse.x = vw / 2;
  mouse.y = vh / 2;
  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", onMove);
  raf = requestAnimationFrame(frame);

  return {
    detonate,
    settle,
    anchor,
    setHover: (i) => {
      hover = i;
    },
    dive: (i) => {
      dive = i;
      diveT = 0;
      hover = i;
    },
    dispose() {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
    },
  };
}
