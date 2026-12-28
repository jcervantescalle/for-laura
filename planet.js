// Shared engine for the planet pages. Made with love: I love you Laura
"use strict";
const TAU = Math.PI * 2;
let seed = 11;
const R = (a = 1, b = 0) => { seed = (seed * 16807) % 2147483647; return b + seed / 2147483647 * (a - b); };
const pick = a => a[R(a.length) | 0];
const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = Math.ceil(w); c.height = Math.ceil(h); return [c, c.getContext("2d")]; };
const oval = (g, x, y, rx, ry, col, rot = 0) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.fill(); };
const poly = (g, col, pts) => { g.fillStyle = col; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.fill(); };
const line = (g, col, w, pts) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = "round"; g.beginPath(); g.moveTo(...pts[0]); g.quadraticCurveTo(...pts[1], ...pts[2]); g.stroke(); };

// ---------- turn any painting into characters ----------
function ascii(src, cw, text) {
  const ch = cw * 1.5, cols = Math.ceil(src.width / cw), rows = Math.ceil(src.height / ch);
  const [, s] = canvas(cols, rows);
  s.drawImage(src, 0, 0, src.width / cw, src.height / ch);
  const px = s.getImageData(0, 0, cols, rows).data;
  const [out, g] = canvas(src.width, src.height);
  g.font = `bold ${ch * 1.05}px Courier New, monospace`; g.textBaseline = "top";
  const RAMP = ".:-=+*coaxkbdOXW#%&8@";
  let n = 0;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const i = (y * cols + x) * 4, r = px[i], gr = px[i + 1], b = px[i + 2];
    if (px[i + 3] < 90) continue;
    const lum = (.3 * r + .59 * gr + .11 * b) / 255;
    g.fillStyle = `rgb(${r * .6 | 0},${gr * .6 | 0},${b * .6 | 0})`;
    g.fillRect(x * cw, y * ch, cw + .5, ch + .5);
    g.fillStyle = `rgb(${Math.min(255, r * 1.3 + 22) | 0},${Math.min(255, gr * 1.3 + 22) | 0},${Math.min(255, b * 1.3 + 22) | 0})`;
    const c = text ? text[n++ % text.length] : RAMP[Math.max(0, Math.min(RAMP.length - 1, lum * RAMP.length + R(2, -2) | 0))];
    g.fillText(c, x * cw, y * ch);
  }
  return out;
}

