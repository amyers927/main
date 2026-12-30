// One piece of muck per press. More pieces fit along the middle of the brain.
(() => {
  const rows = [6, 10, 12, 14, 14, 14, 12, 10, 8];
  const total = rows.reduce((sum, size) => sum + size, 0);
  const wash = get("wash");
  const muck = get("muck");
  const meter = get("wash-meter");
  const stop = get("stop");
  const next = get("washed");
  let squash;

  function cover() {
    const pieces = [];
    rows.forEach((size, row) => {
      for (let col = 0; col < size; col++) {
        const spacing = [7.6, 7.5, 7.35, 6.9, 6.9, 6.9, 7.85, 8.35, 7.1][row];
        const x = 50 + (col - (size - 1) / 2) * spacing + random(-0.7, 0.7);
        const y = 7 + row * 10.75 + random(-1, 1);
        const piece = document.createElement("i");
        piece.style.left = x + "%";
        piece.style.top = y + "%";
        piece.style.width = random(12.6, 15.6) + "%";
        piece.style.rotate = random(-36, 36) + "deg";
        piece.style.borderRadius = [0, 1, 2, 3].map(() => random(33, 60) + "%").join(" ");
        // Loose waves starting near the top leave plenty to see on every tap.
        pieces.push({ piece, order: y + random(-24, 24) });
      }
    });
    pieces.sort((a, b) => b.order - a.order);
    muck.replaceChildren(...pieces.map(({ piece }) => piece));
  }
  function progress() {
    const count = total - muck.childElementCount;
    meter.setAttribute("aria-valuenow", count);
    meter.querySelector("i").style.transform = "scaleX(" + count / total + ")";
    meter.querySelector("span").textContent = count + " / " + total;
    return count;
  }
  get("pause").onclick = () => {
    bounce();
    wash.classList.remove("clean");
    get("pink").alt = "A brain covered in dark muck";
    next.hidden = true;

    stop.hidden = false;
    stop.disabled = false;
    cover();
    progress();
    screenStep("cleanup", "let’s clean it up:", "cleanup", "stop");
  };

  function pop(piece, done) {
    if (motion.matches) return;
    squash?.cancel();
    squash = wash
      .querySelector(".mind")
      .animate(
        [
          { transform: "scale(1)" },
          { transform: "scale(1.04,.92)", offset: 0.16 },
          { transform: done ? "scale(1.11)" : "scale(.98,1.04)", offset: 0.48 },
          { transform: "scale(1)" },
        ],
        { duration: done ? 620 : 210, easing: "ease-out" },
      );
    if (effects.ariaPressed !== "true") return;
    piece.className = "fleck";
    wash.append(piece);
    const dx = random(-68, 68);
    const fly = piece.animate(
      [
        { opacity: 1, transform: "scale(.9)" },
        { opacity: 0.95, transform: "translate(" + dx * 0.58 + "px,-38px) scale(.72)", offset: 0.35 },
        { opacity: 0, transform: "translate(" + dx + "px,28px) scale(.15)" },
      ],
      { duration: 380, easing: "ease-out" },
    );
    fly.onfinish = () => piece.remove();
  }
  // Holding down a key or continuing to tap through the reveal shouldn't skip a step.
  stop.onkeydown = next.onkeydown = (e) => {
    if (e.repeat && (e.key === "Enter" || e.key === " ")) e.preventDefault();
  };
  stop.onclick = () => {
    const piece = muck.lastElementChild;
    if (!piece || main.dataset.step !== "cleanup") return;
    piece.remove();
    const count = progress();
    if (count % 10 === 0) bounce();
    else knock();
    pop(piece, count === total);
    if (count !== total) return;
    stop.disabled = true;
    wash.classList.add("clean");
    get("pink").alt = "A shiny, smiling pink brain";
    setTimeout(() => {
      stop.hidden = true;
      next.hidden = false;
      next.focus({ preventScroll: true });
    }, 900);
  };
})();
