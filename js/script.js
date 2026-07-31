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

  function applyConfig() {
    const her = CONFIG.herName || "My Love";
    const your = CONFIG.yourName || "";

    heroName.textContent = her;
    heroSub.textContent = CONFIG.occasionDate
      ? `since ${esc(CONFIG.occasionDate)} — every day with you is my favourite`
      : "and every day with you is my favourite";

    leadMsg.innerHTML = `${her}, I made this little page just for you. Open it whenever you need a reminder that someone out there thinks you're absolutely the best.`;

    footerName.textContent = your || "someone who loves you";

    document.title = `For ${her}`;
  }

  /* ---------------- scratch cards ---------------- */
  const scratchItems = [];

  function drawFoil(ctx, w, h) {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, "#f97b92");
    g.addColorStop(0.4, "#e85674");
    g.addColorStop(0.7, "#f97b92");
    g.addColorStop(1, "#e85674");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = "rgba(255,255,255,0.28)";
    ctx.lineWidth = 5;
    for (let x = -h; x < w + h; x += 30) {
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.lineTo(x + h, 0);
      ctx.stroke();
    }

    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "rgba(255,255,255,0.95)";
    ctx.font = `700 ${Math.round(w * 0.07)}px Nunito, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("SCRATCH \u2665", w / 2, h / 2 - h * 0.12);
    ctx.font = `600 ${Math.round(w * 0.045)}px Nunito, sans-serif`;
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.fillText("drag to reveal", w / 2, h / 2 + h * 0.18);
  }

  function setupScratch(card, canvas) {
    const w = card.clientWidth;
    const h = card.clientHeight;
    if (!w || !h) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawFoil(ctx, w, h);

    let scratching = false;
    let lastX = 0;
    let lastY = 0;
    let scrubbed = 0;

    const pos = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };

    const reveal = () => {
      if (!card.classList.contains("revealed")) {
        card.classList.add("revealed");
      }
    };

    const checkProgress = () => {
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      const total = data.length / 4;
      let cleared = 0;
      for (let i = 3; i < data.length; i += 4) {
        if (data[i] === 0) cleared++;
      }
      if (cleared / total >= 0.45) reveal();
    };

    const erase = (x, y) => {
      if (card.classList.contains("revealed")) return;
      ctx.globalCompositeOperation = "destination-out";
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = Math.max(18, w / 6);
      ctx.beginPath();
      ctx.moveTo(lastX, lastY);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, ctx.lineWidth / 2, 0, Math.PI * 2);
      ctx.fill();
      lastX = x;
      lastY = y;
      if (++scrubbed % 4 === 0) checkProgress();
    };

    const startErase = (e) => {
      scratching = true;
      canvas.setPointerCapture(e.pointerId);
      const { x, y } = pos(e);
      lastX = x;
      lastY = y;
      erase(x, y);
    };

    const stopErase = () => {
      if (scratching) {
        scratching = false;
        checkProgress();
      }
    };

    canvas.addEventListener("pointerdown", startErase);
    canvas.addEventListener("pointermove", (e) => {
      if (scratching) {
        const { x, y } = pos(e);
        erase(x, y);
      }
    });
    canvas.addEventListener("pointerup", stopErase);
    canvas.addEventListener("pointercancel", stopErase);
    canvas.addEventListener("pointerleave", stopErase);
  }

  function buildScratchCards() {
    const list = $("#scratchList");
    list.innerHTML = "";
    scratchItems.length = 0;
    CONFIG.messages.forEach((msg, i) => {
      const card = document.createElement("div");
      card.className = "scratch-card";
      card.style.animationDelay = `${i * 0.12}s`;

      const msgDiv = document.createElement("div");
      msgDiv.className = "scratch-message";
      msgDiv.textContent = msg;

      const canvas = document.createElement("canvas");

      card.appendChild(msgDiv);
      card.appendChild(canvas);
      list.appendChild(card);

      scratchItems.push({ card, canvas });
    });
  }

  function initScratch() {
    scratchItems.forEach(({ card, canvas }) => {
      if (card.classList.contains("revealed")) return;
      setupScratch(card, canvas);
    });
  }

  window.addEventListener("resize", () => {
    requestAnimationFrame(initScratch);
  });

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

  /* ---------------- password gate ---------------- */
  const lockScreen = $("#lockScreen");
  const lockInput = $("#lockInput");
  const lockBtn = $("#lockBtn");
  const lockError = $("#lockError");

  let unlocked = false;

  function tryUnlock() {
    if (!CONFIG.password) {
      unlocked = true;
      lockScreen.classList.add("hidden");
      return;
    }
    if (lockInput.value === CONFIG.password) {
      unlocked = true;
      lockScreen.classList.add("hidden");
      lockInput.value = "";
    } else {
      lockInput.value = "";
      lockError.classList.remove("hidden");
      lockInput.focus();
      lockInput.classList.add("shake");
      setTimeout(() => lockInput.classList.remove("shake"), 400);
    }
  }

  lockBtn.addEventListener("click", tryUnlock);
  lockInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") tryUnlock();
  });
  lockInput.addEventListener("input", () => lockError.classList.add("hidden"));

  /* ---------------- envelope ---------------- */
  const envelope = $(".envelope");
  const envelopeScreen = $("#envelopeScreen");
  const mainScreen = $("#mainScreen");

  async function openEnvelope() {
    if (!unlocked) return;
    if (envelope.classList.contains("flap-open")) return;

    envelope.classList.add("flap-open");
    await new Promise((r) => setTimeout(r, 750));
    envelope.classList.add("paper-up");

    await new Promise((r) => setTimeout(r, 900));
    envelopeScreen.classList.add("hidden");
    mainScreen.classList.remove("hidden");

    requestAnimationFrame(initScratch);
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

  /* ---------------- music (YouTube) ---------------- */
  const musicBtn = $("#musicBtn");
  const playBtn = $("#playBtn");
  const disc = $("#disc");
  const progress = $("#progress");
  const progressFill = $("#progressFill");
  const timeCur = $("#timeCur");
  const timeDur = $("#timeDur");
  const songTitle = $("#songTitle");
  const songArtist = $("#songArtist");
  const songNote = $("#songNote");

  let ytPlayer = null;
  let ytReady = false;
  let songStarted = false;
  let ytProgTimer = null;

  function fmtTime(sec) {
    if (!isFinite(sec)) return "0:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, "0")}`;
  }

  function setPlaying(isPlaying) {
    playBtn.innerHTML = isPlaying ? "&#10074;&#10074;" : "&#9658;";
    playBtn.title = isPlaying ? "Pause" : "Play";
    musicBtn.classList.toggle("playing", isPlaying);
    musicBtn.innerHTML = isPlaying ? "&#10074;&#10074;" : "&#9835;";
    disc.classList.toggle("spinning", isPlaying);
  }

  function startMusic() {
    if (ytReady && ytPlayer) {
      ytPlayer.playVideo();
    }
  }

  function toggleMusic() {
    if (!ytReady || !ytPlayer) return;
    const state = ytPlayer.getPlayerState();
    if (state === 1) {
      ytPlayer.pauseVideo();
    } else {
      ytPlayer.playVideo();
    }
  }

  function updateYtProgress() {
    if (!ytReady || !ytPlayer) return;
    const cur = ytPlayer.getCurrentTime() || 0;
    const dur = ytPlayer.getDuration() || 0;
    timeCur.textContent = fmtTime(cur);
    timeDur.textContent = fmtTime(dur);
    if (dur) progressFill.style.width = `${(cur / dur) * 100}%`;
  }

  playBtn.addEventListener("click", toggleMusic);
  musicBtn.addEventListener("click", toggleMusic);

  progress.addEventListener("click", (e) => {
    if (!ytReady || !ytPlayer) return;
    const dur = ytPlayer.getDuration();
    if (!dur) return;
    const r = progress.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    ytPlayer.seekTo(ratio * dur, true);
    progressFill.style.width = `${ratio * 100}%`;
  });

  if (CONFIG.song.title) songTitle.textContent = CONFIG.song.title;
  if (CONFIG.song.artist) songArtist.textContent = CONFIG.song.artist;
  if (CONFIG.song.note) songNote.textContent = CONFIG.song.note;

  if (CONFIG.song.enabled) musicBtn.classList.remove("hidden");

  function initYtPlayer() {
    if (typeof YT === "undefined" || !YT.Player || !CONFIG.song.youtubeId) return;
    ytPlayer = new YT.Player("ytPlayer", {
      width: "1",
      height: "1",
      videoId: CONFIG.song.youtubeId,
      playerVars: {
        autoplay: 0,
        controls: 0,
        disablekb: 1,
        fs: 0,
        rel: 0,
        loop: 1,
        playlist: CONFIG.song.youtubeId,
        playsinline: 1,
      },
      events: {
        onReady: () => {
          ytReady = true;
          timeDur.textContent = fmtTime(ytPlayer.getDuration());
        },
        onStateChange: (e) => {
          if (e.data === YT.PlayerState.PLAYING) {
            setPlaying(true);
            clearInterval(ytProgTimer);
            ytProgTimer = setInterval(updateYtProgress, 300);
          } else if (e.data === YT.PlayerState.PAUSED) {
            setPlaying(false);
            clearInterval(ytProgTimer);
          } else if (e.data === YT.PlayerState.ENDED) {
            ytPlayer.seekTo(0, true);
            ytPlayer.playVideo();
            setPlaying(true);
            clearInterval(ytProgTimer);
            ytProgTimer = setInterval(updateYtProgress, 300);
          }
        },
      },
    });
  }

  const songSection = document.querySelector(".song-section");
  if (songSection && CONFIG.song.youtubeId) {
    const songIO = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting && !songStarted) {
            songStarted = true;
            songIO.disconnect();
            setTimeout(startMusic, 150);
          }
        });
      },
      { threshold: 0.3 }
    );
    songIO.observe(songSection);
  }

  window.addEventListener("load", initYtPlayer);
  if (document.readyState === "complete") initYtPlayer();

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
  buildScratchCards();
  buildAlbum();
  buildLetter();

  if (CONFIG.song.enabled) musicBtn.classList.remove("hidden");

  if (!CONFIG.password) {
    unlocked = true;
    lockScreen.classList.add("hidden");
  }
})();
