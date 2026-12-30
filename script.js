const $ = s => document.querySelector(s);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const noise = n => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1; // same "random" value every time

// Headings: letters rise one after another. The label keeps them whole for screen readers.
document.querySelectorAll("h1, h2").forEach(title => {
  let n = 0;
  title.setAttribute("aria-label", title.textContent);
  title.innerHTML = title.textContent.split(" ").map(word => `<span class="word" aria-hidden="true">${[...word].map(c =>
    `<span class="letter" style="animation-delay:${n++ * (title.tagName === "H1" ? 60 : 28)}ms">${c}</span>`).join("")}</span>`).join(" ");
});

// Hero cloud: the same points rearrange into five things I work with.
// Each shape maps point i of n to [x, y, isOrange], with x and y from -1 to 1.
const canvas = $("canvas"), ctx = canvas.getContext("2d"), caption = $(".cloud p");
const count = innerWidth < 821 ? 420 : 760;
const step = Math.sqrt(Math.PI / count);
const dies = [];
for (let y = -1; y <= 1; y += step) for (let x = -1; x <= 1; x += step) if (Math.hypot(x, y) < .98) dies.push([x, y]);
const layers = [3, 5, 5, 2].map((n, l, all) => Array.from({ length: n }, (_, i) => [(l / (all.length - 1) - .5) * 1.8, n > 1 ? (i / (n - 1) - .5) * (n * .36) : 0]));
const edges = layers.slice(1).flatMap((layer, l) => layer.flatMap(b => layers[l].map(a => [a, b])));
const nodes = layers.flat();
const shapes = [
  ["Wafer defect map", i => { const [x, y] = dies[i % dies.length]; return [x, y, Math.hypot(x, y) > .82 ? noise(i) < .8 : noise(i) < .04]; }],
  ["Live sensor signal", (i, t) => { const row = i % 3, x = (i / count) * 2.2 - 1.1; return [x, (row - 1) * .55 + Math.sin(x * (5 + row * 2) + t * (1.4 + row * .4)) * .2, row === 1]; }],
  ["Real and synthetic data", i => { const x = noise(i + 9) * 1.8 - .9; return [x, -x * .75 + (noise(i + 77) + noise(i + 177) - 1) * .55, i % 2 === 0]; }],
  ["Neural network", i => {
    if (i % 4 === 0) { const [x, y] = nodes[i / 4 % nodes.length], a = noise(i) * 6.28, r = Math.sqrt(noise(i + 5)) * .075; return [x + Math.cos(a) * r, y + Math.sin(a) * r, true]; }
    const [a, b] = edges[i % edges.length], p = noise(i + 31);
    return [a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p, false];
  }],
];
const strokes = [[-.45, -.5, -.95, 0], [-.95, 0, -.45, .5], [.18, -.7, -.18, .7], [.45, -.5, .95, 0], [.95, 0, .45, .5]]; // the lines of </>
shapes.push(["Clean code", i => {
  const [x1, y1, x2, y2] = strokes[i % 5], p = noise(i + 61);
  return [x1 + (x2 - x1) * p + (noise(i + 11) - .5) * .11, y1 + (y2 - y1) * p + (noise(i + 23) - .5) * .11, i % 5 === 2];
}]);
const points = Array.from({ length: count }, (_, i) => ({ x: noise(i) * 3 - 1.5, y: noise(i + 50) * 3 - 1.5, pull: 2.2 + noise(i + 7) * 3.5, phase: noise(i + 3) * 6.28 }));
let width, height, scale, shape = 0, last = 0, seen = true;
const pointer = { x: 1e4, y: 1e4 };

