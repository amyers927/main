// Locally hosted, hand-picked Pexels scenes. Each ID is the original photo number.
const startScratch = (() => {
  const places = [
    [33750808, "a library", "Library shelves lined with books"],
    [40068492, "an indoor swimming pool", "Swimming lanes in a tiled indoor pool"],
    [7081167, "a movie theater", "Rows of seats in a movie theater"],
    [12843059, "a bakery", "Shelves of fresh bread in a bakery"],
    [5472378, "a greenhouse", "Sunlight falling through the leaves in a greenhouse"],
    [4700383, "a laundromat", "A row of washing machines in a laundromat"],
    [3355983, "a train station", "Platforms under a train station’s glass roof"],
    [32125991, "a forest after the rain", "Puddles on a path through a green forest"],
    [6539268, "an ice rink", "An empty indoor ice rink"],
    [3853233, "a woodworking shop", "Tools and workbenches in a woodworking shop"],
    [32504717, "a beach by the pier", "Waves rolling in beneath a long pier"],
    [39987497, "a coffee shop", "A small coffee shop with a pastry case"],
  ];
  const deck = [];
  const ticket = get("ticket");
  const photo = get("place-photo");
  const foil = get("foil");
  const canvas = foil.querySelector("canvas");
  const coin = get("coin");
  const width = canvas.width,
    height = canvas.height;
  const timer = get("sniff-time");
  const next = get("sniff-next");
  const retry = get("new-place");
  const duration = 15000;
  let ctx, destination, place, pointer, frame, started, remaining;
  let ready = false,
    scratched = false,
    revealed = false;
  let strip = 0,
    soundStep = 0;

  function silver() {
    ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.globalCompositeOperation = "source-over";
    const metal = ctx.createLinearGradient(0, 0, width, height * 0.62);
    [
      "#818b9a",
      "#d3dcef",
      "#fffff9",
      "#c7bee1",
      "#949ba7",
      "#e9edf4",
      "#fffdf4",
      "#b8dfe7",
      "#a09bb4",
      "#f7f4fe",
      "#a6adb8",
    ].forEach((color, i) => metal.addColorStop(i / 10, color));
    ctx.fillStyle = metal;
    ctx.fillRect(0, 0, width, height);
    // Brushed grain and embossed four-point stars are part of the coating.
    const pixels = ctx.getImageData(0, 0, width, height);
    const data = pixels.data;
    let brushed = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (i % 40 === 0) brushed = random(-9, 9);
      const noise = brushed + random(-21, 21);
      for (let channel = 0; channel < 3; channel++) data[i + channel] += noise;
    }
    ctx.putImageData(pixels, 0, 0);
    const star = new Path2D("M0 -22 Q2 -2 17 0 Q2 2 0 22 Q-2 2 -17 0 Q-2 -2 0 -22Z");
    for (let y = 20, row = 0; y < height + 20; y += 66, row++) {
      for (let x = row % 2 ? 84 : 20; x < width + 20; x += 128) {
        ctx.save();
        ctx.translate(x, y);
        ctx.fillStyle = "#ffffffa8";
        ctx.fill(star);
        ctx.translate(0, -2);
        ctx.fillStyle = "#5d647454";
        ctx.fill(star);
        ctx.restore();
      }
    }
    ctx.strokeStyle = "#000";
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineCap = "round";
  }

  function tick(now) {
    if (!revealed || document.hidden || !remaining) return;
    remaining = Math.max(0, remaining - Math.max(0, now - started));
    started = now;
    timer.querySelector("span").textContent = Math.ceil(remaining / 1000);
    timer.querySelector("i").style.transform = "scaleX(" + (1 - remaining / duration) + ")";
    if (remaining) frame = requestAnimationFrame(tick);
    else {
      timer.hidden = true;
      next.hidden = false;
      next.focus({ preventScroll: true });
      knock();
    }
  }
  function resume() {
    cancelAnimationFrame(frame);
    if (!revealed || !remaining || document.hidden) return;
    started = performance.now();
    frame = requestAnimationFrame(tick);
  }
  document.addEventListener("visibilitychange", resume);

  function reveal() {
    if (!ready || !scratched || revealed) return;
    pointer = null;
    revealed = true;
    foil.hidden = true;
    photo.alt = place[2];
    get("scent").textContent = "what does " + place[1] + " smell like? think very hard about this.";
    get("sniff").hidden = false;
    timer.hidden = false;
    remaining = duration;
    timer.querySelector("span").textContent = "15";
    timer.querySelector("i").style.transform = "scaleX(0)";
    bounce();
    if (!motion.matches)
      ticket.animate(
        [{ transform: "scale(.97)" }, { transform: "scale(1.02)" }, { transform: "scale(1)" }],
        { duration: 280 },
      );
    refreshScene();
    resume();
  }

  // Read one sample every ten pixels. Repeated passes over a bare spot earn nothing.
  function checkCoverage() {
    if (scratched) return;
    const data = ctx.getImageData(0, 0, width, height).data;
    let bare = 0;
    for (let y = 5; y < height; y += 10) {
      for (let x = 5; x < width; x += 10) if (data[(y * width + x) * 4 + 3] < 100) bare++;
    }
    const fraction = (bare * 100) / (width * height);
    if (Math.floor(fraction * 14) > soundStep) {
      soundStep = Math.floor(fraction * 14);
      knock();
    }
    if (fraction >= 0.65) {
      scratched = true;
      reveal();
    }
  }
  let queued = false;
  function scrape(from, to) {
    function stroke(offset, thickness) {
      ctx.beginPath();
      ctx.lineWidth = thickness;
      ctx.moveTo(from.x + offset, from.y + offset);
      ctx.lineTo(to.x + offset, to.y + offset);
      ctx.stroke();
    }
    stroke(0, 106);
    for (const d of [-1, 1]) {
      stroke(d * 43, 10);
      stroke(d * 51, 4);
    }
    if (!queued) {
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        checkCoverage();
      });
    }
  }
  function point(e) {
    const r = foil.getBoundingClientRect();
    const x = ((e.clientX - r.left) * width) / r.width,
      y = ((e.clientY - r.top) * height) / r.height;
    coin.style.left = clamp((x / width) * 100 - 9, 82) + 9 + "%";
    coin.style.top = clamp((y / height) * 100 - 15, 70) + 15 + "%";
    return { x, y };
  }
  foil.onpointerdown = (e) => {
    if (!ready || pointer || e.button !== 0 || scratched) return;
    foil.setPointerCapture(e.pointerId);
    pointer = { id: e.pointerId, last: point(e) };
    foil.classList.add("scraping", "started");
    scrape(pointer.last, pointer.last);
  };
  foil.onpointermove = (e) => {
    if (!pointer || pointer.id !== e.pointerId || scratched) return;
    const here = point(e);
    scrape(pointer.last, here);
    pointer.last = here;
  };
  foil.onpointerup =
    foil.onpointercancel =
    foil.onlostpointercapture =
      (e) => {
        if (e.pointerId !== pointer?.id) return;
        pointer = null;
        foil.classList.remove("scraping");
      };
  foil.onkeydown = (e) => {
    if (e.repeat && (e.key === " " || e.key === "Enter")) e.preventDefault();
  };
  foil.onclick = (e) => {
    if (e.detail !== 0 || !ready || scratched) return;
    const y = 48 + (strip++ % 6) * 100;
    foil.classList.add("strips");
    scrape({ x: 0, y }, { x: width, y });
  };

  function loadScene(attempts = places.length) {
    place = draw(deck, places);
    photo.onload = () => {
      ready = true;
      photo.hidden = false;
      foil.disabled = false;
      foil.focus({ preventScroll: true });
    };
    photo.onerror = () => {
      if (attempts > 1) loadScene(attempts - 1);
      else {
        retry.hidden = false;
        retry.focus({ preventScroll: true });
      }
    };
    photo.src = "./places/" + place[0] + ".webp";
  }
  retry.onclick = () => {
    retry.hidden = true;
    loadScene();
  };
  next.onclick = () => {
    if (!revealed || remaining || !destination) return;
    const go = destination;
    destination = null;
    revealed = false;
    go();
  };
  return function begin(go) {
    bounce();
    destination = go;
    pointer = null;
    ready = scratched = revealed = false;
    strip = soundStep = 0;
    photo.alt = "";
    photo.hidden = next.hidden = retry.hidden = get("sniff").hidden = true;
    foil.hidden = false;
    foil.disabled = true;
    coin.removeAttribute("style");
    foil.classList.remove("scraping", "strips", "started");
    silver();
    screenStep("scratch", "scratch and sniff", "scratch");
    loadScene();
  };
})();
