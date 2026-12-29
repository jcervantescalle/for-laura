// Shared engine for the planet pages. Made with love: I love you Laura
"use strict";
const TAU = Math.PI * 2;
let seed = 11;
const R = (a = 1, b = 0) => { seed = (seed * 16807) % 2147483647; return b + seed / 2147483647 * (a - b); };
const pick = a => a[R(a.length) | 0];
const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = Math.ceil(w); c.height = Math.ceil(h); return [c, c.getContext("2d")]; };
const box = (g, x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
const oval = (g, x, y, rx, ry, col, rot = 0) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.fill(); };
const poly = (g, col, pts) => { g.fillStyle = col; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.fill(); };
const line = (g, col, w, pts) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = "round"; g.beginPath(); g.moveTo(...pts[0]); g.quadraticCurveTo(...pts[1], ...pts[2]); g.stroke(); };

// ---------- turn any painting into characters ----------
// The painting stays underneath, a little dimmer, and small bright letters sit on top of it.
// That keeps every outline smooth and round. "dim" is how bright the painting is, 0 to 1.
function ascii(src, cw, dim = .7) {
  const ch = cw * 1.5, cols = Math.ceil(src.width / cw), rows = Math.ceil(src.height / ch);
  const [ink, k] = canvas(src.width, src.height), [out, g] = canvas(src.width, src.height);
  k.font = `bold ${ch * 1.05}px Courier New, monospace`; k.textBaseline = "top";
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const c = loveAt(x, y); if (c !== " ") k.fillText(c, x * cw, y * ch); }
  k.globalCompositeOperation = "source-in"; k.drawImage(src, 0, 0);
  k.globalCompositeOperation = "source-atop"; k.fillStyle = "rgba(255,255,255,.13)"; k.fillRect(0, 0, ink.width, ink.height);
  g.drawImage(src, 0, 0);
  g.globalCompositeOperation = "source-atop"; g.fillStyle = `rgba(0,0,0,${1 - dim})`; g.fillRect(0, 0, out.width, out.height);
  g.drawImage(ink, 0, 0);
  return out;
}

// ---------- kittens ----------
//          body / shade / light        patches             eyes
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
// fur: body, shadow, highlight. patch: left and right side of the head. points: dark ears, mask, paws and tail.
const COATS = [
  { fur: ["#fbf5ec", "#b7a28c", "#ffffff"], patch: ["#e57a22", "#2c2426"], tail: "#e57a22", eye: "#2f86d8" },                     // calico
  { fur: ["#ee8a2c", "#9c4310", "#ffe9cc"], stripe: "#8f3a0c", eye: "#4a9a3a" },                                                  // orange tabby
  { fur: ["#8b909e", "#3c404c", "#f6f6fa"], stripe: "#2b2e38", eye: "#d9a520" },                                                  // silver tabby
  { fur: ["#ecd6b0", "#a07c55", "#fff4de"], points: "#4a2d22", eye: "#2f8fe8" },                                                  // siamese
  { fur: ["#35323d", "#121018", "#ffffff"], eye: "#e0b020" },                                                                     // tuxedo
  { fur: ["#fdfaf5", "#b5a89a", "#ffffff"], patch: ["#5a3320", "#5a3320"], tail: "#5a3320", eye: "#3f9fd8" },                     // white and chocolate
  { fur: ["#4a2f26", "#20120e", "#f3d9b4"], patch: ["#e8862e", "#4a2f26"], stripe: "#e8862e", tail: "#e8862e", eye: "#8fc23a" },  // tortoiseshell
];
const SUITS = [["#e9edf4", "#6f7a90", "#ffffff"], ["#f07a2a", "#96400c", "#ffc48e"], ["#3f7fd6", "#173c7c", "#a9d0ff"], ["#e25a8c", "#852349", "#ffbcd4"], ["#35a58c", "#0f5546", "#a5ecd8"]];
const dark = c => { const n = parseInt(c.slice(1), 16); return "#" + [16, 8, 0].map(b => ((n >> b & 255) * .5 | 0).toString(16).padStart(2, "0")).join(""); };
function fluff(g, x, y, rx, ry, col) {                  // long hairs round the edge
  for (let i = 0; i < (rx + ry) * 1.3; i++) {
    const a = R(TAU), px = x + Math.cos(a) * rx * .94, py = y + Math.sin(a) * ry * .94, l = R(13, 5);
    line(g, col, 2.6, [[px, py], [px + Math.cos(a) * l * .6, py + Math.sin(a) * l * .5 + 1], [px + Math.cos(a) * l, py + Math.sin(a) * l + 4]]);
  }
}
function puff(g, x, y, rx, ry, c) { ball(g, x, y, rx, ry, c[0], c[1], c[2]); fluff(g, x, y, rx, ry, c[0]); }
const leg = (g, x, y, dx, dy, c, paw) => { line(g, c[0], 30, [[x, y], [x + dx * .4, y + dy * .6], [x + dx, y + dy]]); puff(g, x + dx + 4, y + dy + 2, 19, 13, [paw, c[1], "#ffffff"]); };
const tail = (g, pts, c) => { for (let k = 0; k <= 40; k++) { const u = k / 40, v = 1 - u;
  const x = v * v * pts[0][0] + 2 * u * v * pts[1][0] + u * u * pts[2][0], y = v * v * pts[0][1] + 2 * u * v * pts[1][1] + u * u * pts[2][1];
  puff(g, x, y, 17 - u * 6, 17 - u * 6, k % 14 > 9 ? [c[1], c[1], c[0]] : c); } };
