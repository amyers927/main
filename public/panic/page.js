const get = (id) => document.getElementById(id);
const heading = document.querySelector("h1");
const question = heading.textContent;
const prompts = ["click this button ten times", "click it ten times again", "One more time"];
const delays = [0, 2000, 4000];
const counter = document.querySelector("output");
const lights = Array.from({ length: 10 }, () => get("lights").appendChild(document.createElement("i")));
const press = get("press");
const timer = get("timer");
const sun = get("sun");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const sound = get("sound");
const effects = get("effects");
const background = get("background");
let round = 0;
let count = 0;
let readyAt = 0;
let changing = false;
let finished = false;

// A short, damped mechanical knock, only after sound is enabled.
let audio;
function knock() {
  if (!audio || sound.ariaPressed !== "true") return;
  const now = audio.currentTime;
  for (const [pitch, volume, length] of [
    [175, 0.26, 0.085],
    [620, 0.075, 0.035],
    [1650, 0.025, 0.018],
  ]) {
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.frequency.setValueAtTime(pitch, now);
    oscillator.frequency.exponentialRampToValueAtTime(pitch * 0.42, now + length);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + length);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(now);
    oscillator.stop(now + length);
  }
}
sound.onclick = () => {
  audio ??= new AudioContext();
  audio.resume();
  sound.ariaPressed = String(sound.ariaPressed !== "true");
  knock();
};

function bounce() {
  knock();
  if (motion.matches) return;
  sun
    .querySelector(".float")
    .animate(
      [
        { transform: "scale(1)" },
        { transform: "translateY(8%) scale(1.11,.82)", offset: 0.22 },
        { transform: "translateY(-6%) scale(.94,1.07)", offset: 0.58 },
        { transform: "scale(1)" },
      ],
      { duration: 330, easing: "ease-out" },
    );
}
function showCount() {
  counter.value = count + " / 10";
  lights.forEach((light, i) => light.classList.toggle("lit", i < count));
}
function lock(value) {
  press.setAttribute("aria-disabled", String(value));
  timer.hidden = !value;
}
function startRound(index) {
  round = index;
  readyAt = count = 0;
  changing = false;
  heading.textContent = prompts[round];
  lock(false);
  showCount();
}
function finish() {
  finished = true;
  heading.hidden = get("answers").hidden = get("exercise").hidden = true;
  sun.classList.add("rest");
  get("reset").hidden = false;
  get("reset").focus({ preventScroll: true });
  scheduleEffect();
}
get("yes").onclick = () => {
  bounce();
  get("answers").hidden = true;
  get("exercise").hidden = false;
  startRound(0);
  press.focus({ preventScroll: true });
};
get("no").onclick = () => {
  bounce();
  finish();
};
get("reset").onclick = () => {
  finished = false;
  sun.classList.remove("rest");
  get("reset").hidden = true;
  heading.textContent = question;
  heading.hidden = get("answers").hidden = false;
  get("yes").focus({ preventScroll: true });
  bounce();
  scheduleEffect();
};

// Apply the actual deadline even if the browser skipped a timer frame.
let frame;
function tick() {
  const remaining = readyAt - performance.now();
  if (remaining <= 0) {
    lock(false);
    return;
  }
  timer.textContent = (Math.ceil(remaining / 100) / 10).toFixed(1) + "s";
  frame = requestAnimationFrame(tick);
}
press.onkeydown = (e) => {
  if (e.repeat) e.preventDefault();
};
press.onclick = () => {
  const now = performance.now();
  if (changing || now < readyAt) return;
  cancelAnimationFrame(frame);
  bounce();
  count++;
  showCount();
  if (count === 10) {
    changing = true;
    timer.textContent = "✓";
    lock(true);
    setTimeout(() => (round === 2 ? finish() : startRound(round + 1)), 650);
  } else if (delays[round]) {
    readyAt = now + delays[round];
    lock(true);
    tick();
  } else {
    press.classList.add("pushed");
    setTimeout(() => press.classList.remove("pushed"), 75);
  }
};

