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
  get("cue").hidden = round !== 1;
  if (pinned) fitSun();
  // Keep the current photo for its full five seconds when the cue appears.
  repositionDecoration();
  lock(false);
  showCount();
}
const main = document.querySelector("main");
const range = get("level");
let currentFact;
let saved = false;
let facts = [];
let deck = [];
const fallback = {
  fact: "The first webcam pointed at a coffee pot. Cambridge researchers wanted to know whether there was any coffee before making the trip.",
  title: "The Trojan Room coffee pot",
  url: "https://en.wikipedia.org/wiki/Trojan_Room_coffee_pot",
};

// Request only our curated feed, without any answers or user information.
async function loadFacts() {
  if (facts.length) return;
  try {
    const response = await fetch("./facts.json", { credentials: "omit" });
    if (!response.ok) return;
    const items = await response.json();
    facts = items.filter(
      (item) => item.fact && item.title && item.url.startsWith("https://en.wikipedia.org/wiki/"),
    );
  } catch {
    /* The built-in fact keeps the quiz usable offline. */
  }
}

function screenStep(step, title, panel, focus = "prompt") {
  main.dataset.step = step;
  heading.textContent = title;
  heading.hidden = !title;
  for (const name of [
    "answers",
    "exercise",
    "trivia",
    "choices",
    "meadow",
    "oracle",
    "scale",
    "friend",
    "cleanup",
    "gallery",
    "explore",
    "scratch",
  ]) {
    get(name).hidden = panel !== name;
  }
  const end = step === "end" || step === "explore";
  get("saved").hidden = !saved || !end;
  get("back").hidden = !end || !currentFact;
  get("reset").hidden = !end;
  sun.classList.toggle("rest", step === "end");
  if (scrollY) scrollTo(0, 0);
  if (pinned) fitSun();
  get(focus).focus({ preventScroll: true });
  refreshScene();
}
function showFact() {
  if (!deck.length) deck = [...facts];
  currentFact = deck.splice(Math.floor(Math.random() * deck.length), 1)[0] || fallback;
  get("fact").textContent = currentFact.fact;
  for (const link of [get("source"), get("saved")]) {
    link.href = currentFact.url;
    link.textContent = currentFact.title;
  }
  saveFact(false);
  screenStep("trivia", "before continuing, read this first:", "trivia");
}
function saveFact(value) {
  saved = value;
  get("save").ariaPressed = String(saved);
  get("save").firstElementChild.textContent = saved
    ? "✓ saved for the end"
    : "save this fact for the end";
}
function choices() {
  bounce();
  screenStep("choices", "are you:", "choices");
}
function finish() {
  bounce();
  screenStep("end", "", null, "reset");
}
get("yes").onclick = () => {
  bounce();
  loadFacts();
  screenStep("clicks", prompts[0], "exercise", "press");
  startRound(0);
};
get("no").onclick = () => {
  if (main.dataset.step === "again") return finish();
  bounce();
  screenStep("again", "do you want to take the quiz anyway?", "answers");
};
get("save").onclick = () => {
  knock();
  saveFact(!saved);
};
get("next").onclick = choices;
get("back").onclick = () => startScratch(choices);
get("spiral").onclick = () => {
  bounce();
  screenStep("spiral", "your brain is like this right now:", "friend");
};
get("reset").onclick = () => {
  if (main.dataset.step === "explore") startScratch(resetQuiz);
  else resetQuiz();
};
function resetQuiz() {
  saved = false;
  currentFact = null;
  idea.value = "";
  updateNote();
  returnSun();
  screenStep("intro", question, "answers", "yes");
  bounce();
}