function yarn(g, x, y, r, col) {
  ball(g, x, y, r, r, col, "#6a1b4d", "#ffd9ec");
  for (let k = -2; k < 3; k++) line(g, "#ffffffcc", 3, [[x - r * .85, y + k * r * .3], [x, y + k * r * .5 - r * .6], [x + r * .85, y + k * r * .15]]);
}
function catHead(g, x, y, coat) {
  const c = coat.fur;
  for (const s of [-1, 1]) {
    poly(g, coat.points || (coat.patch ? coat.patch[(s + 1) / 2] : c[0]), [[x + s * 62, y - 22], [x + s * 56, y - 82], [x + s * 14, y - 50]]);
    poly(g, "#f7a8b8", [[x + s * 50, y - 36], [x + s * 50, y - 66], [x + s * 27, y - 48]]);
    for (let i = 0; i < 26; i++) line(g, c[2], 2, [[x + s * R(48, 28), y - R(48, 36)], [x + s * R(56, 36), y - R(62, 46)], [x + s * R(62, 40), y - R(72, 50)]]);
  }
  puff(g, x, y, 68, 56, c);
  if (coat.patch) for (const s of [-1, 1]) { const p = coat.patch[(s + 1) / 2]; oval(g, x + s * 36, y - 24, 29, 25, p, s * .5); fur(g, x + s * 36, y - 24, 29, 25, p, 110, 9); }
  if (coat.stripe) for (const k of [-19, 0, 19]) line(g, coat.stripe, 7, [[x + k, y - 52], [x + k * .8, y - 40], [x + k * .7, y - 28]]);
  if (coat.points) { ball(g, x, y + 14, 46, 36, coat.points, dark(coat.points), "#7a5140"); fur(g, x, y + 10, 56, 42, coat.points, 150, 8); }
  for (const s of [-1, 1]) puff(g, x + s * 17, y + 24, 25, 19, coat.points ? ["#6b4636", coat.points, "#8f6552"] : [c[2], c[0], "#ffffff"]);
}
function catFace(x, cx, cy, coat, shut) {               // drawn crisply on top of the characters
  for (const s of [-1, 1]) {
    const ex = cx + s * 29, ey = cy + 3;
    if (shut) line(x, "#2a1a20", 4.5, [[ex - 17, ey], [ex, ey + 13], [ex + 17, ey]]);
    else {
      oval(x, ex, ey, 19, 20, "#24161c"); oval(x, ex, ey + 1, 16, 17, coat.eye); oval(x, ex, ey, 11, 13, "#0b0810");
      oval(x, ex - 6, ey - 7, 6.5, 6.5, "#fff"); oval(x, ex + 6, ey + 7, 3, 3, "#fff");
    }
    oval(x, cx + s * 48, cy + 24, 11, 6, "rgba(255,130,160,.45)");
    for (let k = -1; k <= 1; k++) line(x, "rgba(255,255,255,.85)", 1.3, [[cx + s * 30, cy + 25 + k * 5], [cx + s * 62, cy + 20 + k * 8], [cx + s * 90, cy + 24 + k * 13]]);
  }
  oval(x, cx, cy + 20, 7, 5, "#ee6f8c");
  for (const s of [-1, 1]) line(x, "#5a2a34", 2.4, [[cx, cy + 24], [cx + s * 3, cy + 35], [cx + s * 12, cy + 30]]);
}
function bowAndBell(x, cx, cy) {
  line(x, "#ff9fc2", 9, [[cx - 40, cy + 46], [cx, cy + 64], [cx + 40, cy + 46]]);
  for (const s of [-1, 1]) poly(x, "#ff85b3", [[cx + 14, cy + 58], [cx + 14 + s * 22, cy + 45], [cx + 14 + s * 22, cy + 70]]);
  oval(x, cx - 6, cy + 68, 10, 10, "#ffcc33"); oval(x, cx - 9, cy + 64, 3, 3, "#fff6c0"); oval(x, cx - 6, cy + 72, 2.5, 2.5, "#7a5200");
}
// one picture of a kitten in a pose. Canvas is 320 x 270 and the paws touch y = 255.
function catFrame(coat, pose, n, suit, shut) {
  const [c, g] = canvas(320, 270);
  const body = suit || coat.fur, paw = suit ? "#f4f6fa" : coat.points || coat.fur[2];
  const brush = coat.points || coat.tail, tailFur = brush && !suit ? [brush, dark(brush), brush] : body;
  let hx = 160, hy = 100;
  const pack = (x, y) => { if (suit) { ball(g, x, y, 30, 42, "#9aa3b5", "#50586b", "#e8ecf4"); oval(g, x, y - 18, 6, 6, "#ff4d4d"); } };
  if (pose === "sit") {
    pack(92, 182);
    if (!suit) tail(g, [[195, 235], [285, 250], [262 + n * 16, 170 - n * 12]], tailFur);
    puff(g, 160, 190, 62, 60, body);
    for (const s of [-1, 1]) puff(g, 160 + s * 48, 222, 30, 32, body);
    if (coat.patch && !suit) for (const s of [-1, 1]) { const p = coat.patch[(1 - s) / 2]; oval(g, 160 + s * 46, 196, 24, 32, p, s * -.3); fur(g, 160 + s * 46, 196, 24, 32, p, 130, 9); }
    if (coat.stripe && !suit) for (const s of [-1, 1]) for (const k of [168, 188, 208]) line(g, coat.stripe, 8, [[160 + s * 60, k], [160 + s * 48, k + 4], [160 + s * 36, k + 1]]);
    if (!suit) { oval(g, 160, 186, 30, 42, body[2]); fluff(g, 160, 188, 24, 36, body[2]); }
    else { box(g, 142, 172, 36, 24, "#cfd5e0"); oval(g, 151, 180, 4, 4, "#e23b3b"); oval(g, 165, 180, 4, 4, "#35b06a"); line(g, "#5b6478", 3, [[147, 190], [160, 190], [173, 190]]); }
    for (const x of [138, 182]) { puff(g, x, 222, 15, 30, body); puff(g, x, 248, 20, 12, [paw, body[1], "#ffffff"]); }
  } else if (pose === "walk") {
    const step = [[18, -18], [4, -4], [-18, 18], [-4, 4]][n];
    hx = 208; hy = 112 + (n % 2) * 5;
    if (!suit) tail(g, [[82, 175], [30, 150], [44 + step[0], 62]], tailFur);
    leg(g, 100, 195, step[1], 48 - (n === 3 ? 12 : 0), [body[1], body[1]], paw); leg(g, 182, 195, step[0], 48 - (n === 1 ? 12 : 0), [body[1], body[1]], paw);
    pack(125, 135);
    puff(g, 140, 182, 78, 50, body);
    if (coat.patch && !suit) { oval(g, 118, 160, 34, 24, coat.patch[0]); fur(g, 118, 160, 34, 24, coat.patch[0], 130, 9); }
    if (coat.stripe && !suit) for (const k of [100, 124, 148]) line(g, coat.stripe, 8, [[k, 136], [k - 8, 156], [k - 4, 178]]);
    leg(g, 88, 195, step[0], 52 - (n === 1 ? 14 : 0), body, paw); leg(g, 196, 195, step[1], 52 - (n === 3 ? 14 : 0), body, paw);
  } else if (pose === "sleep") {
    hx = 196; hy = 188 + n * 2;
    pack(92, 165);
    puff(g, 145, 200 - n * 3, 102, 52 + n * 3, body);
    if (coat.patch && !suit) { oval(g, 112, 176, 40, 24, coat.patch[0]); fur(g, 112, 176, 40, 24, coat.patch[0], 150, 9); }
    if (coat.stripe && !suit) for (const k of [90, 118, 146]) line(g, coat.stripe, 9, [[k, 155], [k - 12, 175], [k - 8, 200]]);
    if (!suit) tail(g, [[55, 215], [120, 275], [225, 248]], tailFur);
  } else {                                                  // play: batting a ball of yarn
    hx = 130; hy = 112 + [0, 6, 3][n];
    pack(68, 185);
    if (!suit) tail(g, [[75, 225], [8, 215], [22 + n * 22, 130 + n * 10]], tailFur);
    puff(g, 130, 200, 68, 48, body);
    puff(g, 85, 232, 30, 22, body);
    puff(g, 110, 246, 20, 12, [paw, body[1], "#ffffff"]);
  }
  catHead(g, hx, hy, coat);
  const [f, x] = canvas(320, 270);
  x.drawImage(ascii(c, 4, .8), 0, 0);
  catFace(x, hx, hy, coat, shut || pose === "sleep");
  if (!suit && pose !== "sleep") bowAndBell(x, hx, hy);
  if (pose === "play") {
    const [p, pg] = canvas(320, 270), lift = [0, 38, 16][n];
    yarn(pg, 262 + n * 12, 226, 29, "#ff5fa2");
    line(pg, "#ff5fa2", 4, [[245, 245], [200, 268], [150, 252]]);
    line(pg, body[0], 30, [[165, 200], [200, 190 - lift], [228, 212 - lift]]);
    puff(pg, 232, 214 - lift, 20, 16, [paw, body[1], "#ffffff"]);
    x.drawImage(ascii(p, 4, .8), 0, 0);
  }
  if (suit) {
    const glass = x.createRadialGradient(hx - 30, hy - 30, 10, hx, hy - 4, 98);
    glass.addColorStop(0, "rgba(255,255,255,.22)"); glass.addColorStop(.6, "rgba(150,210,255,.03)"); glass.addColorStop(1, "rgba(150,210,255,.35)");
    oval(x, hx, hy - 4, 96, 88, glass); x.strokeStyle = "#d6ecff"; x.lineWidth = 4; x.stroke();
    line(x, "rgba(255,255,255,.9)", 7, [[hx - 74, hy - 24], [hx - 62, hy - 70], [hx - 18, hy - 82]]);
    oval(x, hx, hy + 80, 52, 10, "#e8702a");
  }
  return f;
}
function kitten(i, suit) {
  const coat = COATS[i % COATS.length], keep = seed, make = (pose, n, shut) => { seed = 100 + i * 31; return catFrame(coat, pose, n, suit && SUITS[i % SUITS.length], shut); };
  const sprite = { sit: [make("sit", 0), make("sit", 1)], blink: make("sit", 0, true), walk: [0, 1, 2, 3].map(n => make("walk", n)),
    sleep: [make("sleep", 0), make("sleep", 1)], play: [0, 1, 2].map(n => make("play", n)) };
  seed = keep + i;
  return sprite;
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
    const [f, x] = canvas(240, 270); x.drawImage(ascii(c, 4, .8), 0, 0);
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

// ---------- real recorded meows, a different voice for every cat ----------
let audio;
const clips = [];
function loadMeows() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC || audio) return;
  audio = new AC();
  for (let i = 0; i < 10; i++) fetch(`meows/meow${i}.mp3`).then(r => r.arrayBuffer())
    .then(data => audio.decodeAudioData(data, sound => clips[i] = sound, () => {})).catch(() => {});
}
function meow(v) {
  loadMeows();
  if (!audio) return;
  audio.resume();
  const sound = clips[v % 10];
  if (!sound) return;
  const src = audio.createBufferSource(), gain = audio.createGain();
  src.buffer = sound;
  src.playbackRate.value = [1, 1.12, .9, 1.2, .96][(v / 10 | 0) % 5] * (1 + (v % 3 - 1) * .03);
  gain.gain.value = .9;
  src.connect(gain).connect(audio.destination); src.start();
}
loadMeows();

