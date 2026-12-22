// The view from the hill: four paintings of one place, at dawn, noon, golden hour and night, cut
// into layers by tools/film. The clouds, water, grass and leaves are set moving here, all
// carried by the same slow wind from left to right.
import cloudShape from "../assets/film/cloud-shape.webp";
import maskA from "../assets/film/mask-a.webp";
import maskB from "../assets/film/mask-b.webp";

const files = import.meta.glob("../assets/film/{dawn,day,gold,night}*.webp", { eager: true, import: "default" });
const url = (name) => files[`../assets/film/${name}.webp`];

const W = 1672;
const H = 941;
const PACE = 0.14; // 1 is a brisk wind; this is barely a breath
const HOURS = ["dawn", "day", "gold", "night"];
// scroll position against the hour it shows; the day itself is held for a while
const DAY = [[0, 0], [0.2, 1], [0.64, 1], [0.83, 2], [1, 3]];

const VERT = `#version 300 es
in vec2 corner; out vec2 v;
void main(){ v = vec2(corner.x, 1.0 - corner.y); gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
in vec2 v; out vec4 color;
uniform sampler2D uPaintA, uPaintB, uSkyA, uSkyB, uCloudA, uCloudB, uMaskA, uMaskB, uCloudShape;
uniform float uMix, uT, uNight, uGold, uDay;
uniform vec4 uCrop; uniform vec2 uCam;
const vec2 SIZE = vec2(${W}.0, ${H}.0);

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fb(vec2 p){ return vn(p) * 0.6 + vn(p * 2.1 + 7.0) * 0.27 + vn(p * 4.3 + 3.0) * 0.13; }
// noise whose slopes slowly turn on the spot, so shapes swell and fold into one another
// instead of sliding past; returns the height and its slope
vec3 swell(vec2 p, float turn){
  vec2 i = floor(p), f = fract(p);
  vec2 w = f * f * f * (f * (f * 6.0 - 15.0) + 10.0), dw = 30.0 * f * f * (f * (f - 2.0) + 1.0);
  vec4 h = vec4(hash(i), hash(i + vec2(1, 0)), hash(i + vec2(0, 1)), hash(i + vec2(1, 1)));
  vec4 k = h * 6.2832 + turn * (0.65 + 0.7 * fract(h * 7.3));
  vec4 gx = cos(k), gy = sin(k);
  vec4 n = gx * vec4(f.x, f.x - 1.0, f.x, f.x - 1.0) + gy * vec4(f.y, f.y, f.y - 1.0, f.y - 1.0);
  float m = n.x - n.y - n.z + n.w;
  vec2 g = mix(mix(vec2(gx.x, gy.x), vec2(gx.y, gy.y), w.x), mix(vec2(gx.z, gy.z), vec2(gx.w, gy.w), w.x), w.y);
  return vec3(n.x + w.x * (n.y - n.x) + w.y * (n.z - n.x) + w.x * w.y * m,
    g + dw * (w.yx * m + vec2(n.y - n.x, n.z - n.x)));
}
vec3 paint(vec2 q){ return mix(texture(uPaintA, q).rgb, texture(uPaintB, q).rgb, uMix); }

void main(){
  vec2 at = uCrop.xy + v * uCrop.zw;
  float t = uT;

  // the camera slides a little; how far a thing slides is how near Blender says it is
  vec2 q = at;
  for (int i = 0; i < 4; i++) q = at + uCam * texture(uMaskB, q).g;
  vec2 px = q * SIZE;
  vec3 a = texture(uMaskA, q).rgb;      // land, water, grass
  float leaf = texture(uMaskB, q).r;
  a.g *= 1.0 - uNight * texture(uMaskB, q).b; // the tent stands in front of the lake

  // gusts roll in from the left; each clump of grass or leaves answers in its own time
  float gust = smoothstep(0.38, 0.82, vn(vec2(px.x * 0.0036 - t * 0.62 + px.y * 0.0016, px.y * 0.0044)));
  float campNear = length((px - vec2(1300.0, 868.0)) / vec2(230.0, 100.0));
  float held = 1.0 - uNight * smoothstep(1.15, 0.8, campNear);
  vec2 move = vec2(0.0);
  float clump = vn(px * vec2(0.055, 0.03));
  float sway = 0.35 + gust * 1.0 + 0.35 * sin(t * 2.3 - px.x * 0.013 + clump * 6.0);
  move.x -= a.b * held * sway * (2.2 + 2.6 * clump);
  move.y += a.b * held * sway * (clump - 0.4) * 1.1;
  float twig = vn(px * 0.035 + 11.0);
  move += leaf * vec2(-(0.6 + gust * 2.0 + sin(t * 1.9 - px.x * 0.011 + twig * 9.0)) * 1.7, cos(t * 1.6 - px.x * 0.013 + twig * 11.0) * 1.3);

  // the lake: a long swell, waves riding on it and ripples riding on those. Each layer bends the
  // one above, so nothing runs in straight rows, and all of it leans gently downwind
  float fall = clamp((px.y - 612.0) / 200.0, 0.0, 1.0);
  vec3 wave = vec3(0.0); float breeze = 0.0, open = 0.0, tilt = 0.0;
  if (a.g > 0.01) {
    // stretch the surface away from us, so ripples lie flat and close up toward the far shore
    float tall = 4.0 + 13.0 * fall;
    vec2 l = vec2((px.x - 1050.0) / (tall * 4.6), log(tall) * 15.4);
    vec3 n1 = swell(l * 0.31 + vec2(-t * 0.26, t * 0.03), t * 0.7);
    vec2 bent = l + n1.yz * 1.1;
    vec3 n2 = swell(bent * vec2(0.74, 0.80) + vec2(-t * 0.60, -t * 0.05) + 17.0, t * 1.1);
    bent += n2.yz * 0.42;
    vec3 n3 = swell(bent * vec2(1.65, 1.90) + vec2(-t * 1.25, t * 0.08) + 41.0, t * 1.7);
    // breaths of wind roughen some water and leave the rest a mirror
    breeze = smoothstep(-0.28, 0.42, swell(vec2(px.x * 0.0042 - t * 0.09, px.y * 0.013) + n1.yz * 0.25, t * 0.5).x);
    // the long swell only bends the reflections; shading it would draw big ovals on the lake
    vec3 crests = n2 * 0.5 * mix(0.55, 1.0, breeze) + n3 * 0.30 * mix(0.15, 1.0, breeze);
    wave = n1 * 0.5 + crests;
    tilt = crests.z * 0.95 + crests.x * 0.5 + n1.z * 0.12;
    // settle toward the banks, so the shoreline itself stays put
    vec2 r = vec2(16.0, 5.0 + 9.0 * fall) / SIZE;
    open = 0.25 * (texture(uMaskA, q + vec2(r.x, 0.0)).g + texture(uMaskA, q - vec2(r.x, 0.0)).g + texture(uMaskA, q + vec2(0.0, r.y)).g + texture(uMaskA, q - vec2(0.0, r.y)).g);
    open *= 1.0 - uNight * max(texture(uMaskB, q + vec2(0.0, r.y)).b, max(texture(uMaskB, q + vec2(r.x, 0.0)).b, texture(uMaskB, q - vec2(r.x, 0.0)).b));
    open = smoothstep(0.45, 1.0, open) * a.g;
    move += open * vec2(wave.y * (4.0 + 11.0 * fall), wave.z * (1.6 + 6.5 * fall));
  }

  // painted flames, licking upward
  vec2 f = (px - vec2(1449.0, 884.0)) / vec2(34.0, 62.0);
  float inFire = uNight * smoothstep(1.0, 0.55, abs(f.x)) * smoothstep(0.15, -0.1, f.y) * smoothstep(-1.35, -0.9, f.y);
  move += inFire * vec2((vn(vec2(px.x * 0.05, px.y * 0.055 + t * 7.5)) - 0.5) * 15.0, (vn(vec2(px.x * 0.06 + 9.0, px.y * 0.05 + t * 7.5)) - 0.35) * 17.0) * smoothstep(0.1, -0.7, f.y);

  vec2 p = q + move / SIZE;
  float land = texture(uMaskA, p).r;
  vec3 ground = paint(p);
  // a touch of sharpening, so the brushwork stays crisp on large screens
  vec2 e = vec2(1.0) / SIZE;
  vec3 soft = (paint(p + vec2(e.x, 0.0)) + paint(p - vec2(e.x, 0.0)) + paint(p + vec2(0.0, e.y)) + paint(p - vec2(0.0, e.y))) * 0.25;
  ground = max(ground + (ground - soft) * 0.45, 0.0);

  // light follows the wind over the grass, and the shadows of clouds follow it over the hills
  ground *= 1.0 + a.b * held * (gust - 0.3) * mix(0.17, 0.1, uNight);
  float shade = fb(vec2(px.x * 0.0021 - t * 0.055, px.y * 0.0052));
  ground *= 1.0 - smoothstep(0.52, 0.68, shade) * 0.17 * uDay * smoothstep(400.0, 470.0, px.y) * (1.0 - leaf * step(px.y, 380.0));
  // the near side of each wave shows the depths and the far side the sky, with a few soft sparks
  if (open > 0.0) {
    vec2 up = vec2(at.x + wave.y * 0.02, clamp((1190.0 - px.y) / 560.0, 0.0, 1.0) * 0.9);
    vec3 above = mix(texture(uSkyA, up).rgb, texture(uSkyB, up).rgb, uMix);
    ground = mix(ground, above, open * smoothstep(0.12, 0.95, tilt) * mix(0.34, 0.24, uNight));
    ground *= 1.0 - open * smoothstep(0.05, 0.9, -tilt) * 0.20;
    float spark = smoothstep(0.62, 1.05, tilt) * smoothstep(0.45, 0.95, breeze) * smoothstep(0.55, 0.8, vn(vec2(px.x * 0.11 - t * 0.8, px.y * 0.5) + wave.yz));
    ground += open * spark * mix(0.34, 0.60, uGold) * (1.0 - uNight * 0.6) * mix(vec3(0.85, 0.95, 1.0), vec3(1.0, 0.78, 0.45), uGold);
  }

  // open sky, stars, then the cloud bank drifting behind the hills
  vec2 s = at * SIZE;
  vec3 sky = mix(texture(uSkyA, vec2(at.x, at.y * ${H}.0 / 560.0)).rgb, texture(uSkyB, vec2(at.x, at.y * ${H}.0 / 560.0)).rgb, uMix);
  sky += (vn(vec2(s.x * 0.05, s.y * 0.6)) - 0.5) * 0.012;
  if (uNight > 0.01) {
    for (int k = 0; k < 2; k++) {
      float cell = k == 0 ? 19.0 : 52.0;
      vec2 g = s / cell, id = floor(g) + float(k) * 71.0; float h = hash(id);
      vec2 o = (fract(g) - 0.2 - 0.6 * vec2(hash(id + 3.1), hash(id + 8.7))) * cell;
      float big = k == 0 ? 0.55 + 0.55 * hash(id + 5.0) : 1.1 + 1.0 * hash(id + 5.0);
      float star = step(k == 0 ? 0.52 : 0.6, h) * smoothstep(big + 0.7, big * 0.3, length(o));
      sky += uNight * star * (0.45 + 0.55 * h) * (0.72 + 0.28 * sin(t * (1.5 + h * 3.0) + h * 80.0)) * vec3(0.92, 0.95, 1.0) * smoothstep(430.0, 250.0, s.y);
    }
  }
  vec2 c = s + vec2(vn(s * 0.012 + vec2(-t * 0.12, 0.0)) - 0.5, vn(s * 0.012 + vec2(-t * 0.12, 40.0)) - 0.5) * 5.0;
  c.x = mod(c.x - 560.0 - t * 4.5, 2100.0);
  vec2 cuv = c / vec2(1112.0, 520.0);
  if (cuv.x < 1.0 && cuv.y < 1.0) {
    float shape = texture(uCloudShape, cuv).r;
    sky = mix(sky, mix(texture(uCloudA, cuv).rgb, texture(uCloudB, cuv).rgb, uMix), shape);
  }
  vec3 col = mix(sky, ground, land);

  // smoke from the cottage chimney leans the same way
  vec2 m = px - vec2(1322.0, 524.0);
  if (m.y < 0.0 && m.y > -150.0) {
    float up = -m.y / 150.0;
    float x = m.x - up * up * 120.0 - (vn(vec2(up * 4.0 - t * 0.5, 3.0)) - 0.5) * 26.0 * up;
    float puff = exp(-pow(x / (3.5 + up * 20.0), 2.0)) * (0.45 + 0.75 * vn(vec2(m.x * 0.05 - t * 0.3, m.y * 0.05 + t * 0.9)));
    col = mix(col, mix(vec3(0.95, 0.94, 0.92), vec3(0.42, 0.5, 0.68), uNight), puff * 0.34 * (1.0 - up) * smoothstep(0.0, 0.05, up));
  }

  // firelight breathing over the camp, sparks, and fireflies in the long grass
  if (uNight > 0.01) {
    float breath = vn(vec2(t * 5.0, 2.0)) * 0.7 + vn(vec2(t * 11.0, 7.0)) * 0.3;
    vec2 d = (px - vec2(1449.0, 878.0)) / vec2(250.0, 120.0);
    col *= 1.0 + uNight * vec3(0.62, 0.34, 0.12) * exp(-dot(d, d) * 2.4) * (breath * 1.1 - 0.15);
    for (int i = 0; i < 9; i++) {
      float k = float(i), age = fract(t * (0.16 + 0.05 * hash(vec2(k, 1.0))) + hash(vec2(k, 2.0)));
      vec2 o = px - vec2(1449.0 + (hash(vec2(k, floor(t * 0.16 + k))) - 0.5) * 22.0 + age * age * 46.0 + sin(age * 9.0 + k) * 5.0, 850.0 - age * 130.0);
      col += uNight * vec3(1.0, 0.55, 0.18) * smoothstep(2.0, 0.4, length(o)) * (1.0 - age);
    }
    for (int i = 0; i < 15; i++) {
      float k = float(i);
      vec2 home = vec2(hash(vec2(k, 21.0)) * ${W}.0, 660.0 + hash(vec2(k, 22.0)) * 250.0);
      vec2 o = px - home - vec2(sin(t * 0.5 + k * 2.1) * 34.0, cos(t * 0.63 + k * 1.7) * 18.0);
      float lit = pow(max(0.0, sin(t * (0.9 + hash(vec2(k, 23.0))) + k * 2.4)), 2.0) * uNight * step(0.5, land) * (1.0 - a.g);
      float l = length(o);
      col += lit * (vec3(0.95, 1.0, 0.55) * smoothstep(2.4, 0.6, l) + vec3(0.45, 0.6, 0.15) * exp(-l * l / 130.0) * 0.45);
    }
  }
  // a few seeds and leaves on the wind by day
  if (uNight < 0.99) for (int i = 0; i < 9; i++) {
    float k = float(i), speed = 26.0 + 22.0 * hash(vec2(k, 31.0));
    float x = mod(hash(vec2(k, 32.0)) * 1800.0 + t * speed, 1800.0) - 60.0;
    vec2 o = px - vec2(x, 330.0 + hash(vec2(k, 33.0)) * 480.0 + x * 0.05 + sin(t * 0.8 + k * 2.0) * 26.0);
    float turn = t * (0.7 + hash(vec2(k, 34.0))) + k; o = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * o;
    float size = 2.6 + 2.4 * hash(vec2(k, 35.0));
    float on = smoothstep(1.15, 0.8, length(o / vec2(size * 1.7, size * (0.35 + 0.5 * abs(sin(t * 1.3 + k))))));
    col = mix(col, mix(vec3(0.80, 0.90, 0.42), vec3(1.0, 0.80, 0.36), uGold), on * 0.9 * (1.0 - uNight));
  }
  color = vec4(col, 1.0);
}`;