let notch;
function updateScale() {
  const value = range.valueAsNumber;
  const rail = range.parentElement;
  const travel = range.clientWidth - rail.querySelector(".knob").offsetWidth;
  rail.style.setProperty("--position", value + "%");
  rail.style.setProperty("--offset", (travel * value) / 100 + "px");
  get("number").value = value;
  const kind = get("kind");
  if (kind.hidden && value < 30) {
    kind.hidden = false;
    repositionDecoration();
  } else if (value >= 30) kind.hidden = true;
  const next = Math.floor(value / 5);
  if (next !== notch && notch !== undefined) knock();
  notch = next;
}
range.oninput = updateScale;
get("past").onclick = () => {
  bounce();
  get("reflection").hidden = true;
  get("choose").hidden = get("slider").hidden = false;
  get("kind").hidden = true;
  range.value = 50;
  notch = undefined;
  screenStep("scale", "how smart are you?", "scale");
  updateScale();
};
get("choose").onclick = () => {
  bounce();
  const from = range.valueAsNumber,
    to = Math.max(0, from - 30);
  get("reflection").hidden = false;
  get("choose").hidden = get("slider").hidden = true;
  screenStep("result", "remember this:", "scale");
  const started = performance.now();
  function shrink(now) {
    if (main.dataset.step !== "result") return;
    const t = motion.matches ? 1 : Math.min(1, (now - started) / 1050);
    const value = Math.round(to + (from - to) * (1 - t) ** 3);
    get("number").value = from + " → " + value;
    if (t < 1) requestAnimationFrame(shrink);
  }
  requestAnimationFrame(shrink);
};
// Only public-domain paintings from The Met's American Wing.
// https://www.metmuseum.org/hubs/open-access
const paintings = [
  [
    10481,
    "Heart of the Andes",
    "Frederic Edwin Church",
    "1859",
    "a waterfall below a snow-covered peak in the Andes",
  ],
  [
    10497,
    "The Oxbow",
    "Thomas Cole",
    "1836",
    "a bend in the Connecticut River, with a storm passing over the trees",
  ],
  [
    11113,
    "Cannon Rock",
    "Winslow Homer",
    "1895",
    "white surf curling over dark rocks on the Maine coast",
  ],
  [11126, "Maine Coast", "Winslow Homer", "1896", "a wave breaking against a rocky shore"],
  [
    11310,
    "Hudson River Scene",
    "John Frederick Kensett",
    "1857",
    "warm light on a river between tree-covered hills",
  ],
  [
    11322,
    "Study of Beeches",
    "John Frederick Kensett",
    "1872",
    "sunlight filtering through a stand of beech trees",
  ],
  [
    11396,
    "Stage Fort across Gloucester Harbor",
    "Fitz Henry Lane",
    "1862",
    "boats in a still harbor in golden light",
  ],
  [
    18447,
    "Lake George",
    "John William Casilear",
    "1857",
    "a wooded lakeshore and distant mountains reflected in the water",
  ],
];
const videos = [
  ["SZrTndD1H10", "how a bumblebee unlocks a flower", "3:49"],
  ["JyqY64ovjfY", "a hummingbird in a wind tunnel", "3:26"],
  ["t2oN1obkauc", "how a hummingbird’s tongue works", "1:08"],
  ["Zxqg_um1TXI", "the fantastic fur of sea otters", "3:24"],
  ["dxZdBPDNiF4", "what a sand dollar eats for breakfast", "4:23"],
  ["QEzlsjAqADA", "why honeybees love hexagons", "3:59"],
  ["-64U7WoBrqM", "why sloths are so slow", "5:15"],
  ["YeSuQm7KfaE", "how geckos defy gravity", "4:30"],
  ["XsFP8fpuQR4", "how fireflies make light", "5:05"],
  ["5cVX3eq6NUQ", "how rainbows form", "2:45"],
];
let artDeck = [],
  videoDeck = [];
function draw(deck, items) {
  if (!deck.length) deck.push(...items);
  return deck.splice(Math.floor(Math.random() * deck.length), 1)[0];
}

const painting = get("painting");
const focusMs = 10000;
let watched = 0,
  lastFrame = null,
  focusFrame;
function focusTick(now) {
  if (main.dataset.step !== "painting" || document.hidden) return;
  if (lastFrame !== null) watched += Math.max(0, now - lastFrame);
  lastFrame = now;
  const left = Math.max(0, focusMs - watched);
  get("seconds").textContent = Math.ceil(left / 1000);
  get("progress").style.transform = "scaleX(" + (1 - left / focusMs) + ")";
  if (left > 0) focusFrame = requestAnimationFrame(focusTick);
  else showExplore();
}
// A background tab doesn't count as time spent looking at the painting.
function resumeFocus() {
  cancelAnimationFrame(focusFrame);
  lastFrame = null;
  if (main.dataset.step === "painting" && !document.hidden && !painting.hidden) {
    focusFrame = requestAnimationFrame(focusTick);
  }
}
document.addEventListener("visibilitychange", resumeFocus);
function showGallery() {
  bounce();
  watched = 0;
  painting.hidden = get("retry").hidden = true;
  get("watch").hidden = false;
  get("seconds").textContent = "10";
  get("progress").style.transform = "scaleX(0)";
  screenStep("painting", "here’s what i want you to do:", "gallery");
  const [id, title, artist, year, description] = draw(artDeck, paintings);
  get("met").href = "https://www.metmuseum.org/art/collection/search/" + id;
  get("met").textContent = title + " · " + artist + ", " + year + " · the met";
  painting.alt = title + ", " + description;
  painting.onload = () => {
    painting.hidden = false;
    resumeFocus();
  };
  painting.onerror = () => {
    get("watch").hidden = true;
    get("retry").hidden = false;
    get("retry").focus();
  };
  painting.src = "./paintings/" + id + ".jpg";
}
get("look").onclick = get("washed").onclick = get("retry").onclick = showGallery;