// ---------- cats ----------
const COATS = [
  ["#e8913a", "#a9531a", "#fbe3c0"], ["#8b8f99", "#474b57", "#e8e9ee"], ["#2c2a33", "#111016", "#f4f4f4"],
  ["#f3eee6", "#d8c9b4", "#ffffff"], ["#a67c52", "#4f3420", "#ead7bd"], ["#d9b98a", "#6b4a35", "#fff3df"],
];
function fur(g, x, y, rx, ry, col, n, len) {          // thousands of soft hairs
  for (let i = 0; i < n; i++) {
    const a = R(TAU), d = Math.sqrt(R()), px = x + Math.cos(a) * rx * d, py = y + Math.sin(a) * ry * d;
    line(g, col, 1.4, [[px, py], [px + Math.cos(a) * len * .5, py + len * .5], [px + Math.cos(a) * len, py + Math.sin(a) * len + len * .4]]);
  }
}
function ball(g, x, y, rx, ry, base, dark, light) {
  const s = g.createRadialGradient(x - rx * .35, y - ry * .45, 1, x, y, Math.max(rx, ry) * 1.15);
  s.addColorStop(0, light); s.addColorStop(.35, base); s.addColorStop(1, dark);
  oval(g, x, y, rx, ry, s); fur(g, x, y, rx, ry, base, rx * ry / 14, 8); fur(g, x, y, rx, ry, dark, rx * ry / 60, 7);
}
// suit: draws a space suit and helmet
function paintCat(i, suit) {
  const [base, dark, light] = COATS[i % COATS.length], eye = pick(["#7ee35a", "#ffc62e", "#59c8ff", "#c6e83a"]);
  const [c, g] = canvas(240, 270);
  if (suit) {
    oval(g, 66, 185, 30, 52, "#8d96a8"); oval(g, 174, 185, 30, 52, "#8d96a8");       // air tanks
    ball(g, 120, 200, 62, 58, "#dfe3ea", "#8b93a6", "#ffffff");
    for (const s of [-1, 1]) { ball(g, 120 + s * 56, 195, 19, 38, "#dfe3ea", "#8b93a6", "#fff"); ball(g, 120 + s * 30, 250, 26, 16, "#c9ced9", "#6d7486", "#fff"); }
    g.fillStyle = "#3d4558"; g.fillRect(98, 180, 44, 30);
    ["#ff4d4d", "#4dff88", "#4db8ff"].forEach((col, k) => oval(g, 108 + k * 12, 190, 4, 4, col));
    oval(g, 120, 157, 56, 12, "#e8702a");
  } else {
    ball(g, 120, 196, 62, 62, base, dark, light);
    ball(g, 72, 222, 30, 36, base, dark, light); ball(g, 168, 222, 30, 36, base, dark, light);
    oval(g, 120, 190, 30, 42, light); fur(g, 120, 190, 32, 44, light, 260, 11);
    for (const x of [96, 144]) { ball(g, x, 228, 16, 32, base, dark, light); ball(g, x, 255, 20, 12, light, base, "#fff"); }
    if (i % 3 !== 2) for (let k = 0; k < 4; k++) for (const s of [-1, 1])
      line(g, dark, 7, [[120 + s * 62, 170 + k * 18], [120 + s * 48, 170 + k * 18], [120 + s * 36, 182 + k * 18]]);
  }
  for (const s of [-1, 1]) {                                              // ears
    poly(g, base, [[120 + s * 62, 72], [120 + s * 58, 14], [120 + s * 16, 46]]);
    poly(g, "#f29bab", [[120 + s * 52, 58], [120 + s * 52, 28], [120 + s * 28, 48]]);
  }
  ball(g, 120, 96, 68, 57, base, dark, light);
  if (i % 3 !== 2) for (const k of [-18, 0, 18]) line(g, dark, 7, [[120 + k, 42], [120 + k * .8, 55], [120 + k * .7, 68]]);
  for (const s of [-1, 1]) { oval(g, 120 + s * 18, 120, 24, 18, light); fur(g, 120 + s * 20, 120, 24, 18, light, 90, 8); }
  const face = shut => {
    const [f, x] = canvas(240, 270);
    x.drawImage(ascii(c, 4), 0, 0);
    for (const s of [-1, 1]) {                                            // crisp eyes on top
      const ex = 120 + s * 29, ey = 95;
      if (shut) { line(x, "#150d10", 4, [[ex - 16, ey], [ex, ey + 9], [ex + 16, ey]]); continue; }
      oval(x, ex, ey, 18, 16, "#150d10"); oval(x, ex, ey, 15, 13.5, eye); oval(x, ex, ey, 6, 12.5, "#08060a");
      oval(x, ex - 5, ey - 5, 4, 4, "#fff"); oval(x, ex + 6, ey + 6, 2, 2, "#fff");
    }
    poly(x, "#e8647f", [[111, 111], [129, 111], [120, 121]]);
    for (const s of [-1, 1]) {
      line(x, "#3a1d22", 2.2, [[120, 121], [120 + s * 4, 134], [120 + s * 14, 127]]);
      for (let k = -1; k <= 1; k++) line(x, "rgba(255,255,255,.9)", 1.3, [[120 + s * 24, 121 + k * 6], [120 + s * 60, 112 + k * 9], [120 + s * 100, 116 + k * 15]]);
    }
    if (suit) {                                                           // glass helmet
      const glass = x.createRadialGradient(90, 60, 10, 120, 92, 96);
      glass.addColorStop(0, "rgba(255,255,255,.3)"); glass.addColorStop(.5, "rgba(150,210,255,.04)"); glass.addColorStop(1, "rgba(150,210,255,.3)");
      oval(x, 120, 90, 96, 84, glass); x.strokeStyle = "#cfe9ff"; x.lineWidth = 4; x.stroke();
      line(x, "rgba(255,255,255,.85)", 7, [[46, 72], [58, 28], [104, 14]]);
      line(x, "#cfd6e4", 3, [[180, 30], [190, 14], [204, 8]]); oval(x, 206, 8, 7, 7, "#ff5a4d");
    }
    return f;
  };
  const [t, tg] = canvas(120, 170);                                       // tail, swung separately
  if (!suit) {
    for (let k = 0; k < 70; k++) { const u = k / 69; ball(tg, 14 + Math.sin(u * 2.2) * 82, 155 - u * 135, 13 - u * 3, 13 - u * 3, k % 16 < 5 ? dark : base, dark, light); }
  }
  return { open: face(false), shut: face(true), tail: suit ? null : ascii(t, 4), w: 240, h: 270 };
}

