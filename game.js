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
  const pausedScreen = document.getElementById("pausedScreen");
  const levelCompleteScreen = document.getElementById("levelCompleteScreen");
  const gameOverScreen = document.getElementById("gameOverScreen");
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
  const btnPause = document.getElementById("btnPause");
  const btnRestart = document.getElementById("btnRestart");
  const btnResumeOverlay = document.getElementById("btnResumeOverlay");
  const btnRestartPaused = document.getElementById("btnRestartPaused");
  const btnMenuPaused = document.getElementById("btnMenuPaused");
  const btnNextLevel = document.getElementById("btnNextLevel");
  const btnReplayComplete = document.getElementById("btnReplayComplete");
  const btnMenuComplete = document.getElementById("btnMenuComplete");
  const btnRetryGameOver = document.getElementById("btnRetryGameOver");
  const btnMenuGameOver = document.getElementById("btnMenuGameOver");
  const levelCompleteSummary = document.getElementById("levelCompleteSummary");
  const levelGrid = document.getElementById("levelGrid");
  const selectedLevelName = document.getElementById("selectedLevelName");
  const hudLevelTitle = document.getElementById("hudLevelTitle");
  const hudFilterAngles = document.getElementById("hudFilterAngles");
  const hudNodeStatus = document.getElementById("hudNodeStatus");
  const hudEmpTimer = document.getElementById("hudEmpTimer");
  const hudEmpCard = hudEmpTimer.closest(".hud-emp");
  const hudProgressText = document.getElementById("hudProgressText");
  const hudProgressBar = document.getElementById("hudProgressBar");

  const LEVELS = [
    { id: 1, name: "Amethyst Cavern" },
    { id: 2, name: "Quartz Prism" },
    { id: 3, name: "Violet Geode" },
    { id: 4, name: "Refraction Hall" },
    { id: 5, name: "Obsidian Spire" },
    { id: 6, name: "Astral Core" },
  ];

  const GAME_STATES = {
    MENU: "menu",
    INSTRUCTIONS: "instructions",
    LEVELS: "levels",
    PLAYING: "playing",
    PAUSED: "paused",
    LEVEL_COMPLETE: "level_complete",
    GAME_OVER: "game_over",
  };

  const state = {
    status: GAME_STATES.MENU,
    soundEnabled: true,
    selectedLevel: LEVELS[0],
    unlockedLevel: 1,
    elapsed: 0,
    polarizerAngle: 0,
    analyzerAngle: Math.PI / 2,
    empRemaining: 60,
    totalNodes: 4,
    alignedNodes: 0,
    progress: 0,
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

  // Cave amethyst & quartz formations
  const crystals = [
    // Left amethyst cluster
    { x: 95, y: 720, w: 68, h: 230, tilt: 0.14, hue: 274, type: "amethyst" },
    { x: 165, y: 720, w: 52, h: 170, tilt: -0.07, hue: 286, type: "amethyst" },
    { x: 230, y: 720, w: 38, h: 120, tilt: 0.22, hue: 265, type: "quartz" },
    // Right amethyst cluster
    { x: 1035, y: 720, w: 46, h: 145, tilt: -0.2, hue: 278, type: "quartz" },
    { x: 1100, y: 720, w: 70, h: 240, tilt: -0.1, hue: 270, type: "amethyst" },
    { x: 1185, y: 720, w: 54, h: 175, tilt: 0.13, hue: 290, type: "amethyst" },
    // Midground quartz spires
    { x: 355, y: 720, w: 34, h: 105, tilt: -0.06, hue: 255, type: "quartz" },
    { x: 915, y: 720, w: 36, h: 115, tilt: 0.08, hue: 258, type: "quartz" },
    // Ceiling stalactite crystals
    { x: 150, y: 0, w: 48, h: 150, tilt: 0.1, hue: 275, ceiling: true, type: "amethyst" },
    { x: 215, y: 0, w: 32, h: 100, tilt: -0.14, hue: 288, ceiling: true, type: "quartz" },
    { x: 520, y: 0, w: 30, h: 85, tilt: 0.05, hue: 260, ceiling: true, type: "quartz" },
    { x: 790, y: 0, w: 34, h: 95, tilt: -0.07, hue: 268, ceiling: true, type: "amethyst" },
    { x: 1060, y: 0, w: 42, h: 125, tilt: 0.12, hue: 270, ceiling: true, type: "amethyst" },
    { x: 1140, y: 0, w: 56, h: 170, tilt: -0.09, hue: 282, ceiling: true, type: "amethyst" },
  ];

  // Transparent crystal bridges spanning the cavern
  const crystalBridges = [
    { x1: 180, y1: 545, x2: 510, y2: 515, thickness: 18, hue: 276 },
    { x1: 770, y1: 505, x2: 1110, y2: 540, thickness: 18, hue: 282 },
    { x1: 420, y1: 605, x2: 860, y2: 605, thickness: 14, hue: 266 },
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

  function setGameState(nextStatus) {
    state.status = nextStatus;

    mainMenu.classList.toggle("active", nextStatus === GAME_STATES.MENU);
    instructionsScreen.classList.toggle("active", nextStatus === GAME_STATES.INSTRUCTIONS);
    levelSelectScreen.classList.toggle("active", nextStatus === GAME_STATES.LEVELS);
    pausedScreen.classList.toggle("active", nextStatus === GAME_STATES.PAUSED);
    levelCompleteScreen.classList.toggle("active", nextStatus === GAME_STATES.LEVEL_COMPLETE);
    gameOverScreen.classList.toggle("active", nextStatus === GAME_STATES.GAME_OVER);

    const showHud = nextStatus === GAME_STATES.PLAYING || nextStatus === GAME_STATES.PAUSED;
    gameHud.classList.toggle("active", showHud);
    btnPause.textContent = nextStatus === GAME_STATES.PAUSED ? "Resume" : "Pause";
  }

  function renderLevelGrid() {
    levelGrid.innerHTML = "";
    LEVELS.forEach((lvl) => {
      const btn = document.createElement("button");
      btn.type = "button";
      const isUnlocked = lvl.id <= state.unlockedLevel;
      btn.className = `level-btn${lvl.id === state.selectedLevel.id ? " selected" : ""}`;
      btn.disabled = !isUnlocked;
      btn.style.opacity = isUnlocked ? "1" : "0.45";
      btn.innerHTML = `<span class="level-num">LEVEL ${lvl.id}${isUnlocked ? "" : " 🔒"}</span><span class="level-name">${lvl.name}</span>`;
      btn.addEventListener("click", () => {
        if (!isUnlocked) return;
        state.selectedLevel = lvl;
        selectedLevelName.textContent = `Level ${lvl.id} — ${lvl.name}`;
        hudLevelTitle.textContent = `Level ${lvl.id} — ${lvl.name}`;
        playChime(660, 0.16);
        renderLevelGrid();
      });
      levelGrid.appendChild(btn);
    });
  }

  function resetLevelState() {
    state.polarizerAngle = 0;
    state.analyzerAngle = Math.PI / 2;
    state.empRemaining = 60;
    state.totalNodes = 3 + state.selectedLevel.id;
    state.alignedNodes = 0;
    state.progress = 0;
    hudLevelTitle.textContent = `Level ${state.selectedLevel.id} — ${state.selectedLevel.name}`;
    updateHud();
  }

  function updateHud() {
    const pDeg = Math.round((state.polarizerAngle * 180) / Math.PI) % 360;
    const aDeg = Math.round((state.analyzerAngle * 180) / Math.PI) % 360;
    hudFilterAngles.textContent = `P: ${pDeg}° | A: ${aDeg}°`;
    hudNodeStatus.textContent = `${state.alignedNodes} / ${state.totalNodes} Aligned`;

    const secs = Math.max(0, Math.ceil(state.empRemaining));
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    hudEmpTimer.textContent = `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
    hudEmpCard.classList.toggle("warning", secs <= 15);

    const pct = Math.min(100, Math.round(state.progress));
    hudProgressText.textContent = `${pct}%`;
    hudProgressBar.style.width = `${pct}%`;
  }

  // Button bindings
  btnPlay.addEventListener("click", () => {
    playChime(587, 0.18);
    resetLevelState();
    setGameState(GAME_STATES.PLAYING);
  });

  btnPause.addEventListener("click", () => {
    if (state.status === GAME_STATES.PLAYING) {
      playChime(400, 0.12);
      setGameState(GAME_STATES.PAUSED);
    } else if (state.status === GAME_STATES.PAUSED) {
      playChime(560, 0.12);
      setGameState(GAME_STATES.PLAYING);
    }
  });

  btnResumeOverlay.addEventListener("click", () => {
    playChime(560, 0.12);
    setGameState(GAME_STATES.PLAYING);
  });

  btnRestart.addEventListener("click", () => {
    playChime(620, 0.16);
    resetLevelState();
    setGameState(GAME_STATES.PLAYING);
  });

  btnRestartPaused.addEventListener("click", () => {
    playChime(620, 0.16);
    resetLevelState();
    setGameState(GAME_STATES.PLAYING);
  });

  btnLevels.addEventListener("click", () => {
    playChime(523, 0.14);
    renderLevelGrid();
    setGameState(GAME_STATES.LEVELS);
  });

  btnInstructions.addEventListener("click", () => {
    playChime(523, 0.14);
    setGameState(GAME_STATES.INSTRUCTIONS);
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
    setGameState(GAME_STATES.MENU);
  });

  btnBackFromLevels.addEventListener("click", () => {
    playChime(440, 0.12);
    setGameState(GAME_STATES.MENU);
  });

  btnBackToMenu.addEventListener("click", () => {
    playChime(440, 0.12);
    setGameState(GAME_STATES.MENU);
  });

  btnMenuPaused.addEventListener("click", () => {
    playChime(440, 0.12);
    setGameState(GAME_STATES.MENU);
  });

  btnNextLevel.addEventListener("click", () => {
    const nextIdx = LEVELS.findIndex((l) => l.id === state.selectedLevel.id) + 1;
    if (nextIdx < LEVELS.length) {
      state.selectedLevel = LEVELS[nextIdx];
      selectedLevelName.textContent = `Level ${state.selectedLevel.id} — ${state.selectedLevel.name}`;
    }
    playChime(660, 0.16);
    resetLevelState();
    setGameState(GAME_STATES.PLAYING);
  });

  btnReplayComplete.addEventListener("click", () => {
    playChime(620, 0.16);
    resetLevelState();
    setGameState(GAME_STATES.PLAYING);
  });

  btnMenuComplete.addEventListener("click", () => {
    playChime(440, 0.12);
    setGameState(GAME_STATES.MENU);
  });

  btnRetryGameOver.addEventListener("click", () => {
    playChime(620, 0.16);
    resetLevelState();
    setGameState(GAME_STATES.PLAYING);
  });

  btnMenuGameOver.addEventListener("click", () => {
    playChime(440, 0.12);
    setGameState(GAME_STATES.MENU);
  });

  function update(dt) {
    state.elapsed += dt;

    if (state.status === GAME_STATES.PLAYING) {
      state.polarizerAngle = (state.polarizerAngle + dt * 0.55) % (Math.PI * 2);
      state.analyzerAngle = (state.analyzerAngle + dt * 0.35) % (Math.PI * 2);
      state.empRemaining = Math.max(0, state.empRemaining - dt);
      state.progress = Math.min(100, state.progress + dt * 4.5);
      state.alignedNodes = Math.min(
        state.totalNodes,
        Math.floor((state.progress / 100) * state.totalNodes)
      );
      updateHud();

      if (state.progress >= 100) {
        state.unlockedLevel = Math.min(
          LEVELS.length,
          Math.max(state.unlockedLevel, state.selectedLevel.id + 1)
        );
        levelCompleteSummary.textContent = `Level ${state.selectedLevel.id} — ${state.selectedLevel.name} stabilized with ${Math.ceil(state.empRemaining)}s remaining.`;
        btnNextLevel.style.display = state.selectedLevel.id < LEVELS.length ? "flex" : "none";
        playChime(880, 0.22);
        setGameState(GAME_STATES.LEVEL_COMPLETE);
      } else if (state.empRemaining <= 0) {
        playChime(220, 0.25);
        setGameState(GAME_STATES.GAME_OVER);
      }
    }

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
    const pulse = 0.78 + 0.22 * Math.sin(state.elapsed * 1.8 + c.x * 0.01);
    const isQuartz = c.type === "quartz";

    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.tilt);

    // Soft ambient glow behind crystal
    const glowGrad = ctx.createRadialGradient(0, dir * c.h * 0.55, 4, 0, dir * c.h * 0.55, c.h * 0.75);
    glowGrad.addColorStop(0, isQuartz
      ? `hsla(${c.hue}, 80%, 82%, ${0.2 * pulse})`
      : `hsla(${c.hue}, 95%, 65%, ${0.28 * pulse})`);
    glowGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = glowGrad;
    ctx.beginPath();
    ctx.arc(0, dir * c.h * 0.55, c.h * 0.75, 0, Math.PI * 2);
    ctx.fill();

    // Crystal body gradient
    const grad = ctx.createLinearGradient(0, 0, 0, dir * c.h);
    if (isQuartz) {
      grad.addColorStop(0, `hsla(${c.hue}, 40%, 34%, 0.75)`);
      grad.addColorStop(0.6, `hsla(${c.hue}, 65%, 72%, ${0.55 * pulse})`);
      grad.addColorStop(1, `hsla(${c.hue}, 90%, 92%, ${0.85 * pulse})`);
    } else {
      grad.addColorStop(0, `hsla(${c.hue}, 70%, 22%, 0.96)`);
      grad.addColorStop(0.65, `hsla(${c.hue}, 84%, 52%, ${0.7 * pulse})`);
      grad.addColorStop(1, `hsla(${c.hue + 12}, 96%, 80%, ${0.92 * pulse})`);
    }

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-c.w / 2, 0);
    ctx.lineTo(-c.w * 0.34, dir * c.h * 0.72);
    ctx.lineTo(0, dir * c.h);
    ctx.lineTo(c.w * 0.34, dir * c.h * 0.72);
    ctx.lineTo(c.w / 2, 0);
    ctx.closePath();
    ctx.fill();

    // Center facet ridge
    ctx.strokeStyle = isQuartz
      ? `rgba(255, 255, 255, ${0.55 * pulse})`
      : `hsla(${c.hue + 18}, 100%, 84%, ${0.5 * pulse})`;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, dir * c.h);
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.22 * pulse})`;
    ctx.stroke();

    ctx.restore();
  }

  function drawCrystalBridge(b) {
    const dx = b.x2 - b.x1;
    const dy = b.y2 - b.y1;
    const len = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);
    const pulse = 0.8 + 0.2 * Math.sin(state.elapsed * 1.4 + b.x1 * 0.02);

    ctx.save();
    ctx.translate(b.x1, b.y1);
    ctx.rotate(angle);

    // Translucent glass-like bridge body
    const grad = ctx.createLinearGradient(0, -b.thickness / 2, 0, b.thickness / 2);
    grad.addColorStop(0, `hsla(${b.hue}, 90%, 82%, ${0.32 * pulse})`);
    grad.addColorStop(0.5, `hsla(${b.hue}, 80%, 62%, ${0.14 * pulse})`);
    grad.addColorStop(1, `hsla(${b.hue}, 90%, 75%, ${0.28 * pulse})`);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.rect(0, -b.thickness / 2, len, b.thickness);
    ctx.fill();

    // Top & bottom specular edges
    ctx.strokeStyle = `hsla(${b.hue + 10}, 100%, 88%, ${0.55 * pulse})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -b.thickness / 2);
    ctx.lineTo(len, -b.thickness / 2);
    ctx.moveTo(0, b.thickness / 2);
    ctx.lineTo(len, b.thickness / 2);
    ctx.stroke();

    // Internal refraction facets
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.16 * pulse})`;
    ctx.lineWidth = 1;
    for (let x = 28; x < len - 20; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, -b.thickness / 2);
      ctx.lineTo(x + 16, b.thickness / 2);
      ctx.stroke();
    }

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

    // Distant geode cavern silhouette walls
    ctx.fillStyle = "rgba(11, 4, 24, 0.72)";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 720);
    ctx.lineTo(140, 720);
    ctx.lineTo(95, 420);
    ctx.lineTo(150, 180);
    ctx.lineTo(90, 0);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(1280, 0);
    ctx.lineTo(1280, 720);
    ctx.lineTo(1140, 720);
    ctx.lineTo(1190, 440);
    ctx.lineTo(1130, 170);
    ctx.lineTo(1195, 0);
    ctx.closePath();
    ctx.fill();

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

    // Transparent crystal bridges
    for (const b of crystalBridges) {
      drawCrystalBridge(b);
    }

    // Amethyst & quartz crystal clusters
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
    if (state.status === GAME_STATES.PLAYING || state.status === GAME_STATES.PAUSED) {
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