function showExplore() {
  const [id, title, time] = draw(videoDeck, videos);
  get("nature").href = "https://www.youtube.com/watch?v=" + id;
  get("nature").textContent = title + " · youtube " + time;
  screenStep("explore", "use your brain to focus on something else", "explore");
}

// Leave the note on the device. Share only the exact text the visitor entered.
const idea = get("idea");
const copyLabel = get("copy").querySelector("span");
function updateNote() {
  get("copy").disabled = get("notes").disabled = !idea.value.trim();
  copyLabel.textContent = "copy";
  get("note-status").textContent = "";
}
idea.oninput = updateNote;
get("copy").onclick = async () => {
  knock();
  try {
    await navigator.clipboard.writeText(idea.value);
    copyLabel.textContent = "copied";
  } catch {
    idea.focus();
    idea.select();
    copyLabel.textContent = "selected";
  }
};
get("notes").onclick = async () => {
  knock();
  const text = idea.value;
  if (!text.trim()) return;
  const status = get("note-status");
  if (navigator.share) {
    try {
      status.textContent = "choose Notes in the share sheet";
      await navigator.share({ text });
      return;
    } catch (error) {
      if (error.name === "AbortError") return;
    } finally {
      status.textContent = "";
    }
  }
  const file = document.createElement("a");
  file.href = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  file.download = "note.txt";
  file.click();
  setTimeout(() => URL.revokeObjectURL(file.href), 30000);
  status.textContent = "sharing unavailable · downloading note.txt";
};
updateNote();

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
    setTimeout(() => (round === 2 ? showFact() : startRound(round + 1)), 650);
  } else if (delays[round]) {
    readyAt = now + delays[round];
    lock(true);
    tick();
  } else {
    press.classList.add("pushed");
    setTimeout(() => press.classList.remove("pushed"), 75);
  }
};

