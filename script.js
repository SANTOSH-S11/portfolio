const $ = s => document.querySelector(s);

// Panel drawings. Each returns SVG shapes for a 400 x 400 canvas. They illustrate, they are not real data.
const noise = n => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;
const each = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
const rect = (x, y, w, h, c = "", r = 3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" class="${c}"/>`;
const dot = (x, y, r, c = "") => `<circle cx="${x}" cy="${y}" r="${r}" class="${c}"/>`;
const text = (x, y, t, c = "") => `<text x="${x}" y="${y}" class="${c}">${t}</text>`;
const wire = (n, fn, c = "") => `<polyline class="wire ${c}" points="${Array.from({ length: n }, (_, i) => fn(i).join()).join(" ")}"/>`;

function wafer() {
  return each(361, i => {
    const x = i % 19 - 9, y = Math.floor(i / 19) - 9, r = Math.hypot(x, y);
    if (r > 9.5) return "";
    const bad = r > 8 ? noise(i) < .85 : noise(i) < .04;
    return rect(191 + x * 20, 191 + y * 20, 18, 18, bad ? "hot" : "", 2);
  });
}

const show = {
  wafer: [wafer, "Semiconductor defect detection", "Wafer maps and sensor data go in. Defect patterns and pass or fail results come out."],
  finance: [() => each(9, r => each(8, c => text(c * 52, 34 + r * 42, Math.floor(noise(r * 8 + c + 1) * 255).toString(16).padStart(2, "0"), r === 4 ? "hot" : c % 3 ? "" : "dim"))),
    "Homomorphic encrypted personal finance", "Transactions go in, values get encrypted, and analysis comes out."],
  control: [() => wire(2, i => [i * 400, 120], "dim") + wire(2, i => [i * 400, 280], "dim") + wire(81, i => [i * 5, 200 + Math.sin(i / 6) * 62 + (noise(i) - .5) * 14]) + dot(388, 246, 10, "hot"),
    "Embedded process control module", "Process readings go in, models run on a Raspberry Pi, and equipment control comes out."],
  maintenance: [() => wire(2, i => [i * 400, 130], "dim") + wire(61, i => [i * 5, 330 - (i / 60) ** 3 * 190 + (noise(i) - .5) * 26]) + wire(20, i => [300 + i * 5, 140 - i * 5], "hot"),
    "Predictive maintenance engine", "Machine sensor data goes in. A forecast of tool failures comes out."],
  synthetic: [() => each(70, i => {
    const x = 30 + noise(i + 3) * 340, y = 360 - x * .8 + (noise(i + 90) - .5) * 130;
    const drift = n => ((noise(i + n) - .5) * 22).toFixed(1); // each dot wanders its own way
    return `<circle cx="${x}" cy="${y}" r="7" class="drift ${i % 2 ? "hot" : ""}" style="--x:${drift(200)}px;--y:${drift(300)}px;animation-duration:${(1.6 + noise(i + 400) * 1.6).toFixed(2)}s;animation-delay:-${(noise(i + 500) * 3).toFixed(2)}s"/>`;
  }), "Synthetic data framework", "White points are source data. Orange points are generated to follow the same shape."],
  iot: [() => each(12, i => { const h = 90 + Math.sin(i / 2) * 60 + noise(i) * 110; return rect(i * 34, 370 - h, 24, h, i === 11 ? "hot" : ""); }),
    "Smart IoT sensor prototype", "Environment readings go from an Arduino to a visual dashboard."],
  resume: [() => each(3, p => each(6, l => rect(p * 138, 90 + l * 40, l ? 124 - noise(p * 6 + l) * 50 : 70, l ? 14 : 24, p === 1 ? "hot" : ""))),
    "Automated resume screening", "Resumes go in, language processing reads them, and screened candidates come out."],
  statement: [() => each(8, i => rect(0, 30 + i * 44, 110, 18, "dim") + rect(130, 30 + i * 44, 50 + noise(i + 5) * 215, 18, i === 2 ? "hot" : "")),
    "AI statement analyzer", "Transactions and user preferences go in. An analyzed statement comes out."],
  chatbot: [() => rect(0, 50, 250, 70, "", 18) + rect(130, 145, 270, 70, "hot", 18) + rect(0, 240, 190, 70, "", 18) + rect(210, 335, 190, 50, "hot", 18),
    "Customer service chatbot", "Healthcare questions go in. Instant replies come out."],
};

const panel = $("#panel");
const drawing = $("#panel > svg");
const narrow = matchMedia("(max-width: 900px)");
const buttons = document.querySelectorAll("[data-show]");
let source = null;

// On small screens the panel sits next to whatever was tapped. On large ones it stays on the right.
function place() {
  if (!narrow.matches) $("aside").append(panel);
  else if (!source) $("h1").after(panel);
  else if (source.closest("li")) source.closest("li").append(panel);
  else source.closest("p, h2").after(panel);
}
function select(name, button = null) {
  const [draw, title, caption] = show[name];
  const before = button?.getBoundingClientRect().top;
  source = button;
  drawing.innerHTML = `<g>${draw()}</g>`;
  panel.querySelector("figcaption").innerHTML = `<b>${title}</b>${caption}`;
  buttons.forEach(b => b.setAttribute("aria-pressed", b.dataset.show === name));
  place();
  if (button && narrow.matches) scrollBy(0, button.getBoundingClientRect().top - before); // keep the tapped button still
}
buttons.forEach(b => {
  b.addEventListener("click", () => select(b.dataset.show, b));
  b.addEventListener("pointerenter", e => {
    if (e.pointerType === "mouse" && !narrow.matches) select(b.dataset.show, b);
  });
});
narrow.addEventListener("change", place);
select("synthetic");

// Theme. Storage can be blocked, so failing to save is harmless.
const root = document.documentElement;
const themeButton = $("#theme");
const label = () => themeButton.textContent = root.dataset.theme === "dark" ? "Light theme" : "Dark theme";
themeButton.addEventListener("click", () => {
  root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
  label();
  try { localStorage.setItem("theme", root.dataset.theme); } catch {}
});
label();