// ---------- music from the official YouTube player ----------
function music(id, label, low) {
  const box = document.createElement("div");
  const sky = !low && innerHeight >= 560 ? "top:112px" : "bottom:8px";           // in the sky, so it never hides the cats
  box.style.cssText = `position:fixed;left:8px;${sky};width:200px;font:13px Georgia,serif;color:#fff;text-shadow:0 0 4px #000`;
  box.innerHTML = `<div>${label}: press play</div><iframe width="200" height="200" style="border:0;border-radius:10px" title="${label}"
    src="https://www.youtube.com/embed/${id}?autoplay=1&playsinline=1&loop=1&playlist=${id}" allow="autoplay; encrypted-media" referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
  document.body.appendChild(box);
}

// ---------- the scene: everyone roams, naps and plays ----------
// opts: scene(W,H) for the ray tracer, extra(g,W,H) for 2D details, text, who(i), title, say
function world(opts) {
  const cv = document.getElementById("c"), g = cv.getContext("2d");
  let W, H, back, folk = [], stars;
  const top = () => H * .66, bottom = () => H * .96;
  function decide(f, t) {
    const roll = R();
    if (f.person) f.state = roll < .6 ? "walk" : "sit";
    else f.state = f.state === "walk" ? (roll < .34 ? "sit" : roll < .67 ? "sleep" : "play") : "walk";
    f.until = t + (f.state === "sleep" ? R(12, 7) : f.state === "play" ? R(8, 5) : R(6, 3));
    f.tx = R(W * .92, W * .08); f.ty = R(bottom(), top());
  }
  function build() {
    seed = 11; W = innerWidth; H = innerHeight; const d = Math.min(devicePixelRatio || 1, 2);
    cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
    const cw = (W < 600 ? 4 : 5) * d, [src, s] = canvas(W * d, H * d);
    s.scale(d, d); s.imageSmoothingQuality = "high";
    if (opts.paint) opts.paint(s, W, H, d);
    else {
      const scene = opts.scene(W, H), rw = Math.ceil(Math.min(720, W * .8));
      s.drawImage(RT.render({ ...scene, balls: scene.balls.filter(b => !b.sky) }, rw, Math.round(rw * H / W)), 0, 0, W, H);
      for (const b of scene.balls) if (!b.dome) {                   // planets and yarn are painted separately, perfectly round
        const r = b.r * H * (b.air ? 1.14 : 1), sun = [scene.sun[0], scene.sun[1], .85], y = b.y * H - (b.on ? r * .9 : 0);
        s.drawImage(RT.planet(Math.min(260, r * d), b.tex, 0, b.air, sun), b.x * W - r, y - r, r * 2, r * 2);
      }
    }
    if (opts.extra) opts.extra(s, W, H);
    back = ascii(src, cw, opts.dim);
    stars = Array.from({ length: 70 }, () => [R(W), R(H * .4), R(TAU)]);
    folk = [];
    if (!opts.who) return;
    const n = W < 600 ? 7 : Math.min(13, W / 100 | 0), first = ["walk", "sleep", "play", "sit"], t = performance.now() / 1000;
    for (let i = 0; i < n; i++) {
      const sprite = opts.who(i), f = { k: i, sprite, person: !!sprite.open, said: -9, p: R(TAU), dir: R() < .5 ? -1 : 1,
        x: W * (.1 + ((i + .5) * .7549 % 1) * .8), y: top() + (bottom() - top()) * ((i + .5) * .5698 % 1), state: f0(i) };
      f.until = t + R(9, 3); f.tx = R(W * .92, W * .08); f.ty = R(bottom(), top());
      folk.push(f);
    }
    function f0(i) { return first[i % 4]; }
  }
  const size = f => Math.min(.78, Math.max(.36, Math.min(W / 1100, H / 900) + .12)) * (.62 + .55 * (f.y - top()) / (bottom() - top()));
  cv.addEventListener("click", e => {
    const f = [...folk].sort((a, b) => b.y - a.y).find(f => Math.abs(e.clientX - f.x) < 110 * size(f) && e.clientY < f.y + 8 && e.clientY > f.y - 230 * size(f));
    if (!f) return;
    const t = performance.now() / 1000;
    f.said = t; meow(f.k + (opts.voice || 0));
    if (f.state === "sleep") { f.state = "sit"; f.until = t + 4; }      // you woke them up
  });
  let last = 0;
  function frame(now) {
    const t = now / 1000, dt = Math.min(.05, t - last); last = t;
    g.drawImage(back, 0, 0, W, H);
    g.fillStyle = "#fff"; g.font = "12px monospace"; g.textAlign = "left";
    for (const [x, y, p] of stars) { g.globalAlpha = Math.max(0, Math.sin(t * 1.5 + p)); g.fillText("+", x, y); }
    g.globalAlpha = 1;
    for (const f of [...folk].sort((a, b) => a.y - b.y)) {
      if (t > f.until) decide(f, t);
      const k = size(f);
      if (f.state === "walk") {
        const dx = f.tx - f.x, dy = f.ty - f.y, far = Math.hypot(dx, dy), step = 75 * k * dt;
        if (far < 4) decide(f, t);
        else { f.x += dx / far * step; f.y += dy / far * step; if (Math.abs(dx) > 3) f.dir = dx > 0 ? 1 : -1; }
      }
      let img, lift = 0;
      if (f.person) { img = (t + f.p) % 3.7 < .16 ? f.sprite.shut : f.sprite.open; lift = f.state === "walk" ? Math.abs(Math.sin(t * 7 + f.p)) * 16 * k : Math.sin(t * 2 + f.p) * 2; }
      else if (f.state === "walk") img = f.sprite.walk[Math.floor(t * 7 + f.p) % 4];
      else if (f.state === "sleep") img = f.sprite.sleep[Math.floor(t * .9 + f.p) % 2];
      else if (f.state === "play") { img = f.sprite.play[[0, 1, 2, 0, 1, 2, 0, 0][Math.floor(t * 6 + f.p) % 8]]; lift = Math.floor(t + f.p) % 4 === 0 ? Math.abs(Math.sin(t * 9)) * 24 * k : 0; }
      else img = (t + f.p) % 3.4 < .18 ? f.sprite.blink : f.sprite.sit[Math.floor(t * 1.4 + f.p) % 2];
      const w = img.width * k, h = img.height * k;
      oval(g, f.x, f.y, w * .3, h * .05, "rgba(0,0,0,.4)");
      g.save(); g.translate(f.x, f.y - lift); g.scale(f.person ? 1 : f.dir, 1); g.drawImage(img, -w / 2, -h * .945, w, h); g.restore();
      g.font = "bold 15px Courier New, monospace"; g.textAlign = "center"; g.fillStyle = "#fff"; g.strokeStyle = "#000"; g.lineWidth = 3;
      const say = (word, x, y) => { g.strokeText(word, x, y); g.fillText(word, x, y); };
      if (f.state === "sleep" && !f.person) for (let z = 0; z < 3; z++) { const u = (t * .45 + z / 3 + f.p) % 1; g.globalAlpha = 1 - u; say("z", f.x + f.dir * (40 + u * 40) * k, f.y - (110 + u * 90) * k); }
      g.globalAlpha = 1;
      if (t - f.said < 1.5) say(["meow!", "mew?", "mrrrow~", "prrrp!", "miaou!"][f.k % 5], f.x, f.y - h * .9);
    }
    g.textAlign = "center"; g.fillStyle = "#fff"; g.shadowColor = "#000"; g.shadowBlur = 8;
    g.font = `italic ${Math.min(26, W / 17)}px Georgia, serif`; const ty = W < 600 ? 84 : 68; g.fillText(opts.title, W / 2, ty, W - 30);
    if (opts.say) { g.font = "14px Georgia, serif"; g.fillText(opts.say, W / 2, ty + 21); }
    g.shadowBlur = 0;
    requestAnimationFrame(frame);
  }
  addEventListener("resize", () => { if (Math.abs(innerWidth - W) > 20 || Math.abs(innerHeight - H) > 120) build(); });
  build(); requestAnimationFrame(frame);
}
