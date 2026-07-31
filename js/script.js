(() => {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => document.querySelectorAll(s);

  /* ---------------- helpers ---------------- */
  const esc = (t) =>
    String(t).replace(/[&<>"']/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
    );

  const heroName = $("#heroName");
  const heroSub = $("#heroSub");
  const leadMsg = $("#leadMsg");
  const footerName = $("#footerName");
  const footerDate = $("#footerDate");

  function applyConfig() {
    const her = CONFIG.herName || "My Love";
    const your = CONFIG.yourName || "";

    heroName.textContent = her;
    heroSub.textContent = CONFIG.occasionDate
      ? `since ${esc(CONFIG.occasionDate)} — every day with you is my favourite`
      : "and every day with you is my favourite";

    leadMsg.innerHTML = `${her}, I made this little page just for you. Open it whenever you need a reminder that someone out there thinks you're absolutely the best.`;

    footerName.textContent = your || "someone who loves you";

    if (CONFIG.occasionDate) {
      footerDate.textContent = `Made for ${her} \u2014 ${esc(CONFIG.occasionDate)}`;
    }

    document.title = `For ${her}`;
  }

  /* ---------------- quotes ---------------- */
  function buildQuotes() {
    const list = $("#quoteList");
    list.innerHTML = "";
    CONFIG.messages.forEach((msg, i) => {
      const div = document.createElement("div");
      div.className = "quote-item";
      div.style.animationDelay = `${i * 0.15}s`;
      div.textContent = msg;
      list.appendChild(div);
    });
  }

  /* ---------------- album ---------------- */
  function buildAlbum() {
    const album = $("#album");
    album.innerHTML = "";
    CONFIG.album.forEach((photo) => {
      const fig = document.createElement("figure");
      fig.className = "polaroid";
      const img = document.createElement("img");
      img.src = photo.src;
      img.alt = photo.caption || "photo";
      img.loading = "lazy";
      fig.appendChild(img);
      const cap = document.createElement("figcaption");
      cap.textContent = photo.caption || "";
      fig.appendChild(cap);
      album.appendChild(fig);
    });
  }

  /* ---------------- letter ---------------- */
  function buildLetter() {
    const body = $("#letterBody");
    body.innerHTML = "";
    CONFIG.letter.forEach((para) => {
      const p = document.createElement("p");
      const replaced = para.replace("[NAME]", CONFIG.herName || "my love").replace("[YOUR NAME]", CONFIG.yourName || "");
      if (para.trim() === CONFIG.yourName || para.includes("[YOUR NAME]")) {
        p.className = "signoff";
      }
      p.textContent = replaced;
      body.appendChild(p);
    });
  }

  /* ---------------- password gate (optional) ---------------- */
  let unlocked = true;

  async function gate() {
    if (!CONFIG.password) return;
    let tries = 0;
    while (tries < 3) {
      const guess = prompt("This page is private. Enter the password:");
      if (guess === null) return; // they closed the prompt -> stay on envelope
      if (guess === CONFIG.password) {
        unlocked = true;
        return;
      }
      tries++;
      alert("Nope, not that one. Try again?");
    }
    location.reload();
  }

  /* ---------------- envelope ---------------- */
  const envelope = $(".envelope");
  const envelopeScreen = $("#envelopeScreen");
  const mainScreen = $("#mainScreen");

  async function openEnvelope() {
    if (envelope.classList.contains("flap-open")) return;

    await gate();
    if (!unlocked) return;

    envelope.classList.add("flap-open");
    await new Promise((r) => setTimeout(r, 750));
    envelope.classList.add("paper-up");

    await new Promise((r) => setTimeout(r, 900));
    envelopeScreen.classList.add("hidden");
    mainScreen.classList.remove("hidden");

    revealOnScroll();
    window.scrollTo({ top: 0 });
    if (CONFIG.song.enabled) startMusic();
    setTimeout(revealOnScroll, 100);
  }

  envelopeScreen.addEventListener("click", openEnvelope);

  /* ---------------- reveal on scroll ---------------- */
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) e.target.classList.add("visible");
      });
    },
    { threshold: 0.12 }
  );

  function revealOnScroll() {
    $$(".section").forEach((s) => io.observe(s));
  }

  /* ---------------- music ---------------- */
  const audio = new Audio();
  audio.loop = true;
  const musicBtn = $("#musicBtn");

  function startMusic() {
    if (!CONFIG.song.src) return;
    audio.src = CONFIG.song.src;
    audio.play().catch(() => {});
    musicBtn.classList.remove("hidden");
    musicBtn.classList.add("playing");
  }

  musicBtn.addEventListener("click", () => {
    if (audio.paused) {
      audio.play().catch(() => {});
      musicBtn.classList.add("playing");
      musicBtn.title = "Pause";
    } else {
      audio.pause();
      musicBtn.classList.remove("playing");
      musicBtn.title = "Play";
    }
  });

  /* ---------------- floating hearts ---------------- */
  const canvas = $("#hearts");
  const ctx = canvas.getContext("2d");
  let W, H;
  let hearts = [];

  function resize() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }

  const COLORS = ["#f26d8d", "#ff9eb0", "#e8b64c", "#ffc3cf"];

  function spawnHeart() {
    hearts.push({
      x: Math.random() * W,
      y: H + 30,
      size: 8 + Math.random() * 16,
      speed: 0.6 + Math.random() * 1.4,
      sway: Math.random() * Math.PI * 2,
      swaySpeed: 0.02 + Math.random() * 0.03,
      alpha: 0.5 + Math.random() * 0.5,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
    });
    if (hearts.length > 60) hearts.shift();
  }

  function drawHeart(x, y, s, alpha, color) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.3);
    ctx.bezierCurveTo(x, y, x - s / 2, y, x - s / 2, y + s * 0.3);
    ctx.bezierCurveTo(x - s / 2, y + s * 0.65, x, y + s * 0.8, x, y + s);
    ctx.bezierCurveTo(x, y + s * 0.8, x + s / 2, y + s * 0.65, x + s / 2, y + s * 0.3);
    ctx.bezierCurveTo(x + s / 2, y, x, y, x, y + s * 0.3);
    ctx.fill();
    ctx.restore();
  }

  function tick() {
    ctx.clearRect(0, 0, W, H);
    for (let i = hearts.length - 1; i >= 0; i--) {
      const h = hearts[i];
      h.y -= h.speed;
      h.sway += h.swaySpeed;
      const sx = h.x + Math.sin(h.sway) * 18;
      drawHeart(sx, h.y, h.size, h.alpha, h.color);
      if (h.y < -40) hearts.splice(i, 1);
    }
    requestAnimationFrame(tick);
  }

  /* ---------------- init ---------------- */
  resize();
  window.addEventListener("resize", resize);
  setInterval(() => { if (document.visibilityState === "visible") spawnHeart(); }, 700);
  for (let i = 0; i < 14; i++) spawnHeart();
  tick();

  applyConfig();
  buildQuotes();
  buildAlbum();
  buildLetter();

  if (CONFIG.song.enabled) musicBtn.classList.remove("hidden");
})();
