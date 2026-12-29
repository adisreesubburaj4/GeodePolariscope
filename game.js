(() => {
  const LOGICAL_WIDTH = 1280;
  const LOGICAL_HEIGHT = 720;

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  canvas.width = LOGICAL_WIDTH;
  canvas.height = LOGICAL_HEIGHT;

  // UI Elements
  const mainMenu = document.getElementById("mainMenu");
  const instructionsScreen = document.getElementById("instructionsScreen");
  const levelSelectScreen = document.getElementById("levelSelectScreen");
  const gameHud = document.getElementById("gameHud");

  const btnPlay = document.getElementById("btnPlay");
  const btnLevels = document.getElementById("btnLevels");
  const btnInstructions = document.getElementById("btnInstructions");
  const btnSound = document.getElementById("btnSound");
  const soundIcon = document.getElementById("soundIcon");
  const soundLabel = document.getElementById("soundLabel");

  const btnBackFromInstructions = document.getElementById("btnBackFromInstructions");
  const btnBackFromLevels = document.getElementById("btnBackFromLevels");
  const btnBackToMenu = document.getElementById("btnBackToMenu");
  const levelGrid = document.getElementById("levelGrid");
  const selectedLevelName = document.getElementById("selectedLevelName");
  const hudLevelTitle = document.getElementById("hudLevelTitle");

  const LEVELS = [
    { id: 1, name: "Amethyst Cavern" },
    { id: 2, name: "Quartz Prism" },
    { id: 3, name: "Violet Geode" },
    { id: 4, name: "Refraction Hall" },
    { id: 5, name: "Obsidian Spire" },
    { id: 6, name: "Astral Core" },
  ];

  const state = {
    screen: "menu", // "menu" | "instructions" | "levels" | "playing"
    soundEnabled: true,
    selectedLevel: LEVELS[0],
    elapsed: 0,
    polarizerAngle: 0,
  };

  // Lightweight Web Audio API synthesizer for crystal UI chimes
  let audioCtx = null;
  function playChime(freq = 520, duration = 0.14) {
    if (!state.soundEnabled) return;
    try {
      if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      }
      if (audioCtx.state === "suspended") {
        audioCtx.resume();
      }
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.25, audioCtx.currentTime + duration);

      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch {
      // Ignore audio errors if blocked by browser policy
    }
  }

  // Cave crystal formations
  const crystals = [
    { x: 110, y: 720, w: 62, h: 210, tilt: 0.14, hue: 272 },
    { x: 175, y: 720, w: 48, h: 155, tilt: -0.08, hue: 285 },
    { x: 240, y: 720, w: 36, h: 110, tilt: 0.2, hue: 262 },
    { x: 1030, y: 720, w: 44, h: 135, tilt: -0.18, hue: 278 },
    { x: 1095, y: 720, w: 65, h: 225, tilt: -0.1, hue: 268 },
    { x: 1175, y: 720, w: 52, h: 165, tilt: 0.12, hue: 290 },
    // Ceiling stalactite crystals
    { x: 160, y: 0, w: 46, h: 140, tilt: 0.1, hue: 275, ceiling: true },
    { x: 220, y: 0, w: 32, h: 95, tilt: -0.14, hue: 288, ceiling: true },
    { x: 1060, y: 0, w: 40, h: 120, tilt: 0.12, hue: 270, ceiling: true },
    { x: 1135, y: 0, w: 54, h: 165, tilt: -0.09, hue: 282, ceiling: true },
  ];

  // Glowing cave particles
  const particles = Array.from({ length: 65 }, () => ({
    x: Math.random() * LOGICAL_WIDTH,
    y: Math.random() * LOGICAL_HEIGHT,
    r: 1.4 + Math.random() * 3.2,
    vy: -12 - Math.random() * 24,
    vx: (Math.random() - 0.5) * 14,
    phase: Math.random() * Math.PI * 2,
    hue: 265 + Math.random() * 45,
  }));

  function showScreen(screenName) {
    state.screen = screenName;
    mainMenu.hidden = screenName !== "menu";
    instructionsScreen.hidden = screenName !== "instructions";
    levelSelectScreen.hidden = screenName !== "levels";
    gameHud.hidden = screenName !== "playing";
  }

  function renderLevelGrid() {
    levelGrid.innerHTML = "";
    LEVELS.forEach((lvl) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `level-btn${lvl.id === state.selectedLevel.id ? " selected" : ""}`;
      btn.innerHTML = `<span class="level-num">LEVEL ${lvl.id}</span><span class="level-name">${lvl.name}</span>`;
      btn.addEventListener("click", () => {
        state.selectedLevel = lvl;
        selectedLevelName.textContent = `Level ${lvl.id} — ${lvl.name}`;
        hudLevelTitle.textContent = `Level ${lvl.id} — ${lvl.name}`;
        playChime(660, 0.16);
        renderLevelGrid();
      });
      levelGrid.appendChild(btn);
    });
  }

  // Button bindings
  btnPlay.addEventListener("click", () => {
    playChime(587, 0.18);
    hudLevelTitle.textContent = `Level ${state.selectedLevel.id} — ${state.selectedLevel.name}`;
    showScreen("playing");
  });

  btnLevels.addEventListener("click", () => {
    playChime(523, 0.14);
    renderLevelGrid();
    showScreen("levels");
  });

  btnInstructions.addEventListener("click", () => {
    playChime(523, 0.14);
    showScreen("instructions");
  });

  btnSound.addEventListener("click", () => {
    state.soundEnabled = !state.soundEnabled;
    btnSound.setAttribute("aria-pressed", String(state.soundEnabled));
    soundIcon.textContent = state.soundEnabled ? "🔊" : "🔇";
    soundLabel.textContent = state.soundEnabled ? "Sound: On" : "Sound: Off";
    if (state.soundEnabled) {
      playChime(740, 0.14);
    }
  });

  btnBackFromInstructions.addEventListener("click", () => {
    playChime(440, 0.12);
    showScreen("menu");
  });

  btnBackFromLevels.addEventListener("click", () => {
    playChime(440, 0.12);
    showScreen("menu");
  });

  btnBackToMenu.addEventListener("click", () => {
    playChime(440, 0.12);
    showScreen("menu");
  });

  function update(dt) {
    state.elapsed += dt;
    state.polarizerAngle = (state.polarizerAngle + dt * 0.55) % (Math.PI * 2);

    for (const p of particles) {
      p.x += p.vx * dt + Math.sin(state.elapsed * 1.5 + p.phase) * 6 * dt;
      p.y += p.vy * dt;
      if (p.y < -10) {
        p.y = LOGICAL_HEIGHT + 10;
        p.x = Math.random() * LOGICAL_WIDTH;
      }
      if (p.x < -10) p.x = LOGICAL_WIDTH + 10;
      if (p.x > LOGICAL_WIDTH + 10) p.x = -10;
    }
  }

  function drawCrystal(c) {
    const dir = c.ceiling ? 1 : -1;
    const pulse = 0.75 + 0.25 * Math.sin(state.elapsed * 1.8 + c.x * 0.01);

    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.tilt);

    const grad = ctx.createLinearGradient(0, 0, 0, dir * c.h);
    grad.addColorStop(0, `hsla(${c.hue}, 70%, 24%, 0.95)`);
    grad.addColorStop(0.65, `hsla(${c.hue}, 82%, 52%, ${0.65 * pulse})`);
    grad.addColorStop(1, `hsla(${c.hue + 12}, 95%, 78%, ${0.9 * pulse})`);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-c.w / 2, 0);
    ctx.lineTo(-c.w * 0.32, dir * c.h * 0.72);
    ctx.lineTo(0, dir * c.h);
    ctx.lineTo(c.w * 0.32, dir * c.h * 0.72);
    ctx.lineTo(c.w / 2, 0);
    ctx.closePath();
    ctx.fill();

    // Inner facet highlight
    ctx.strokeStyle = `hsla(${c.hue + 15}, 100%, 82%, ${0.45 * pulse})`;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.restore();
  }

  function drawCaveBackground() {
    // Deep purple cavern gradient
    const bg = ctx.createRadialGradient(
      LOGICAL_WIDTH / 2,
      LOGICAL_HEIGHT * 0.45,
      60,
      LOGICAL_WIDTH / 2,
      LOGICAL_HEIGHT / 2,
      780
    );
    bg.addColorStop(0, "#2b1254");
    bg.addColorStop(0.55, "#160930");
    bg.addColorStop(1, "#090314");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Soft volumetric light beams
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const beamAlpha = 0.06 + 0.02 * Math.sin(state.elapsed * 0.9);
    const beamGrad = ctx.createLinearGradient(LOGICAL_WIDTH * 0.3, 0, LOGICAL_WIDTH * 0.65, LOGICAL_HEIGHT);
    beamGrad.addColorStop(0, `rgba(192, 132, 252, ${beamAlpha})`);
    beamGrad.addColorStop(1, "rgba(192, 132, 252, 0)");
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(LOGICAL_WIDTH * 0.25, 0);
    ctx.lineTo(LOGICAL_WIDTH * 0.52, 0);
    ctx.lineTo(LOGICAL_WIDTH * 0.78, LOGICAL_HEIGHT);
    ctx.lineTo(LOGICAL_WIDTH * 0.42, LOGICAL_HEIGHT);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Crystal clusters
    for (const c of crystals) {
      drawCrystal(c);
    }

    // Glowing particles
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (const p of particles) {
      const alpha = 0.35 + 0.45 * Math.sin(state.elapsed * 2.2 + p.phase);
      const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
      glow.addColorStop(0, `hsla(${p.hue}, 100%, 82%, ${alpha})`);
      glow.addColorStop(1, `hsla(${p.hue}, 100%, 60%, 0)`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawGameplayPreview() {
    const cx = LOGICAL_WIDTH / 2;
    const cy = LOGICAL_HEIGHT / 2;
    const radius = 155;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(state.polarizerAngle);

    ctx.strokeStyle = "#d8b4fe";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = "rgba(216, 180, 254, 0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-radius, 0);
    ctx.lineTo(radius, 0);
    ctx.stroke();

    ctx.fillStyle = "rgba(168, 85, 247, 0.35)";
    ctx.strokeStyle = "#e9d5ff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * 58;
      const py = Math.sin(a) * 58;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  function render() {
    drawCaveBackground();
    if (state.screen === "playing") {
      drawGameplayPreview();
    }
  }

  let lastTimestamp = 0;
  function gameLoop(timestamp) {
    if (lastTimestamp === 0) {
      lastTimestamp = timestamp;
    }
    const dt = Math.min((timestamp - lastTimestamp) / 1000, 0.1);
    lastTimestamp = timestamp;

    update(dt);
    render();

    requestAnimationFrame(gameLoop);
  }

  renderLevelGrid();
  requestAnimationFrame(gameLoop);
})();