const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
const smooth = (a, b, n) => {
  const k = clamp((n - a) / (b - a));
  return k * k * (3 - 2 * k);
};
function hourAt(p) {
  let i = 0;
  while (i < DAY.length - 2 && p > DAY[i + 1][0]) i += 1;
  const [[a, x], [b, y]] = [DAY[i], DAY[i + 1]];
  return x + (y - x) * smooth(0, 1, (p - a) / (b - a));
}

export function createFilm(screen) {
  const gl = screen.getContext("webgl2", { alpha: false, antialias: false });
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!gl) {
    // no WebGL: the noon painting still makes a fine backdrop
    screen.style.background = `url(${url("day")}) 60% 60% / cover`;
    screen.style.opacity = 1;
    return { time() {}, resize() {}, dispose() {} };
  }
  let gone = false;
  const program = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
    gl.attachShader(program, s);
    gl.deleteShader(s);
  }
  gl.linkProgram(program);
  const places = {};
  const u = (name) => (places[name] ??= gl.getUniformLocation(program, name));
  const quad = gl.createBuffer();
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, "corner");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);

  let dirty = true;
  const textures = {};
  const load = async (name, src) => {
    const image = new Image();
    image.src = src;
    await image.decode();
    if (gone) return;
    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE15);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
    for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR);
    textures[name] = tex;
    dirty = true;
  };
  const wanted = {};
  const hour = (i) => (wanted[i] ??= Promise.all([load(HOURS[i], url(HOURS[i])), load(`${HOURS[i]}-sky`, url(`${HOURS[i]}-sky`)), load(`${HOURS[i]}-cloud`, url(`${HOURS[i]}-cloud`))]).catch(() => (wanted[i] = null)));
  const has = (i) => textures[HOURS[i]] && textures[`${HOURS[i]}-sky`] && textures[`${HOURS[i]}-cloud`];
  const masks = Promise.all([load("maskA", maskA), load("maskB", maskB), load("cloudShape", cloudShape)]).catch(() => {});

  let at = 0;
  let glance = 0;
  let look = 0;
  let crop = [0, 0, 1, 1];
  let raf = 0;

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const scale = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3.2e6 / (w * h)));
    screen.width = Math.round(w * scale);
    screen.height = Math.round(h * scale);
    // fill the window, leaving a margin for the camera to move in
    const zoom = Math.max((1.045 * w) / W, h / H);
    const cw = w / zoom / W;
    const ch = h / zoom / H;
    const focus = 0.5 + 0.268 * smooth(0.75, 0.3, cw); // narrow screens look at the cottage and camp
    crop = [clamp(focus - cw / 2, 0.02, 0.98 - cw), clamp(0.4 - ch * 0.4, 0, 1 - ch), cw, ch];
    dirty = true;
  }

  function draw(t) {
    if (!textures.maskA || !textures.maskB || !textures.cloudShape) return;
    const now = hourAt(at);
    let a = Math.min(2, Math.floor(now));
    let b = a + 1;
    let mix = now - a;
    if (!has(a) || !has(b)) {
      // show the nearest hour that has arrived
      const near = [0, 1, 2, 3].filter(has).sort((x, y) => Math.abs(x - now) - Math.abs(y - now))[0];
      if (near === undefined) return;
      a = near;
      b = near;
      mix = 0;
    }
    gl.viewport(0, 0, screen.width, screen.height);
    gl.useProgram(program);
    gl.bindVertexArray(vao);
    const bind = [["uPaintA", HOURS[a]], ["uPaintB", HOURS[b]], ["uSkyA", `${HOURS[a]}-sky`], ["uSkyB", `${HOURS[b]}-sky`], ["uCloudA", `${HOURS[a]}-cloud`], ["uCloudB", `${HOURS[b]}-cloud`], ["uMaskA", "maskA"], ["uMaskB", "maskB"], ["uCloudShape", "cloudShape"]];
    bind.forEach(([name, key], i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, textures[key]);
      gl.uniform1i(u(name), i);
    });
    const shown = a + (b - a) * mix;
    look += (glance - look) * 0.03;
    gl.uniform1f(u("uMix"), mix);
    gl.uniform1f(u("uT"), t);
    gl.uniform1f(u("uNight"), clamp(shown - 2));
    gl.uniform1f(u("uGold"), clamp(1 - Math.abs(shown - 2)));
    gl.uniform1f(u("uDay"), clamp(1 - Math.abs(shown - 1)));
    gl.uniform4fv(u("uCrop"), crop);
    gl.uniform2f(u("uCam"), calm ? 0 : (at - 0.5) * 0.026 + look * 0.005, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    screen.style.opacity = 1;
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (calm && !dirty) return;
    dirty = false;
    draw(calm ? 4 : (now / 1000) * PACE);
  }
  const point = (e) => {
    glance = e.clientX / window.innerWidth - 0.5;
  };
  window.addEventListener("pointermove", point, { passive: true });
  resize();
  raf = requestAnimationFrame(frame);
  // whatever hour the page opens on comes first, the rest quietly after
  const first = Math.round(hourAt(at));
  Promise.all([masks, hour(first)]).then(async () => {
    for (const i of [1, 2, 3, 0]) if (!gone) await hour(i);
  });

  return {
    time(p) {
      at = p;
      dirty = true;
      hour(Math.round(hourAt(p)));
    },
    resize,
    dispose() {
      gone = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", point);
      Object.values(textures).forEach((tex) => gl.deleteTexture(tex));
      gl.deleteBuffer(quad);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
    },
  };
}