// Pointer coordinates stay relative to the screen even across quiz steps.
const face = sun.querySelector(".face");
let pinned;
let drag;
let target;
const clamp = (value, max) => Math.max(0, Math.min(value, max));
function positionSun(x, y) {
  sun.style.transform = "translate3d(" + x + "px," + y + "px,0)";
}
function fitSun() {
  const size = get("home").offsetWidth;
  sun.style.setProperty("--size", size + "px");
  const x = clamp(pinned.x * innerWidth - size / 2, innerWidth - size);
  const y = clamp(pinned.y * innerHeight - size / 2, innerHeight - size);
  positionSun(x, y);
  // Keep text legible under a deliberately parked sun.
  const coversText = [
    heading,
    ...main.querySelectorAll("p, .reading, .meter, #saved, .links, #watch"),
  ].some((el) => {
    const r = el.getBoundingClientRect();
    return r.width && x + size > r.left && x < r.right && y + size > r.top && y < r.bottom;
  });
  sun.classList.toggle("faded", coversText);
}
function returnSun() {
  pinned = null;
  sun.classList.remove("pinned");
  sun.style.transform = "";
}
function follow() {
  if (!drag) return;
  const d = drag;
  const weight = motion.matches ? 1 : 0.24;
  d.x += (d.goalX - d.x) * weight;
  d.y += (d.goalY - d.y) * weight;
  positionSun(d.x, d.y);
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
  const { left: x, top: y, width: size } = sun.getBoundingClientRect();
  sun.setPointerCapture(e.pointerId);
  drag = {
    id: e.pointerId,
    x,
    y,
    goalX: x,
    goalY: y,
    size,
    offsetX: e.clientX - x,
    offsetY: e.clientY - y,
  };
  sun.style.transition = "none";
  sun.style.setProperty("--size", size + "px");
  sun.classList.add("pinned", "grabbed");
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
  drag.goalX = clamp(e.clientX - drag.offsetX, innerWidth - drag.size);
  drag.goalY = clamp(e.clientY - drag.offsetY, innerHeight - drag.size);
  target?.classList.remove("target");
  target = keyUnder(e);
  target?.classList.add("target");
});
function release(e) {
  if (!drag || drag.id !== e.pointerId) return;
  const d = drag;
  cancelAnimationFrame(d.frame);
  drag = null;
  target?.classList.remove("target");
  sun.classList.remove("grabbed");
  const key = e.type === "pointerup" && keyUnder(e);
  if (e.type === "pointerup" && !key) {
    pinned = {
      x: (clamp(e.clientX - d.offsetX, innerWidth - d.size) + d.size / 2) / innerWidth,
      y: (clamp(e.clientY - d.offsetY, innerHeight - d.size) + d.size / 2) / innerHeight,
    };
    knock();
  }
  if (!motion.matches) sun.style.transition = "transform .22s cubic-bezier(.2,1.25,.4,1)";
  if (pinned) fitSun();
  else returnSun();
  if (key) key.click();
}
sun.onpointerup = sun.onlostpointercapture = sun.onpointercancel = release;
window.addEventListener("resize", () => {
  if (pinned) fitSun();
  if (main.dataset.step === "scale") updateScale();
  if (background.childElementCount) refreshScene();
});
window.addEventListener(
  "scroll",
  () => {
    if (pinned && !drag) fitSun();
    if (background.querySelector("img")) clearBackground();
  },
  { passive: true },
);
// Pexels photo IDs (https://www.pexels.com/photo/{id}/), served locally.
const photos = [
  36776566, 29978496, 5294095, 17991465, 4021874, 5976481, 36290300, 28714404, 7630009, 38168133,
  1666584, 30283107, 5035247, 18738835, 934066, 8056654, 17573471, 6785687, 32346150, 12020223,
];
let pool = [];

let nextEffect;
let cleanup;
const random = (min, max) => min + Math.random() * (max - min);

const portraits = [
  "hawking",
  "einstein",
  "holmes",
  "archer",
  "bond",
  "chemist",
  "dalton",
  "kepler",
  "galileo",
  "faraday",
];
let portraitsLeft = [];
const mysticalPhotos = [
  7221627, 7179798, 13011928, 13099808, 7179799, 31584091, 28867320, 7182616, 6871034, 6014339,
];
const mysticalDeck = [];
const photoMs = 5000,
  weatherMs = 8000;

// Pick an empty rectangle. On a phone the largest space is often above
// or below the controls. On a wide display it is usually beside them.
function place(node, creditHeight = 0) {
  const zones = [
    sun,
    get("cue"),
    get("kind"),
    heading,
    document.querySelector("aside"),
    ...main.querySelectorAll(":scope > :not(#home):not(h1)"),
    ...document.querySelectorAll("#field-effects img"),
  ];
  const rects = zones
    .filter((el) => el !== node && el.offsetWidth && el.offsetHeight)
    .map((el) => el.getBoundingClientRect());
  const w = node.offsetWidth,
    h = node.offsetHeight;
  for (const factor of [1, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3]) {
    if (factor < 1 && node.tagName !== "IMG") break;
    const width = w * factor,
      height = h * factor + creditHeight;
    const xmax = innerWidth - width - 10,
      ymax = innerHeight - height - 10;
    if (xmax < 10 || ymax < 10) continue;
    for (let i = 0; i < 64; i++) {
      const x = i < 60 ? random(10, xmax) : i % 2 ? 10 : xmax;
      const y = i < 60 ? random(10, ymax) : i < 62 ? 10 : ymax;
      if (
        rects.some(
          (r) => x + width + 8 > r.left && y + height + 8 > r.top && x < r.right + 8 && y < r.bottom + 8,
        )
      )
        continue;
      node.style.left = x + "px";
      node.style.top = y + "px";
      if (node.tagName === "IMG") node.width = Math.floor(width);
      return true;
    }
  }
  return false;
}
function weather(type) {
  const snow = type === "snow";
  background.className = type;
  const label = document.createElement("strong");
  label.setAttribute("aria-hidden", "true");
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
        delay: random(snow ? -2200 : -700, 0),
        iterations: Infinity,
      },
    );
  }
  background.animate(
    [{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.72 }, { opacity: 0 }],
    weatherMs,
  );
  cleanup = setTimeout(() => {
    clearBackground();
    weatherActive = false;
    scheduleWeather(random(15000, 26000));
    schedulePhoto(true);
  }, weatherMs);
}
function showPhoto(photo, name, duration = photoMs) {
  if (!photo.naturalWidth) return;
  const ratio = photo.naturalWidth / photo.naturalHeight;
  const portrait = Boolean(name);
  if (portrait) photo.className = "portrait";
  photo.width = Math.round(Math.min(random(360, 500), innerWidth * 0.65, innerHeight * 0.5 * ratio));
  photo.style.animationDuration = duration + "ms";
  background.append(photo);
  if (!place(photo, name === "archer" ? 26 : 0)) {
    photo.remove();
    return;
  }
  if (name === "archer") {
    const credit = document.createElement("a");
    credit.className = "credit";
    credit.textContent = "© istolethetv · CC BY 2.0";
    credit.href = "./art/credits.txt";
    credit.target = "_blank";
    credit.rel = "noopener noreferrer";
    credit.style.top = photo.offsetTop + photo.offsetHeight + 3 + "px";
    credit.style.left = photo.style.left;
    background.append(credit);
  }
  cleanup = setTimeout(clearBackground, duration);
}