// ---------- little blue people ----------
function paintBlue() {
  const [c, g] = canvas(240, 270), skin = pick(["#4fb8ff", "#3d8bff", "#6fd8f5", "#7aa8ff"]), robe = pick(["#ff9ad5", "#ffe27a", "#b79cff", "#8effc8"]);
  for (const s of [-1, 1]) {
    line(g, skin, 9, [[120 + s * 24, 60], [120 + s * 40, 20], [120 + s * 62, 22]]); oval(g, 120 + s * 64, 22, 13, 13, "#fff38a");
    ball(g, 120 + s * 68, 108, 20, 14, skin, "#1c4f99", "#cfeeff"); ball(g, 120 + s * 26, 250, 24, 14, skin, "#1c4f99", "#cfeeff");
    ball(g, 120 + s * 50, 194, 14, 30, skin, "#1c4f99", "#cfeeff");
  }
  poly(g, robe, [[96, 160], [144, 160], [172, 244], [68, 244]]);
  ball(g, 120, 108, 64, 60, skin, "#1c4f99", "#d6f2ff");
  const face = shut => {
    const [f, x] = canvas(240, 270); x.drawImage(ascii(c, 4), 0, 0);
    for (const s of [-1, 1]) {
      const ex = 120 + s * 27;
      if (shut) line(x, "#0a1433", 5, [[ex - 16, 108], [ex, 94], [ex + 16, 108]]);
      else { oval(x, ex, 104, 17, 21, "#0a1433"); oval(x, ex - 5, 96, 7, 8, "#fff"); oval(x, ex + 6, 114, 3, 3, "#fff"); }
      oval(x, 120 + s * 44, 132, 11, 7, "rgba(255,120,190,.75)");
    }
    line(x, "#0a1433", 4, [[104, 134], [120, 152], [136, 134]]);
    return f;
  };
  return { open: face(false), shut: face(true), tail: null, w: 240, h: 270 };
}

// ---------- every cat has its own voice ----------
let audio;
function meow(v) {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  audio = audio || new AC(); audio.resume();
  const n = v * 7919 % 97 / 97, m = v * 104729 % 89 / 89;
  const t = audio.currentTime, len = .3 + n * .85, pitch = 330 + (v * 0.618 % 1) * 560;
  const o = audio.createOscillator(), f = audio.createBiquadFilter(), gain = audio.createGain();
  o.type = v % 3 === 1 ? "square" : "sawtooth";
  o.frequency.setValueAtTime(pitch * (.75 + m * .5), t);
  o.frequency.linearRampToValueAtTime(pitch * (1.15 + n * .5), t + len * (.15 + m * .5));
  o.frequency.exponentialRampToValueAtTime(pitch * (v % 4 === 0 ? 1.4 : .65), t + len);
  f.type = "bandpass"; f.Q.value = 2 + m * 4;
  f.frequency.setValueAtTime(700 + n * 500, t); f.frequency.linearRampToValueAtTime(1600 + m * 1200, t + len * .4); f.frequency.linearRampToValueAtTime(600, t + len);
  gain.gain.setValueAtTime(.001, t); gain.gain.exponentialRampToValueAtTime(.5, t + .05 + n * .1); gain.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(f).connect(gain).connect(audio.destination); o.start(t); o.stop(t + len);
  if (v % 5 === 2 || v % 5 === 4) {                       // purring trill
    const l = audio.createOscillator(), depth = audio.createGain();
    l.frequency.value = 18 + n * 14; depth.gain.value = pitch * .08; l.connect(depth).connect(o.frequency); l.start(t); l.stop(t + len);
  }
}