function resize() {
  const ratio = Math.min(devicePixelRatio, 2);
  width = canvas.clientWidth; height = canvas.clientHeight;
  canvas.width = width * ratio; canvas.height = height * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  scale = Math.min(width, height) / 2 - 12;
  if (calm) draw(0, 1e3);
}
function draw(now, dt) {
  const t = now / 1000, target = shapes[shape][1], size = Math.max(1.7, scale * step * .3);
  const blue = new Path2D(), orange = new Path2D(); // one fill per colour is much cheaper than one per dot
  ctx.clearRect(0, 0, width, height);
  points.forEach((p, i) => {
    const [x, y, hot] = target(i, t);
    const ease = 1 - Math.exp(-p.pull * dt);
    p.x += (x - p.x) * ease;
    p.y += (y - p.y) * ease;
    let px = width / 2 + (p.x + (calm ? 0 : Math.sin(t * 1.6 + p.phase) * .012)) * scale;
    let py = height / 2 + (p.y + (calm ? 0 : Math.cos(t * 1.3 + p.phase) * .012)) * scale;
    const dx = px - pointer.x, dy = py - pointer.y, d = Math.hypot(dx, dy) || 1;
    if (d < 90) { const push = (90 - d) * .55; px += dx / d * push; py += dy / d * push; }
    const path = hot ? orange : blue;
    path.moveTo(px + size, py);
    path.arc(px, py, size, 0, 6.29);
  });
  ctx.fillStyle = "#8f9cff";
  ctx.fill(blue);
  ctx.fillStyle = "#ff8a5c";
  ctx.fill(orange);
}
function frame(now) {
  if (!seen) return;
  draw(now, Math.min(.05, (now - last) / 1000));
  last = now;
  requestAnimationFrame(frame);
}
new ResizeObserver(resize).observe(canvas);
resize();
caption.textContent = shapes[0][0];
if (!calm) {
  requestAnimationFrame(frame);
  const next = () => {
    shape = (shape + 1) % shapes.length;
    caption.textContent = shapes[shape][0];
  };
  const turn = () => { if (seen && !document.hidden) next(); };
  let timer = setInterval(turn, 4500);
  canvas.addEventListener("click", () => { // burst apart, then form the next shape
    points.forEach((p, i) => { const a = noise(i + 88) * 6.28, r = .5 + noise(i + 99) * .9; p.x += Math.cos(a) * r; p.y += Math.sin(a) * r; });
    next();
    clearInterval(timer);
    timer = setInterval(turn, 4500);
  });
  new IntersectionObserver(([e]) => { // stop drawing while the hero is off screen
    const wasSeen = seen;
    seen = e.isIntersecting;
    if (seen && !wasSeen) requestAnimationFrame(frame);
  }).observe(canvas);
  canvas.addEventListener("pointermove", e => { pointer.x = e.offsetX; pointer.y = e.offsetY; });
  canvas.addEventListener("pointerleave", () => pointer.x = pointer.y = 1e4);
}