// Drag the sun like a weight on a spring. Use the pointer for hit testing
// so even a quick drop lands on the intended key.
const face = sun.querySelector(".face");
let drag;
let target;
function follow() {
  const d = drag;
  if (!d) return;
  d.x += (d.dx - d.x) * 0.27;
  d.y += (d.dy - d.y) * 0.27;
  sun.style.transform = "translate(" + d.x + "px," + d.y + "px)";
  d.frame = requestAnimationFrame(follow);
}
function keyUnder(e) {
  if (get("answers").hidden) return;
  return [get("yes"), get("no")].find((key) => {
    const r = key.getBoundingClientRect();
    return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
  });
}
sun.onpointerdown = (e) => {
  if (drag || e.button !== 0) return;
  sun.setPointerCapture(e.pointerId);
  drag = { id: e.pointerId, startX: e.clientX, startY: e.clientY, x: 0, y: 0, dx: 0, dy: 0 };
  sun.classList.add("grabbed");
  sun.style.transition = "";
  follow();
};
document.addEventListener("pointermove", (e) => {
  if (!drag) {
    if (!motion.matches && e.pointerType === "mouse") {
      const x = e.clientX / innerWidth - 0.5,
        y = e.clientY / innerHeight - 0.5;
      face.style.transform = "translate(" + x * 6 + "%," + y * 6 + "%)";
    }
    return;
  }
  if (drag.id !== e.pointerId) return;
  drag.dx = e.clientX - drag.startX;
  drag.dy = e.clientY - drag.startY;
  target?.classList.remove("target");
  target = keyUnder(e);
  target?.classList.add("target");
});
function release(e) {
  if (!drag || drag.id !== e.pointerId) return;
  cancelAnimationFrame(drag.frame);
  drag = null;
  target?.classList.remove("target");
  sun.classList.remove("grabbed");
  if (!motion.matches) sun.style.transition = "transform .46s cubic-bezier(.22,1.5,.33,1)";
  sun.style.transform = "";
  if (e.type === "pointerup") keyUnder(e)?.click();
}
sun.onpointerup = sun.onlostpointercapture = sun.onpointercancel = release;

// Pexels photo IDs (https://www.pexels.com/photo/{id}/), served locally.
const photos = [
  36776566, 29978496, 5294095, 17991465, 4021874, 5976481, 36290300, 28714404, 7630009, 38168133,
  1666584, 30283107, 5035247, 18738835, 934066, 8056654, 17573471, 6785687, 32346150, 12020223,
];
let pool = [];
let lastWasWeather = false;
let nextEffect;
let cleanup;
const random = (min, max) => min + Math.random() * (max - min);

function place(node) {
  const { width: w, height: h } = node.getBoundingClientRect();
  const areas = [sun, heading, get("answers"), get("exercise"), document.querySelector("aside")]
    .filter((el) => !el.hidden)
    .map((el) => el.getBoundingClientRect());
  for (let i = 0; i < 80; i++) {
    const x = random(12, innerWidth - w - 12),
      y = random(12, innerHeight - h - 12);
    if (
      areas.some(
        (r) => x + w + 10 > r.left && y + h + 10 > r.top && x < r.right + 10 && y < r.bottom + 10,
      )
    )
      continue;
    node.style.left = x + "px";
    node.style.top = y + "px";
    return true;
  }
  return false;
}
function weather(type) {
  const snow = type === "snow";
  background.className = type;
  const label = document.createElement("strong");
  label.textContent = snow ? "it's snowing" : "it's raining";
  background.append(label);
  if (!place(label)) label.remove();
  for (let i = 0; i < Math.min(105, innerWidth / 10); i++) {
    const drop = document.createElement("i");
    const size = snow ? random(4, 10) : random(1, 3);
    drop.style.cssText =
      "width:" + size + "px;height:" + (snow ? size : size * 10) + "px;left:" + random(0, 104) + "%";
    background.append(drop);
    const drift = snow ? random(-70, 70) : -80;
    drop.animate(
      [
        { transform: "translateY(-30px) rotate(6deg)" },
        { transform: "translate(" + drift + "px,105vh) rotate(6deg)" },
      ],
      {
        duration: snow ? random(2100, 2900) : random(550, 950),
        delay: random(-470, 600),
        iterations: snow ? 1 : 3,
      },
    );
  }
  background.animate(
    [{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.72 }, { opacity: 0 }],
    2800,
  );
  cleanup = setTimeout(() => background.replaceChildren(), 2800);
}
function showPhoto(photo) {
  if (!photo.naturalWidth) return;
  photo.width = Math.round(Math.min(random(180, 295), innerWidth * 0.38, innerHeight * 0.28));
  background.append(photo);
  if (!place(photo)) {
    photo.width = Math.round(photo.width * 0.64);
    if (!place(photo)) photo.remove();
  }
  cleanup = setTimeout(() => photo.remove(), 1000);
}

// Preload only the upcoming photo. Leave space between weather events.
function scheduleEffect() {
  clearTimeout(nextEffect);
  if (finished || document.hidden || effects.ariaPressed !== "true") {
    clearTimeout(cleanup);
    background.replaceChildren();
    return;
  }
  const useWeather = !lastWasWeather && Math.random() < 0.34;
  const photo = new Image();
  if (!useWeather) {
    if (!pool.length) pool = [...photos];
    photo.alt = "";
    const [id] = pool.splice(Math.floor(Math.random() * pool.length), 1);
    photo.src = "./photos/" + id + ".jpg";
  }
  nextEffect = setTimeout(
    () => {
      lastWasWeather = useWeather;
      if (useWeather) weather(Math.random() < 0.5 ? "snow" : "rain");
      else showPhoto(photo);
      scheduleEffect();
    },
    random(13000, 17000),
  );
}
function enableEffects(enabled) {
  effects.ariaPressed = String(enabled);
  scheduleEffect();
}
effects.onclick = () => enableEffects(effects.ariaPressed !== "true");
motion.addEventListener("change", () => enableEffects(!motion.matches));
document.addEventListener("visibilitychange", scheduleEffect);
enableEffects(!motion.matches);