// ---------- music from the official YouTube player ----------
function music(id, label) {
  const box = document.createElement("div");
  box.style.cssText = "position:fixed;left:8px;bottom:8px;width:200px;font:13px Georgia,serif;color:#fff;text-shadow:0 0 4px #000";
  box.innerHTML = `<div>${label}: press play</div><iframe width="200" height="200" style="border:0;border-radius:10px" title="${label}"
    src="https://www.youtube.com/embed/${id}?autoplay=1&playsinline=1&loop=1&playlist=${id}" allow="autoplay; encrypted-media" referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
  document.body.appendChild(box);
}

// ---------- the scene ----------
// opts: paint(g,W,H) the landscape, text for its letters, who(i) returns a sprite, title, say
function world(opts) {
  const cv = document.getElementById("c"), g = cv.getContext("2d");
  let W, H, back, folk, stars;
  function build() {
    seed = 11; W = innerWidth; H = innerHeight; const d = Math.min(devicePixelRatio || 1, 2);
    cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
    const [src, s] = canvas(W, H); opts.paint(s, W, H);
    back = ascii(src, W < 600 ? 5 : 7, opts.text);
    stars = Array.from({ length: 90 }, () => [R(W), R(H * .45), R(TAU)]);
    folk = [];
    if (opts.who) {
      const cols = W < 600 ? 3 : Math.min(7, W / 180 | 0), rows = opts.rows || [.54, .72, .93];
      rows.forEach((row, j) => {
        for (let i = 0; i < cols; i++) {
          const k = j * cols + i, scale = Math.min(W / cols / 215, H / 1000) * (.75 + j * .22) * (opts.size || 1);
          folk.push({ k, sprite: opts.who(k), scale, x: (i + .5 + (j % 2 ? .18 : -.12)) * W / cols, y: H * row + R(8, -8), p: R(TAU), said: -9 });
        }
      });
    }
  }
  cv.addEventListener("click", e => {
    const f = [...folk].reverse().find(f => Math.abs(e.clientX - f.x) < 80 * f.scale && e.clientY < f.y && e.clientY > f.y - 260 * f.scale);
    if (f) { f.said = performance.now() / 1000; meow(f.k + (opts.voice || 0)); }
  });
  function frame(now) {
    const t = now / 1000;
    g.drawImage(back, 0, 0, W, H);
    g.fillStyle = "#fff"; g.font = "12px monospace"; g.textAlign = "left";
    for (const [x, y, p] of stars) { g.globalAlpha = Math.max(0, Math.sin(t * 1.5 + p)); g.fillText("+", x, y); }
    g.globalAlpha = 1;
    for (const f of folk) {
      const s = f.sprite, w = s.w * f.scale, h = s.h * f.scale, y = f.y + Math.sin(t * 2 + f.p) * 2.5;
      oval(g, f.x, f.y - h * .03, w * .34, h * .045, "rgba(0,0,0,.45)");
      if (s.tail) {
        g.save(); g.translate(f.x + w * .22, y - h * .13); g.rotate(Math.sin(t * 1.7 + f.p) * .22);
        g.drawImage(s.tail, -14 * f.scale, -155 * f.scale, 120 * f.scale, 170 * f.scale); g.restore();
      }
      g.drawImage((t + f.p) % 3.7 < .16 ? s.shut : s.open, f.x - w / 2, y - h, w, h);
      if (t - f.said < 1.5) { g.font = "bold 15px Courier New, monospace"; g.textAlign = "center"; g.fillStyle = "#fff"; g.strokeStyle = "#000"; g.lineWidth = 3;
        const word = ["meow!", "mew?", "mrrrow~", "prrrp!", "miaou!"][f.k % 5]; g.strokeText(word, f.x, y - h); g.fillText(word, f.x, y - h); }
    }
    g.textAlign = "center"; g.fillStyle = "#fff"; g.shadowColor = "#000"; g.shadowBlur = 8;
    g.font = `italic ${Math.min(26, W / 17)}px Georgia, serif`; g.fillText(opts.title, W / 2, 68, W - 30);
    if (opts.say) { g.font = "14px Georgia, serif"; g.fillText(opts.say, W / 2, 90); }
    g.shadowBlur = 0;
    requestAnimationFrame(frame);
  }
  addEventListener("resize", () => { if (Math.abs(innerWidth - W) > 20 || Math.abs(innerHeight - H) > 120) build(); });
  build(); requestAnimationFrame(frame);
}

// ---------- landscape helpers ----------
function sky(g, W, H, stops) { const s = g.createLinearGradient(0, 0, 0, H); stops.forEach(([a, c]) => s.addColorStop(a, c)); g.fillStyle = s; g.fillRect(0, 0, W, H); }
function ridge(g, W, H, base, amp, col) {
  let pts = [base, base - amp, base - amp * .2, base - amp * .7, base];
  for (let k = 0, r = amp * .5; k < 5; k++, r *= .55) pts = pts.flatMap((p, i) => i < pts.length - 1 ? [p, (p + pts[i + 1]) / 2 + R(r, -r) / 2] : [p]);
  poly(g, col, [[0, H], ...pts.map((p, i) => [i / (pts.length - 1) * W, p * H]), [W, H]]);
}
function globe(g, x, y, r, stops) {
  const s = g.createRadialGradient(x - r * .4, y - r * .4, r * .1, x, y, r);
  stops.forEach(([a, c]) => s.addColorStop(a, c)); oval(g, x, y, r, r, s);
}
function craters(g, W, H, from, n, dark, light) {
  for (let i = 0; i < n; i++) {
    const d = R(), y = H * (from + d * (1 - from)), r = 3 + d * d * W * .05 * R(1, .2), x = R(W);
    oval(g, x, y, r, r * .36, light); oval(g, x, y + r * .08, r * .82, r * .25, dark);
  }
}
