(() => {
  const introStage = document.getElementById("introStage");
  const fullCanvas = document.getElementById("fullCanvas");
  const startBtn = document.getElementById("startBtn");
  const reorganizeBtn = document.getElementById("reorganizeBtn");
  const letterBtn = document.getElementById("letterBtn");
  const letterScreen = document.getElementById("letterScreen");
  const quoteScreen = document.getElementById("quoteScreen");
  const paraLabel = document.getElementById("paraLabel");
  const downloadBtn = document.getElementById("downloadBtn");
  const replayBtn = document.getElementById("replayBtn");
  const letterPaper = document.getElementById("letterPaper");

  if (!fullCanvas || !startBtn || !reorganizeBtn || !letterBtn || !paraLabel || !quoteScreen) return;
  if (!downloadBtn || !replayBtn || !letterPaper) return;

  const fctx = fullCanvas.getContext("2d", { alpha: false, desynchronized: true });
  if (!fctx) return;

  const NAME = "ALISSON";
  const FONT = "Georgia, 'Times New Roman', serif";
  const COLORS = ["#ff4d6d", "#ff6b8a", "#ff8fa3", "#ff5c7a", "#e83e6a"];

  let phase = "title";
  let movingHearts = [];
  let fullW = 0;
  let fullH = 0;
  let floodStart = 0;
  let floodAnimId = 0;
  let floodDone = false;
  let reorgStart = 0;
  let floodHearts = [];
  let spawnPlan = [];
  let sprites = [];
  let heartSprite = null; // corazón completo hecho de A's (una imagen)

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  function easeInOutQuad(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }

  function easeOutBack(t) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  function heartPoint(t) {
    const x = 16 * Math.pow(Math.sin(t), 3);
    const y = -(
      13 * Math.cos(t) -
      5 * Math.cos(2 * t) -
      2 * Math.cos(3 * t) -
      Math.cos(4 * t)
    );
    return { x: x / 17, y: y / 17 };
  }

  function pickColorIndex(i) {
    return i % COLORS.length;
  }

  function buildSprites() {
    const size = 64;
    sprites = COLORS.map(function (color) {
      const c = document.createElement("canvas");
      c.width = size;
      c.height = size;
      const ctx = c.getContext("2d");
      ctx.fillStyle = color;
      ctx.font = "700 48px " + FONT;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("A", size / 2, size / 2 + 1);
      return c;
    });

    // Sprite de un corazón formado por letras A (nítido también en tamaño pequeño)
    const hs = 128;
    heartSprite = document.createElement("canvas");
    heartSprite.width = hs;
    heartSprite.height = hs;
    const hctx = heartSprite.getContext("2d");
    const scale = hs * 0.4;
    const cx = hs / 2;
    const cy = hs / 2 + 6;
    hctx.textAlign = "center";
    hctx.textBaseline = "middle";

    const outline = 16;
    for (let i = 0; i < outline; i++) {
      const t = (i / outline) * Math.PI * 2;
      const p = heartPoint(t);
      hctx.fillStyle = COLORS[i % COLORS.length];
      hctx.font = "700 " + Math.max(12, hs * 0.13) + "px " + FONT;
      hctx.fillText("A", cx + p.x * scale, cy + p.y * scale);
    }
    for (let r = 0.35; r <= 0.75; r += 0.2) {
      const inner = 8;
      for (let i = 0; i < inner; i++) {
        const t = (i / inner) * Math.PI * 2 + r;
        const p = heartPoint(t);
        hctx.fillStyle = COLORS[(i + 3) % COLORS.length];
        hctx.font = "700 " + Math.max(9, hs * 0.1) + "px " + FONT;
        hctx.fillText("A", cx + p.x * scale * r, cy + p.y * scale * r);
      }
    }
  }

  function resizeFull() {
    fullW = window.innerWidth;
    fullH = window.innerHeight;
    fullCanvas.width = fullW;
    fullCanvas.height = fullH;
    fullCanvas.style.width = fullW + "px";
    fullCanvas.style.height = fullH + "px";
    fctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  function makeHeartCluster(cx, cy, scale, colorSeed) {
    const parts = [];
    const outline = 8;
    for (let i = 0; i < outline; i++) {
      const t = (i / outline) * Math.PI * 2;
      const p = heartPoint(t);
      parts.push({
        ox: p.x * scale,
        oy: p.y * scale,
        size: Math.max(10, scale * 0.36),
        colorIndex: pickColorIndex(colorSeed + i),
      });
    }
    return { cx: cx, cy: cy, scale: scale, parts: parts, born: 0, popDelay: 0 };
  }

  function buildSpawnPlan() {
    const plan = [];
    const cell = Math.max(52, Math.min(fullW, fullH) / 12);
    const cols = Math.ceil(fullW / cell) + 1;
    const rows = Math.ceil(fullH / cell) + 1;

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const jitterX = (Math.random() - 0.5) * cell * 0.5;
        const jitterY = (Math.random() - 0.5) * cell * 0.5;
        const scale = 16 + Math.random() * 26;
        const cx = col * cell + cell * 0.5 + jitterX;
        const cy = row * cell + cell * 0.5 + jitterY;
        plan.push({
          cx: clamp(cx, scale, fullW - scale),
          cy: clamp(cy, scale, fullH - scale),
          scale: scale,
          order: Math.random(),
        });
      }
    }

    const extras = Math.round(plan.length * 0.25);
    for (let i = 0; i < extras; i++) {
      const scale = 12 + Math.random() * 30;
      plan.push({
        cx: scale + Math.random() * (fullW - scale * 2),
        cy: scale + Math.random() * (fullH - scale * 2),
        scale: scale,
        order: Math.random(),
      });
    }

    plan.sort(function (a, b) {
      return a.order - b.order;
    });
    return plan;
  }

  function nameFont(size) {
    return "800 " + size + "px Arial Narrow, 'Helvetica Narrow', Arial, sans-serif";
  }

  /**
   * Muestrea la silueta de ALISSON letra por letra (más estrecha y legible).
   */
  function sampleNamePoints(heartSize) {
    const ow = Math.min(Math.floor(fullW * 0.96), 1400);
    const oh = Math.min(Math.floor(fullH * 0.36), 300);
    const offsetY = fullH * 0.34;
    const off = document.createElement("canvas");
    off.width = ow;
    off.height = oh;
    const octx = off.getContext("2d");

    const letters = NAME.split("");
    const slim = 0.58; // letras más angostas
    const fontSize = Math.min(ow / (letters.length * 0.55), oh * 0.82);
    octx.font = nameFont(fontSize);
    octx.textAlign = "left";
    octx.textBaseline = "middle";
    octx.fillStyle = "#fff";
    octx.lineJoin = "round";

    const widths = letters.map(function (ch) {
      return octx.measureText(ch).width * slim;
    });
    const gap = fontSize * 0.14;
    const total = widths.reduce(function (a, b) {
      return a + b;
    }, 0) + gap * (letters.length - 1);
    let cursorX = (ow - total) / 2;
    const midY = oh / 2;

    for (let i = 0; i < letters.length; i++) {
      const ch = letters[i];
      const thicken = Math.max(1, Math.round(fontSize * 0.02));
      octx.save();
      octx.translate(cursorX, midY);
      octx.scale(slim, 1);
      for (let dy = -thicken; dy <= thicken; dy++) {
        for (let dx = -thicken; dx <= thicken; dx++) {
          octx.fillText(ch, dx / slim, dy);
        }
      }
      octx.restore();
      cursorX += widths[i] + gap;
    }

    const data = octx.getImageData(0, 0, ow, oh).data;
    // Separación entre centros ≈ tamaño del corazón (letras nítidas, sin mancha)
    const step = Math.max(7, Math.round(heartSize * 0.72));
    const raw = [];

    for (let y = 0; y < oh; y += step) {
      for (let x = 0; x < ow; x += step) {
        if (data[(y * ow + x) * 4 + 3] > 140) {
          raw.push({
            x: (fullW - ow) / 2 + x,
            y: offsetY + y,
          });
        }
      }
    }

    // Si salieron pocos puntos, muestrear más fino
    if (raw.length < 180) {
      const fine = Math.max(5, step - 2);
      raw.length = 0;
      for (let y = 0; y < oh; y += fine) {
        for (let x = 0; x < ow; x += fine) {
          if (data[(y * ow + x) * 4 + 3] > 140) {
            raw.push({
              x: (fullW - ow) / 2 + x,
              y: offsetY + y,
            });
          }
        }
      }
    }

    for (let i = raw.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      const tmp = raw[i];
      raw[i] = raw[j];
      raw[j] = tmp;
    }

    paraLabel.style.top = Math.max(16, offsetY - 52) + "px";
    return raw;
  }

  function drawSprite(ctx, colorIndex, x, y, size) {
    const spr = sprites[colorIndex];
    const half = size * 0.5;
    ctx.drawImage(spr, x - half, y - half, size, size);
  }

  function drawHeartSprite(ctx, x, y, size) {
    const half = size * 0.5;
    ctx.drawImage(heartSprite, x - half, y - half, size, size);
  }

  function paintFloodFrame(now) {
    fctx.fillStyle = "#000";
    fctx.fillRect(0, 0, fullW, fullH);

    for (let h = 0; h < floodHearts.length; h++) {
      const heart = floodHearts[h];
      const age = now - heart.born - heart.popDelay;
      if (age <= 0) continue;
      const local = age < 420 ? age / 420 : 1;
      const e = local < 1 ? easeOutBack(local) : 1;

      for (let i = 0; i < heart.parts.length; i++) {
        const part = heart.parts[i];
        drawSprite(
          fctx,
          part.colorIndex,
          heart.cx + part.ox * e,
          heart.cy + part.oy * e,
          part.size * (0.4 + 0.6 * Math.min(1, local))
        );
      }
    }
  }

  function startFlood() {
    if (phase !== "title") return;
    cancelAnimationFrame(floodAnimId);
    phase = "flood";
    floodDone = false;
    reorganizeBtn.classList.remove("visible");
    letterBtn.classList.remove("visible");
    paraLabel.classList.remove("visible");

    introStage.classList.add("fade-out");
    setTimeout(function () {
      introStage.classList.add("hidden");
    }, 550);

    if (!sprites.length) buildSprites();
    resizeFull();
    fullCanvas.classList.add("active");
    fullCanvas.setAttribute("aria-hidden", "false");

    floodHearts = [];
    spawnPlan = buildSpawnPlan();
    floodStart = 0;
    floodAnimId = requestAnimationFrame(drawFlood);
  }

  function drawFlood(now) {
    if (!floodStart) floodStart = now;
    const elapsed = now - floodStart;
    const SPAWN_MS = 2400;
    const spawnProgress = clamp(elapsed / SPAWN_MS, 0, 1);
    const desired = (spawnProgress * spawnPlan.length) | 0;

    while (floodHearts.length < desired) {
      const spec = spawnPlan[floodHearts.length];
      const heart = makeHeartCluster(spec.cx, spec.cy, spec.scale, floodHearts.length * 3);
      heart.born = now;
      heart.popDelay = 20 + Math.random() * 80;
      floodHearts.push(heart);
    }

    paintFloodFrame(now);

    if (spawnProgress >= 1 && elapsed > SPAWN_MS + 500 && !floodDone) {
      floodDone = true;
      phase = "wait";
      paintFloodFrame(now + 1000);
      reorganizeBtn.classList.add("visible");
      return;
    }

    floodAnimId = requestAnimationFrame(drawFlood);
  }

  /** Los corazones enteros (hechos de A) se mueven a formar el nombre */
  function buildMovingHearts(targets, endSize) {
    const list = [];

    for (let i = 0; i < targets.length; i++) {
      const src = floodHearts[i % floodHearts.length];
      const t = targets[i];
      const startX = src.cx + (Math.random() - 0.5) * 30;
      const startY = src.cy + (Math.random() - 0.5) * 30;
      const startSize = src.scale * 2.1;
      const end = endSize + (Math.random() - 0.5) * 1.5;

      list.push({
        startX: startX,
        startY: startY,
        targetX: t.x,
        targetY: t.y,
        startSize: startSize,
        endSize: end,
        delay: Math.random() * 0.18,
        parts: src.parts,
        useSprite: true,
        dx: t.x - startX,
        dy: t.y - startY,
        ds: end - startSize,
      });
    }

    return list;
  }

  function startReorganize() {
    if (phase !== "wait") return;
    phase = "reorg";
    reorganizeBtn.classList.remove("visible");
    letterBtn.classList.remove("visible");
    paraLabel.classList.remove("visible");
    cancelAnimationFrame(floodAnimId);

    // Corazones más pequeños + más cantidad = letras legibles
    const endSize = clamp(Math.min(fullW, fullH) * 0.018, 11, 15);
    const targets = sampleNamePoints(endSize);
    movingHearts = buildMovingHearts(targets, endSize);

    reorgStart = 0;
    floodAnimId = requestAnimationFrame(drawReorg);
  }

  function drawHeartAt(h, x, y, size, scaleParts) {
    // Preferir sprite de corazón de A's (se ve claramente como corazón)
    if (heartSprite && h.useSprite) {
      drawHeartSprite(fctx, x, y, size);
      return;
    }
    const s = scaleParts || 1;
    for (let i = 0; i < h.parts.length; i++) {
      const part = h.parts[i];
      drawSprite(
        fctx,
        part.colorIndex,
        x + part.ox * s,
        y + part.oy * s,
        part.size * s
      );
    }
  }

  function drawReorg(now) {
    if (!reorgStart) reorgStart = now;
    const elapsed = now - reorgStart;
    const DURATION = 4200;

    fctx.fillStyle = "#000";
    fctx.fillRect(0, 0, fullW, fullH);

    let allIn = true;
    const invDur = 1 / DURATION;

    for (let i = 0; i < movingHearts.length; i++) {
      const h = movingHearts[i];
      let local = (elapsed * invDur - h.delay) / (1 - h.delay * 0.4);
      if (local < 1) allIn = false;
      if (local <= 0) {
        drawHeartAt(h, h.startX, h.startY, h.startSize, 1);
        continue;
      }
      if (local > 1) local = 1;

      const e = easeInOutQuad(local);
      const x = h.startX + h.dx * e;
      const y = h.startY + h.dy * e;
      const size = h.startSize + h.ds * e;
      drawHeartAt(h, x, y, size, size / h.startSize);
    }

    if (allIn && elapsed > DURATION + 180) {
      phase = "done";
      drawIdleName();
      paraLabel.classList.add("visible");
      letterBtn.classList.add("visible");
      return;
    }

    floodAnimId = requestAnimationFrame(drawReorg);
  }

  function drawIdleName() {
    fctx.fillStyle = "#000";
    fctx.fillRect(0, 0, fullW, fullH);
    for (let i = 0; i < movingHearts.length; i++) {
      const h = movingHearts[i];
      drawHeartAt(h, h.targetX, h.targetY, h.endSize, h.endSize / h.startSize);
    }
  }

  function openLetter() {
    if (phase !== "done") return;
    phase = "quote";
    letterBtn.classList.remove("visible");
    paraLabel.classList.remove("visible");
    reorganizeBtn.classList.remove("visible");

    fullCanvas.style.transition = "opacity 0.7s ease";
    fullCanvas.style.opacity = "0";

    setTimeout(function () {
      fullCanvas.classList.remove("active");
      fullCanvas.style.opacity = "1";
      fullCanvas.style.transition = "";

      quoteScreen.hidden = false;
      quoteScreen.classList.remove("fade-out");
      void quoteScreen.offsetWidth;
      quoteScreen.classList.add("show");

      setTimeout(function () {
        quoteScreen.classList.add("fade-out");
        setTimeout(function () {
          quoteScreen.hidden = true;
          quoteScreen.classList.remove("show", "fade-out");
          letterScreen.hidden = false;
          letterScreen.classList.add("show");
          document.body.classList.add("letter-open");
          phase = "letter";
        }, 900);
      }, 3200);
    }, 700);
  }

  function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = text.split(/\s+/);
    let line = "";
    let yy = y;
    for (let n = 0; n < words.length; n++) {
      const test = line + words[n] + " ";
      if (ctx.measureText(test).width > maxWidth && n > 0) {
        ctx.fillText(line.trim(), x, yy);
        line = words[n] + " ";
        yy += lineHeight;
      } else {
        line = test;
      }
    }
    ctx.fillText(line.trim(), x, yy);
    return yy + lineHeight;
  }

  function downloadLetter() {
    if (downloadBtn.classList.contains("loading")) return;
    if (!window.jspdf || !window.jspdf.jsPDF) {
      alert("No se pudo cargar el generador de PDF.");
      return;
    }
    if (!window.CARTA_BG_DATA_URL) {
      alert("No se encontró el fondo de la carta.");
      return;
    }

    downloadBtn.classList.add("loading");

    const greetingEl = letterPaper.querySelector(".letter-greeting");
    const bodies = letterPaper.querySelectorAll(".letter-body");
    const signEl = letterPaper.querySelector(".letter-sign");
    const greeting = greetingEl ? greetingEl.textContent.trim() : "Princesa,";
    const sign = signEl ? signEl.textContent.trim() : "";

    // Data URL (no file://) → el canvas NO se contamina y se puede exportar
    const img = new Image();
    img.onload = function () {
      try {
        // Render a proporción carta (Letter 8.5×11) para móvil
        const w = 1275; // 8.5in * 150dpi
        const h = 1650; // 11in * 150dpi
        const out = document.createElement("canvas");
        out.width = w;
        out.height = h;
        const ctx = out.getContext("2d");

        ctx.fillStyle = "#f3e6d0";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        ctx.fillStyle = "rgba(255, 248, 235, 0.1)";
        ctx.fillRect(0, 0, w, h);

        // Contorno decorativo
        ctx.strokeStyle = "rgba(90, 55, 30, 0.35)";
        ctx.lineWidth = 2;
        ctx.strokeRect(28, 28, w - 56, h - 56);
        ctx.strokeStyle = "rgba(255, 240, 220, 0.25)";
        ctx.strokeRect(36, 36, w - 72, h - 72);

        const padX = 95;
        let y = 160;
        const maxW = w - padX * 2;

        ctx.textBaseline = "top";
        ctx.fillStyle = "#5a2e22";
        ctx.font = "400 78px 'Pinyon Script', 'Great Vibes', cursive";
        ctx.fillText(greeting, padX, y);
        y += 110;

        ctx.fillStyle = "#3f2a1d";
        ctx.font = "italic 36px 'Cormorant Garamond', Georgia, serif";
        bodies.forEach(function (p) {
          y = wrapText(ctx, p.textContent.trim().replace(/\s+/g, " "), padX, y, maxW, 52);
          y += 22;
        });

        y += 30;
        ctx.fillStyle = "#7a3b2e";
        ctx.font = "400 54px 'Pinyon Script', 'Great Vibes', cursive";
        ctx.fillText(sign, padX, y);

        const jpeg = out.toDataURL("image/jpeg", 0.93);
        const jsPDF = window.jspdf.jsPDF;
        const pdf = new jsPDF({
          orientation: "portrait",
          unit: "in",
          format: "letter", // tamaño carta (no oficio)
          compress: true,
        });
        const pageW = pdf.internal.pageSize.getWidth();
        const pageH = pdf.internal.pageSize.getHeight();
        pdf.addImage(jpeg, "JPEG", 0, 0, pageW, pageH);
        pdf.save("carta-inesperado.pdf");
      } catch (err) {
        console.error(err);
        alert("No se pudo generar el PDF. Intenta de nuevo.");
      } finally {
        downloadBtn.classList.remove("loading");
      }
    };
    img.onerror = function () {
      downloadBtn.classList.remove("loading");
      alert("No se pudo cargar el fondo de la carta.");
    };
    img.src = window.CARTA_BG_DATA_URL;
  }

  function restartAnimation() {
    cancelAnimationFrame(floodAnimId);
    phase = "title";
    floodDone = false;
    floodHearts = [];
    movingHearts = [];
    spawnPlan = [];
    musicStarted = false;

    document.body.classList.remove("letter-open");
    letterScreen.hidden = true;
    letterScreen.classList.remove("show");
    quoteScreen.hidden = true;
    quoteScreen.classList.remove("show", "fade-out");

    letterBtn.classList.remove("visible");
    reorganizeBtn.classList.remove("visible");
    paraLabel.classList.remove("visible");

    fullCanvas.classList.remove("active");
    fullCanvas.style.opacity = "1";
    fullCanvas.style.transition = "";
    fullCanvas.setAttribute("aria-hidden", "true");

    if (bgMusic) {
      bgMusic.pause();
      bgMusic.currentTime = 0;
    }
    if (spotifyPlayer) spotifyPlayer.classList.remove("is-playing", "is-muted");
    if (musicLabel) musicLabel.textContent = "Sabor a mí";

    introStage.classList.remove("hidden", "fade-out");
    window.scrollTo(0, 0);
  }

  const bgMusic = document.getElementById("bgMusic");
  const spotifyPlayer = document.getElementById("spotifyPlayer");
  const spotifyToggle = document.getElementById("spotifyToggle");
  const musicLabel = document.getElementById("musicLabel");

  let musicStarted = false;

  function setMusicPlayingUI(playing) {
    if (!spotifyPlayer || !spotifyToggle) return;
    spotifyPlayer.classList.toggle("is-playing", playing);
    spotifyPlayer.classList.toggle("is-muted", musicStarted && !playing);
    spotifyToggle.setAttribute("aria-pressed", playing ? "true" : "false");
    spotifyToggle.setAttribute(
      "aria-label",
      playing ? "Silenciar música" : "Reanudar música"
    );
    if (musicLabel) {
      musicLabel.textContent = playing ? "Sabor a mí" : "Pausada";
    }
  }

  /** Arranca el MP3 local al pulsar Comenzar (gesto válido del navegador). */
  function startMusicFromGesture() {
    if (!bgMusic || musicStarted) return;
    musicStarted = true;
    bgMusic.volume = 0.7;
    bgMusic.currentTime = 0;

    const playAttempt = bgMusic.play();
    if (playAttempt && typeof playAttempt.then === "function") {
      playAttempt
        .then(function () {
          setMusicPlayingUI(true);
        })
        .catch(function () {
          // Si falla, un segundo toque en el disco la inicia
          musicStarted = false;
          setMusicPlayingUI(false);
          if (musicLabel) musicLabel.textContent = "Toca el disco";
          if (spotifyPlayer) spotifyPlayer.classList.add("is-playing");
        });
    } else {
      setMusicPlayingUI(true);
    }
  }

  function toggleMusic() {
    if (!bgMusic) return;

    if (!musicStarted || bgMusic.paused) {
      musicStarted = true;
      bgMusic.play()
        .then(function () {
          setMusicPlayingUI(true);
        })
        .catch(function () {
          if (musicLabel) musicLabel.textContent = "No se pudo reproducir";
        });
      return;
    }

    bgMusic.pause();
    setMusicPlayingUI(false);
  }

  if (spotifyToggle) {
    spotifyToggle.addEventListener("click", toggleMusic);
  }

  startBtn.addEventListener("click", function () {
    startMusicFromGesture();
    startFlood();
  });
  reorganizeBtn.addEventListener("click", startReorganize);
  letterBtn.addEventListener("click", openLetter);
  downloadBtn.addEventListener("click", downloadLetter);
  replayBtn.addEventListener("click", restartAnimation);

  function onViewportChange() {
    if (phase === "flood") {
      resizeFull();
    } else if (phase === "wait") {
      resizeFull();
      paintFloodFrame(performance.now() + 1000);
    } else if (phase === "done") {
      resizeFull();
      const endSize = clamp(Math.min(fullW, fullH) * 0.018, 10, 15);
      const targets = sampleNamePoints(endSize);
      const n = Math.min(movingHearts.length, targets.length);
      for (let i = 0; i < n; i++) {
        movingHearts[i].targetX = targets[i].x;
        movingHearts[i].targetY = targets[i].y;
        movingHearts[i].endSize = endSize;
      }
      drawIdleName();
    }
  }

  window.addEventListener("resize", onViewportChange);
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", onViewportChange);
  }

  buildSprites();
})();