function clearBackground() {
  clearTimeout(cleanup);
  background.replaceChildren();
  background.getAnimations().forEach((animation) => animation.cancel());
}

// Weather has its own clock. Moving between questions changes the photos,
// but doesn't postpone the next shower or stop one already in progress.
let weatherTimer;
let weatherActive = false;
function scheduleWeather(delay) {
  weatherTimer = setTimeout(() => {
    if (background.querySelector("img")) {
      scheduleWeather(200);
      return;
    }
    weatherActive = true;
    cancelPhoto();
    weather(Math.random() < 0.5 ? "snow" : "rain");
  }, delay);
}
function cancelPhoto() {
  clearTimeout(nextEffect);
  nextEffect = null;
}
function schedulePhoto(first = false) {
  if (weatherActive || document.hidden || effects.ariaPressed !== "true") return;
  const step = main.dataset.step;
  const mystical = step === "shake" || step === "fortune";
  const portrait = step === "scale" || step === "result";
  const clicking = step === "clicks" || step === "cleanup";
  const sensory = clicking || ["intro", "again", "spiral", "explore"].includes(step);
  if (!portrait && !mystical && !sensory) return;
  const photo = new Image();
  photo.alt = "";
  let name;
  if (mystical) {
    photo.src = "./future/" + draw(mysticalDeck, mysticalPhotos) + ".webp";
  } else if (portrait) {
    name = draw(portraitsLeft, portraits);
    photo.src = "./art/" + name + ".webp";
  } else {
    photo.src = "./photos/" + draw(pool, photos) + ".jpg";
  }
  const duration = mystical ? 2900 : photoMs;
  // Schedule from the previous photo's start, with a short gap after it fades.
  const gap = clicking || mystical ? random(400, 950) : random(1100, 2600);
  const initial = clicking || mystical || portrait ? 450 : random(1400, 2500);
  const delay = first ? initial : duration + gap;
  nextEffect = setTimeout(async () => {
    const token = nextEffect;
    if (!photo.naturalWidth) await photo.decode().catch(() => {});
    if (token !== nextEffect) return;
    showPhoto(photo, name, duration);
    schedulePhoto();
  }, delay);
}
function repositionDecoration() {
  const decoration = background.querySelector("img, strong");
  if (decoration && !place(decoration)) decoration.remove();
}
function refreshScene() {
  cancelPhoto();
  if (weatherActive) {
    repositionDecoration();
    return;
  }
  clearBackground();
  schedulePhoto(true);
}
function restartEffects() {
  clearTimeout(weatherTimer);
  cancelPhoto();
  clearBackground();
  weatherActive = false;
  if (document.hidden || effects.ariaPressed !== "true") return;
  const firstWeather = Math.random() < 0.34;
  scheduleWeather(firstWeather ? random(13000, 17000) : random(20000, 30000));
  schedulePhoto(true);
}
function enableEffects(enabled) {
  effects.ariaPressed = String(enabled);
  restartEffects();
}
effects.onclick = () => enableEffects(effects.ariaPressed !== "true");
motion.addEventListener("change", () => enableEffects(!motion.matches));
document.addEventListener("visibilitychange", restartEffects);
enableEffects(!motion.matches);
