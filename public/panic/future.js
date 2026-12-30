// The page provides shared step navigation, sound, background placement and preferences.
(() => {
  const grass = get("grass");
  const palm = get("palm");
  const trail = get("trail");
  const surrounding = get("field-effects");
  const grassPhotos = [18107281, 11905171, 12029124, 25863291, 31826515, 24238832];
  const grassDeck = [];
  const totalMs = 15000;
  let elapsed = 0,
    lastGlow = 0,
    nextPhoto = 0;
  let stroke = null,
    keyboardFrame;
  const withLights = () => effects.ariaPressed === "true" && !motion.matches;

  function spark(layer, x, y, size) {
    const point = document.createElement("i");
    point.style.cssText = "left:" + x + "px;top:" + y + "px;width:" + size + "px";
    layer.append(point);
    const drift = "translate(" + random(-38, 38) + "px," + random(-65, -15) + "px)";
    const light = point.animate(
      [
        { opacity: 0, transform: "scale(.25)" },
        { opacity: 0.94, transform: "scale(1)", offset: 0.22 },
        { opacity: 0, transform: drift + " scale(.4)" },
      ],
      { duration: random(520, 1050), easing: "ease-out" },
    );
    light.onfinish = () => point.remove();
  }
  function moreGrass() {
    const img = new Image();
    img.alt = "";
    img.onload = () => {
      if (main.dataset.step !== "grass" || !withLights() || elapsed >= totalMs) return;
      img.width = Math.round(Math.min(innerWidth * 0.37, random(190, 300)));
      surrounding.append(img);
      if (!place(img)) img.remove();
      else img.onanimationend = () => img.remove();
    };
    img.src = "./future/" + draw(grassDeck, grassPhotos) + ".webp";
  }
  function lightsAt(x, y) {
    if (!withLights()) return;
    if (elapsed >= nextPhoto) {
      nextPhoto = elapsed + 2300;
      moreGrass();
    }
    if (elapsed - lastGlow < 52) return;
    lastGlow = elapsed;
    for (let i = 0; i < 5; i++) {
      spark(trail, x + random(-74, 74), y + random(-54, 54), random(12, 64));
    }
    spark(surrounding, random(0, innerWidth), random(0, innerHeight), random(30, 115));
  }
  function clearField() {
    trail.replaceChildren();
    surrounding.replaceChildren();
  }
  // Don't leave photos or lights behind if effects are switched off mid-drag.
  new MutationObserver(() => {
    if (!withLights()) clearField();
  }).observe(effects, { attributes: true, attributeFilter: ["aria-pressed"] });

  function placeHand(x, y, dx) {
    const edge = palm.offsetWidth * 0.46;
    palm.style.left =
      ((edge + clamp(x - edge, grass.clientWidth - 2 * edge)) / grass.clientWidth) * 100 + "%";
    palm.style.top =
      ((edge + clamp(y - edge, grass.clientHeight - 2 * edge)) / grass.clientHeight) * 100 + "%";
    if (dx) palm.style.setProperty("--lean", dx > 0 ? "-19deg" : "9deg");
  }
  function showMeter() {
    get("growth").firstElementChild.style.transform = "scaleX(" + elapsed / totalMs + ")";
    get("grass-count").textContent = Math.floor((elapsed * 100) / totalMs) + " / 100";
  }
  function stopStroke() {
    cancelAnimationFrame(keyboardFrame);
    stroke = null;
    grass.classList.remove("rubbing");
  }
  function brush(x, y, dx, dt) {
    placeHand(x, y, dx);
    if (!dt || elapsed === totalMs) return;
    const previous = elapsed;
    elapsed = Math.min(totalMs, elapsed + dt);
    grass.classList.add("started", "rubbing");
    showMeter();
    lightsAt(x, y);
    if (Math.floor((previous * 10) / totalMs) !== Math.floor((elapsed * 10) / totalMs)) knock();
    if (elapsed === totalMs) {
      stopStroke();
      bounce();
      setTimeout(showCrystal, 800);
    }
  }

  get("future").onclick = () => {
    bounce();
    elapsed = lastGlow = 0;
    nextPhoto = 400;
    grass.classList.remove("started");
    palm.removeAttribute("style");
    showMeter();
    screenStep("grass", "touch grass.", "meadow", "grass");
  };
  grass.onpointerdown = (e) => {
    if (stroke || elapsed === totalMs || e.button !== 0) return;
    grass.setPointerCapture(e.pointerId);
    const rect = grass.getBoundingClientRect();
    const x = e.clientX - rect.left,
      y = e.clientY - rect.top;
    stroke = { id: e.pointerId, x, y, time: e.timeStamp };
    grass.classList.add("rubbing");
    placeHand(x, y, 0);
  };
  grass.onpointermove = (e) => {
    if (!stroke || e.pointerId !== stroke.id) return;
    const r = grass.getBoundingClientRect();
    const x = e.clientX - r.left,
      y = e.clientY - r.top;
    const dx = x - stroke.x,
      dy = y - stroke.y;
    if (dx === 0 && dy === 0) return;
    const inside = x >= 0 && x <= r.width && y >= 0 && y <= r.height;
    // Count intervals between actual movements, never a stationary press
    // or the time spent off the grass before the pointer returns.
    const delta = e.timeStamp - stroke.time;
    const active = inside && !stroke.outside && delta > 0 && delta <= 150;
    Object.assign(stroke, { x, y, time: e.timeStamp, outside: !inside });
    brush(x, y, dx, active ? delta : 0);
  };
  grass.onpointerup =
    grass.onpointercancel =
    grass.onlostpointercapture =
      (e) => {
        if (e.pointerId === stroke?.id) stopStroke();
      };
  // A held arrow sweeps the hand continuously for keyboard users.
  grass.onkeydown = (e) => {
    if (!e.key.startsWith("Arrow")) return;
    e.preventDefault();
    if (stroke || elapsed === totalMs) return;
    stroke = { key: e.key, time: performance.now() };
    function sweep(now) {
      if (!stroke?.key) return;
      const dt = clamp(now - stroke.time, 100);
      stroke.time = now;
      const phase = elapsed / 440;
      const sign = ["ArrowLeft", "ArrowUp"].includes(stroke.key) ? -1 : 1;
      brush(
        grass.clientWidth * (0.5 + 0.32 * sign * Math.sin(phase)),
        grass.clientHeight * (0.5 + 0.19 * Math.sin(phase * 2)),
        sign * Math.cos(phase),
        dt,
      );
      if (stroke) keyboardFrame = requestAnimationFrame(sweep);
    }
    keyboardFrame = requestAnimationFrame(sweep);
  };
  grass.onkeyup = (e) => {
    if (stroke?.key === e.key) stopStroke();
  };
  grass.onblur = () => {
    if (stroke?.key) stopStroke();
  };

  const crystal = get("crystal");
  const orb = crystal.querySelector(".orb-body");
  const sky = crystal.querySelector(".sky");
  let shake = null,
    revealing = false;
  for (let i = 0; i < 18; i++) {
    const star = document.createElement("i");
    star.style.cssText =
      "left:" + random(19, 81) + "%;top:" + random(19, 81) + "%;width:" + random(1, 4) + "%";
    sky.append(star);
  }
  function showCrystal() {
    clearField();
    revealing = false;
    crystal.classList.remove("revealing");
    crystal.disabled = false;
    get("reading").hidden = true;
    screenStep("shake", "shake this", "oracle", "crystal");
  }
  function releaseBall() {
    shake = null;
    crystal.classList.remove("held");
    orb.style.transform = sky.style.transform = "";
  }
  function reveal() {
    if (revealing || main.dataset.step !== "shake") return;
    revealing = true;
    releaseBall();
    crystal.classList.add("revealing");
    bounce();
    if (!motion.matches) {
      orb.animate(
        [0, -12, 10, -8, 6, -3, 1, 0].map((a) => ({
          transform: "translateX(" + a + "%) rotate(" + a + "deg)",
        })),
        { duration: 740, easing: "ease-out" },
      );
      sky.animate(
        [
          { transform: "rotate(-30deg)" },
          { transform: "rotate(90deg) scale(1.32)" },
          { transform: "rotate(0)" },
        ],
        { duration: 900, easing: "ease-out" },
      );
    }
    setTimeout(
      () => {
        crystal.disabled = true;
        get("reading").hidden = false;
        screenStep("fortune", "of course, sometimes you’re right.", "oracle");
      },
      motion.matches ? 150 : 950,
    );
  }
  crystal.onpointerdown = (e) => {
    if (shake || revealing || e.button !== 0) return;
    crystal.setPointerCapture(e.pointerId);
    shake = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      originX: e.clientX,
      originY: e.clientY,
      travel: 0,
      dx: 0,
      dy: 0,
      turns: 0,
    };
    crystal.classList.add("held");
  };
  crystal.onpointermove = (e) => {
    if (e.pointerId !== shake?.id) return;
    const dx = e.clientX - shake.x,
      dy = e.clientY - shake.y;
    const offsetX = e.clientX - shake.originX,
      offsetY = e.clientY - shake.originY;
    shake.travel = Math.max(shake.travel, Math.hypot(offsetX, offsetY));
    const tx = 42 * Math.tanh(offsetX / 70),
      ty = 32 * Math.tanh(offsetY / 70);
    if (!motion.matches) {
      orb.style.transform = "translate(" + tx + "px," + ty + "px) rotate(" + tx * 0.35 + "deg)";
      sky.style.transform = "rotate(" + -tx * 1.2 + "deg) translateY(" + -ty * 0.3 + "px)";
    }
    // Three distinct strokes with two reversals, in any direction.
    if (Math.hypot(dx, dy) < Math.min(28, crystal.clientWidth * 0.11)) return;
    if (dx * shake.dx + dy * shake.dy < 0) {
      shake.turns++;
      knock();
    }
    Object.assign(shake, { x: e.clientX, y: e.clientY, dx, dy });
    if (shake.turns >= 2) reveal();
  };
  crystal.onpointerup = (e) => {
    if (e.pointerId !== shake?.id) return;
    const tap = shake.travel < 7;
    releaseBall();
    if (tap) reveal();
  };
  crystal.onpointercancel = crystal.onlostpointercapture = (e) => {
    if (e.pointerId === shake?.id) releaseBall();
  };
  crystal.onclick = (e) => {
    if (e.detail === 0) reveal();
  };
  get("after-ball").onclick = showGallery;
  function pauseGestures() {
    stopStroke();
    releaseBall();
  }
  window.addEventListener("blur", pauseGestures);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pauseGestures();
  });
})();