// Project drawings, on a 400 x 260 canvas. They illustrate, they are not real data.
const each = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
const rect = (x, y, w, h, c = "", style = "", r = 3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" class="${c}" style="${style}"/>`;
const wire = (n, fn, c = "") => `<polyline class="wire ${c}" pathLength="1" points="${Array.from({ length: n }, (_, i) => fn(i).join()).join(" ")}"/>`;
const time = (i, base, spread) => `--t:${(base + noise(i + 400) * spread).toFixed(2)}s;--d:-${(noise(i + 500) * 4).toFixed(2)}s;`;
const art = {
  wafer: () => each(361, i => {
    const x = i % 19 - 9, y = Math.floor(i / 19) - 9, r = Math.hypot(x, y);
    if (r > 9.5) return "";
    const bad = r > 8 ? noise(i) < .85 : noise(i) < .04;
    return rect(194 + x * 13.6, 124 + y * 13.6, 12, 12, bad ? "die" : "", `--d:${((y + 9) / 18 * 3 - .8).toFixed(2)}s`, 2);
  }) + rect(60, 0, 280, 2, "scan hot"),
  finance: () => each(6, r => each(8, c => `<text x="${c * 52}" y="${26 + r * 43}" class="hex ${r === 3 ? "hot" : ""}" style="${time(r * 8 + c, .6, 2)}">${Math.floor(noise(r * 8 + c + 1) * 255).toString(16).padStart(2, "0")}</text>`)),
  control: () => wire(2, i => [i * 400, 50], "dim") + wire(2, i => [i * 400, 210], "dim") + `<g class="flow">${wire(120, i => [i * 5, 130 + Math.sin(i / 6) * 58])}</g>`,
  maintenance: () => wire(2, i => [i * 400, 80], "dim") + wire(61, i => [i * 5, 220 - (i / 60) ** 3 * 130 + (noise(i) - .5) * 20], "draw") + wire(20, i => [300 + i * 5, 88 - i * 4], "hot draw late"),
  synthetic: () => each(70, i => {
    const x = 20 + noise(i + 3) * 360, drift = n => ((noise(i + n) - .5) * 20).toFixed(1);
    return `<circle cx="${x}" cy="${215 - x * .43 + (noise(i + 90) - .5) * 80}" r="6" class="drift ${i % 2 ? "hot" : ""}" style="${time(i, 1.6, 1.6)}--x:${drift(200)}px;--y:${drift(300)}px"/>`;
  }),
  iot: () => each(12, i => { const h = 90 + noise(i) * 160; return rect(i * 34, 256 - h, 24, h, i === 11 ? "bar hot" : "bar", time(i, .9, 1.4)); }),
  resume: () => each(3, p => each(6, l => rect(p * 138, 20 + l * 38, l ? 124 - noise(p * 6 + l) * 50 : 70, l ? 13 : 22, p === 1 ? "hot" : ""))) + `<rect x="-6" y="4" width="136" height="236" rx="8" class="wire dim sweep"/>`,
  statement: () => each(6, i => rect(0, 14 + i * 42, 110, 18, "dim") + rect(130, 14 + i * 42, 60 + noise(i + 5) * 205, 18, i === 2 ? "grow hot" : "grow", `--d:${i * .15}s`)),
  chatbot: () => rect(0, 6, 230, 50, "say", "--d:0s", 16) + rect(150, 72, 250, 50, "say hot", "--d:.7s", 16) + rect(0, 138, 170, 50, "say", "--d:1.4s", 16) + rect(200, 204, 200, 50, "say hot", "--d:2.1s", 16),
};
const playing = new IntersectionObserver(list => list.forEach(e => e.target.classList.toggle("play", e.isIntersecting)));
playing.observe($(".strip"));
document.querySelectorAll(".art").forEach(svg => {
  svg.innerHTML = art[svg.dataset.art]();
  playing.observe(svg);
});

// Project drawings tilt towards the mouse.
if (!calm) document.querySelectorAll(".card").forEach(card => {
  const svg = card.querySelector(".art");
  card.addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse") return;
    const box = card.getBoundingClientRect();
    svg.style.setProperty("--ry", ((e.clientX - box.left) / box.width - .5) * 16 + "deg");
    svg.style.setProperty("--rx", (.5 - (e.clientY - box.top) / box.height) * 12 + "deg");
  });
  card.addEventListener("pointerleave", () => { svg.style.setProperty("--rx", "0deg"); svg.style.setProperty("--ry", "0deg"); });
});

// Sections fade up the first time they appear.
const reveal = new IntersectionObserver(list => list.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add("in");
  reveal.unobserve(e.target);
}), { rootMargin: "0px 0px -8% 0px" });
document.querySelectorAll(".reveal").forEach(el => reveal.observe(el));

// On scroll: the timeline fills in, the top bar shows how far you have read, and the menu marks the section.
const timeline = $(".timeline"), bar = $(".progress");
const links = [...document.querySelectorAll("nav a")];
const jobs = [...timeline.children], sections = links.map(a => $(a.hash));
function fill() {
  // Read every position first, then change styles, so the browser lays out the page once.
  const box = timeline.getBoundingClientRect(), line = innerHeight * .6;
  const end = document.documentElement.scrollHeight - innerHeight;
  const current = scrollY >= end - 2 ? links.length - 1 : sections.findLastIndex(s => s.getBoundingClientRect().top < innerHeight * .4);
  const reached = jobs.map(li => li.offsetTop + box.top < line);
  timeline.style.setProperty("--progress", Math.min(1, Math.max(0, (line - box.top) / box.height)));
  bar.style.setProperty("--read", end > 0 ? scrollY / end : 0);
  links.forEach((a, i) => i === current ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));
  jobs.forEach((li, i) => li.classList.toggle("reached", reached[i]));
}
addEventListener("scroll", fill, { passive: true });
addEventListener("resize", fill);
fill();

// Footer: a sea of dots. Moving the mouse lifts them, clicking sends out a ripple.
const sea = $(".waves"), sctx = sea.getContext("2d"), gap = 26;
const mouse = { x: 1e4, y: 1e4 };
let ripples = [], seaSeen = false;
function drawSea(now) {
  const w = sea.clientWidth, h = sea.clientHeight, t = now / 1000;
  sctx.clearRect(0, 0, w, h);
  sctx.fillStyle = "#6f7ff5";
  sctx.beginPath();
  ripples = ripples.filter(r => now - r.start < 2500);
  for (let x = gap / 2; x < w; x += gap) for (let y = gap / 2; y < h; y += gap) {
    let lift = Math.sin(x * .012 + t) * Math.cos(y * .018 + t * .8);
    lift += 2.5 * Math.max(0, 1 - Math.hypot(x - mouse.x, y - mouse.y) / 130);
    for (const r of ripples) {
      const age = (now - r.start) / 1000, off = Math.hypot(x - r.x, y - r.y) - age * 420;
      lift += 4 * Math.exp(-off * off / 1800) * (1 - age / 2.5);
    }
    const r = Math.max(.6, 1.5 + lift * .9);
    sctx.moveTo(x + r, y - lift * 5);
    sctx.arc(x, y - lift * 5, r, 0, 6.29);
  }
  sctx.fill();
}
function seaFrame(now) {
  if (!seaSeen) return;
  drawSea(now);
  requestAnimationFrame(seaFrame);
}
new ResizeObserver(() => {
  const ratio = Math.min(devicePixelRatio, 2);
  sea.width = sea.clientWidth * ratio;
  sea.height = sea.clientHeight * ratio;
  sctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  drawSea(performance.now());
}).observe(sea);

if (!calm) {
  new IntersectionObserver(([e]) => {
    const was = seaSeen;
    seaSeen = e.isIntersecting;
    if (seaSeen && !was) requestAnimationFrame(seaFrame);
  }).observe(sea);
  sea.addEventListener("pointermove", e => { mouse.x = e.offsetX; mouse.y = e.offsetY; });
  sea.addEventListener("pointerleave", () => mouse.x = mouse.y = 1e4);
  sea.addEventListener("click", e => ripples.push({ x: e.offsetX, y: e.offsetY, start: performance.now() }));

  // A soft light follows the mouse, and letters of the name lift as it passes.
  const glow = document.createElement("div"), heading = $("h1"), letters = [...document.querySelectorAll("h1 .letter")];
  glow.className = "glow";
  glow.hidden = true;
  document.body.append(glow);
  addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse") return;
    glow.hidden = false;
    glow.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
  });
  heading.addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse") return;
    letters.forEach(l => {
      const near = Math.max(0, 1 - Math.abs(e.pageX - heading.offsetLeft - l.offsetLeft - l.offsetWidth / 2) / 170);
      l.style.transform = `translateY(${-near * 16}%) rotate(${near * -5}deg)`;
      l.style.color = near > .6 ? "var(--hot)" : "";
    });
  });
  heading.addEventListener("pointerleave", () => letters.forEach(l => l.style.transform = l.style.color = ""));

  // Buttons lean towards the mouse.
  document.querySelectorAll(".button").forEach(b => {
    b.addEventListener("pointermove", e => {
      if (e.pointerType !== "mouse") return;
      b.style.setProperty("--mx", (e.pageX - b.offsetLeft - b.offsetWidth / 2) * .08 + "px");
      b.style.setProperty("--my", (e.pageY - b.offsetTop - b.offsetHeight / 2) * .35 + "px");
    });
    b.addEventListener("pointerleave", () => { b.style.setProperty("--mx", "0px"); b.style.setProperty("--my", "0px"); });
  });

  // The technology strip speeds up and leans with fast scrolling, then settles.
  const strip = $(".strip"), slides = [...strip.children].map(d => d.getAnimations()[0]).filter(Boolean);
  let lastY = scrollY, speed = 0, settling = false;
  const settle = () => {
    speed *= .92;
    settling = Math.abs(speed) > .1;
    if (!settling) speed = 0;
    slides.forEach(a => a.playbackRate = 1 + Math.abs(speed) * .15);
    strip.style.setProperty("--lean", -speed * .5 + "deg");
    if (settling) requestAnimationFrame(settle);
  };
  addEventListener("scroll", () => {
    speed = Math.max(-40, Math.min(40, speed + (scrollY - lastY) * .12));
    lastY = scrollY;
    if (!settling) { settling = true; requestAnimationFrame(settle); }
  }, { passive: true });
}
