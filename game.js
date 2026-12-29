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
  const volumeSlider = document.getElementById("volumeSlider");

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
  const statTime = document.getElementById("statTime");
  const statNodes = document.getElementById("statNodes");
  const statAccuracy = document.getElementById("statAccuracy");
  const levelGrid = document.getElementById("levelGrid");
  const selectedLevelName = document.getElementById("selectedLevelName");
  const hudLevelTitle = document.getElementById("hudLevelTitle");
  const hudFilterAngles = document.getElementById("hudFilterAngles");
  const hudNodeStatus = document.getElementById("hudNodeStatus");
  const hudEmpTimer = document.getElementById("hudEmpTimer");
  const hudEmpCard = hudEmpTimer.closest(".hud-emp");
  const hudLives = document.getElementById("hudLives");
  const hudProgressText = document.getElementById("hudProgressText");
  const hudProgressBar = document.getElementById("hudProgressBar");
  const tutorialBanner = document.getElementById("tutorialBanner");
  const tutorialStepBadge = document.getElementById("tutorialStepBadge");
  const tutorialInstruction = document.getElementById("tutorialInstruction");
  const btnSkipTutorial = document.getElementById("btnSkipTutorial");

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

  const savedUnlocked = Number(localStorage.getItem("geode_unlocked_level")) || 1;

  const state = {
    status: GAME_STATES.MENU,
    soundEnabled: true,
    volume: 0.7,
    selectedLevel: LEVELS[0],
    unlockedLevel: Math.min(LEVELS.length, Math.max(1, savedUnlocked)),
    elapsed: 0,
    levelElapsed: 0,
    polarizerAngle: 0,
    analyzerAngle: Math.PI / 2,
    empRemaining: 60,
    totalNodes: 2,
    alignedNodes: 0,
    progress: 0,
    stressReveal: 0.12,
    empPulseTimer: 12,
    empPulseFlash: 0,
    lastUsedNodeId: "alpha",
    lives: 3,
    shakeTimer: 0,
    bridgeInstability: 0,
    screenFlash: { alpha: 0, color: "34, 211, 238" },
    lastRotateSound: 0,
    tutorialStep: 0, // 0 = inactive, 1 = select, 2 = rotate, 3 = align
    tutorialSkipped: false,
    nodes: [],
    shards: [],
  };

  // Modular Polariscope Node Factory
  function createPolariscopeNode({ id, label, x, y, radius, angle, targetAngle, tolerance, hue, accent, facets }) {
    return {
      id,
      label,
      x,
      y,
      radius,
      angle,
      targetAngle: normalizeAngle(targetAngle),
      tolerance: tolerance ?? 0.18, // ~10.3 deg deterministic tolerance
      hue,
      accent,
      facets,
      hover: false,
      isAligned: false,
      activated: false,
      lockedTimer: 0,
    };
  }

  function normalizeAngle(rad) {
    const twoPi = Math.PI * 2;
    return ((rad % twoPi) + twoPi) % twoPi;
  }

  function shortestAngleDiff(a, b) {
    const diff = normalizeAngle(a - b);
    return diff > Math.PI ? Math.PI * 2 - diff : diff;
  }

  function isNodeAligned(node) {
    return shortestAngleDiff(node.angle, node.targetAngle) <= node.tolerance;
  }

  function areCrossFiltersAligned(nodeA, nodeB, targetRelativeAngle, tolerance = 0.2) {
    const relativeAngle = normalizeAngle(nodeB.angle - nodeA.angle);
    return (
      isNodeAligned(nodeA) &&
      isNodeAligned(nodeB) &&
      shortestAngleDiff(relativeAngle, targetRelativeAngle) <= tolerance
    );
  }

  // Lightweight Web Audio API synthesizer for crystal UI chimes & SFX
  let audioCtx = null;
  let masterGain = null;

  function ensureAudio() {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = state.soundEnabled ? state.volume : 0;
      masterGain.connect(audioCtx.destination);
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    if (masterGain) {
      masterGain.gain.value = state.soundEnabled ? state.volume : 0;
    }
  }

  function playChime(freq = 520, duration = 0.14) {
    if (!state.soundEnabled) return;
    try {
      ensureAudio();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.25, audioCtx.currentTime + duration);

      gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch {
      // Ignore audio errors if blocked by browser policy
    }
  }

  function playRotateTick() {
    if (!state.soundEnabled || state.elapsed - state.lastRotateSound < 0.09) return;
    state.lastRotateSound = state.elapsed;
    playChime(440, 0.045);
  }

  function playVictoryFanfare() {
    if (!state.soundEnabled) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      setTimeout(() => playChime(f, 0.22), idx * 90);
    });
  }

  function triggerFlash(rgb, alpha = 0.32) {
    state.screenFlash = { color: rgb, alpha };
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
    if (nextStatus !== GAME_STATES.PLAYING) {
      keysPressed.clear();
      dragState.node = null;
      canvas.style.cursor = "default";
    }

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

  function updateTutorialUI() {
    if (state.tutorialStep === 0 || state.tutorialSkipped) {
      tutorialBanner.hidden = true;
      return;
    }
    tutorialBanner.hidden = false;
    tutorialStepBadge.textContent = `STEP ${state.tutorialStep} / 3`;
    if (state.tutorialStep === 1) {
      tutorialInstruction.textContent = "Click or drag either quartz node to select a filter.";
    } else if (state.tutorialStep === 2) {
      tutorialInstruction.textContent = "Rotate Filter A (A/D or drag) and Filter B (←/→ or drag).";
    } else if (state.tutorialStep === 3) {
      tutorialInstruction.textContent = "Align both filters to the gold target markers to reveal stress lines!";
    }
  }

  function advanceTutorial(toStep) {
    if (state.tutorialStep > 0 && !state.tutorialSkipped && state.tutorialStep < toStep) {
      state.tutorialStep = toStep;
      updateTutorialUI();
    }
  }

  function resetLevelState() {
    const isIntro = state.selectedLevel.id === 1;
    keysPressed.clear();
    dragState.node = null;
    canvas.style.cursor = "default";
    state.polarizerAngle = 0;
    state.analyzerAngle = Math.PI / 2;
    state.empRemaining = isIntro ? Infinity : 60;
    state.levelElapsed = 0;
    state.progress = 0;
    state.tutorialStep = isIntro && !state.tutorialSkipped ? 1 : 0;
    updateTutorialUI();

    const offset = (state.selectedLevel.id - 1) * 0.35;
    if (isIntro) {
      state.nodes = [
        createPolariscopeNode({
          id: "alpha",
          label: "ALPHA QUARTZ",
          x: 410,
          y: 365,
          radius: 92,
          angle: 0.4,
          targetAngle: 0,
          hue: 272,
          accent: "#c084fc",
          facets: 6,
        }),
        createPolariscopeNode({
          id: "prism",
          label: "PRISM QUARTZ",
          x: 870,
          y: 365,
          radius: 92,
          angle: 1.2,
          targetAngle: Math.PI / 4,
          hue: 308,
          accent: "#f472b6",
          facets: 8,
        }),
      ];
    } else {
      state.nodes = [
        createPolariscopeNode({
          id: "alpha",
          label: "ALPHA QUARTZ",
          x: 340,
          y: 445,
          radius: 76,
          angle: 0.5 + offset,
          targetAngle: 0,
          hue: 272,
          accent: "#c084fc",
          facets: 6,
        }),
        createPolariscopeNode({
          id: "prism",
          label: "PRISM QUARTZ",
          x: 640,
          y: 245,
          radius: 76,
          angle: 1.4 + offset,
          targetAngle: Math.PI / 4,
          hue: 308,
          accent: "#f472b6",
          facets: 8,
        }),
        createPolariscopeNode({
          id: "zenith",
          label: "ZENITH QUARTZ",
          x: 940,
          y: 445,
          radius: 76,
          angle: 2.2 + offset,
          targetAngle: Math.PI / 2,
          hue: 192,
          accent: "#22d3ee",
          facets: 6,
        }),
      ];
    }
    state.totalNodes = state.nodes.length;
    state.alignedNodes = 0;
    state.stressReveal = state.selectedLevel.id === 1 ? 0.35 : 0.12;
    state.empPulseTimer = isIntro ? Infinity : 12;
    state.empPulseFlash = 0;
    state.lives = isIntro ? Infinity : 3;
    state.shakeTimer = 0;
    state.bridgeInstability = 0;
    state.lastUsedNodeId = state.nodes[0] ? state.nodes[0].id : "alpha";
    state.shards = isIntro
      ? []
      : [
          { x1: 240, y1: 310, x2: 520, y2: 390, speed: 1.35, phase: 0, radius: 18, hue: 340, cooldown: 0, hitFlash: 0, x: 240, y: 310, warning: false },
          { x1: 760, y1: 390, x2: 1040, y2: 310, speed: 1.45, phase: 1.6, radius: 18, hue: 350, cooldown: 0, hitFlash: 0, x: 760, y: 390, warning: false },
          { x1: 460, y1: 220, x2: 820, y2: 220, speed: 1.2, phase: 0.8, radius: 16, hue: 325, cooldown: 0, hitFlash: 0, x: 460, y: 220, warning: false },
        ];
    hudLevelTitle.textContent = `Level ${state.selectedLevel.id} — ${state.selectedLevel.name}`;
    updateHud();
  }

  function updateHud() {
    const pDeg = Math.round((state.polarizerAngle * 180) / Math.PI) % 360;
    const aDeg = Math.round((state.analyzerAngle * 180) / Math.PI) % 360;
    hudFilterAngles.textContent = `P: ${pDeg}° | A: ${aDeg}°`;
    hudNodeStatus.textContent = `${state.alignedNodes} / ${state.totalNodes} Aligned`;

    if (state.empRemaining === Infinity) {
      hudEmpTimer.textContent = "PEACEFUL";
      hudEmpCard.classList.remove("warning");
    } else {
      const secs = Math.max(0, Math.ceil(state.empRemaining));
      const mins = Math.floor(secs / 60);
      const rem = secs % 60;
      hudEmpTimer.textContent = `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
      hudEmpCard.classList.toggle("warning", secs <= 15);
    }

    const pct = Math.min(100, Math.round(state.progress));
    hudProgressText.textContent = `${pct}%`;
    hudProgressBar.style.width = `${pct}%`;

    if (state.lives === Infinity) {
      hudLives.textContent = "∞";
    } else {
      hudLives.textContent = "♥".repeat(Math.max(0, state.lives)) + "♡".repeat(Math.max(0, 3 - state.lives));
    }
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
    if (masterGain) {
      masterGain.gain.value = state.soundEnabled ? state.volume : 0;
    }
    if (state.soundEnabled) {
      playChime(740, 0.14);
    }
  });

  volumeSlider.addEventListener("input", (e) => {
    state.volume = Number(e.target.value) / 100;
    if (masterGain) {
      masterGain.gain.value = state.soundEnabled ? state.volume : 0;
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

  btnSkipTutorial.addEventListener("click", () => {
    state.tutorialSkipped = true;
    state.tutorialStep = 0;
    updateTutorialUI();
    playChime(440, 0.12);
  });

  function update(dt) {
    state.elapsed += dt;

    if (state.status === GAME_STATES.PLAYING) {
      state.levelElapsed += dt;
      if (state.empRemaining !== Infinity) {
        state.empRemaining = Math.max(0, state.empRemaining - dt);
      }

      // Periodic EMP pulse on Level 2+
      if (state.empPulseFlash > 0) {
        state.empPulseFlash = Math.max(0, state.empPulseFlash - dt * 1.4);
      }
      if (state.empPulseTimer !== Infinity) {
        state.empPulseTimer -= dt;
        if (state.empPulseTimer <= 0) {
          state.empPulseTimer = 12;
          state.empPulseFlash = 1;
          const targetNode =
            state.nodes.find((n) => n.id === state.lastUsedNodeId) || state.nodes[0];
          if (targetNode) {
            targetNode.lockedTimer = 3.5;
          }
          triggerFlash("56, 189, 248", 0.28);
          playChime(210, 0.22);
        }
      }

      // Tick node lock timers
      for (const node of state.nodes) {
        if (node.lockedTimer > 0) {
          node.lockedTimer = Math.max(0, node.lockedTimer - dt);
        }
      }

      // Smooth keyboard rotation: A/D for Filter A (node 0), Left/Right for Filter B (node 1)
      const rotSpeed = 2.2;
      let rotated = false;
      if (state.nodes[0] && state.nodes[0].lockedTimer <= 0) {
        if (keysPressed.has("KeyA")) {
          state.nodes[0].angle = normalizeAngle(state.nodes[0].angle - rotSpeed * dt);
          state.lastUsedNodeId = state.nodes[0].id;
          rotated = true;
        }
        if (keysPressed.has("KeyD")) {
          state.nodes[0].angle = normalizeAngle(state.nodes[0].angle + rotSpeed * dt);
          state.lastUsedNodeId = state.nodes[0].id;
          rotated = true;
        }
      }
      if (state.nodes[1] && state.nodes[1].lockedTimer <= 0) {
        if (keysPressed.has("ArrowLeft")) {
          state.nodes[1].angle = normalizeAngle(state.nodes[1].angle - rotSpeed * dt);
          state.lastUsedNodeId = state.nodes[1].id;
          rotated = true;
        }
        if (keysPressed.has("ArrowRight")) {
          state.nodes[1].angle = normalizeAngle(state.nodes[1].angle + rotSpeed * dt);
          state.lastUsedNodeId = state.nodes[1].id;
          rotated = true;
        }
      }
      if (rotated) {
        playRotateTick();
        advanceTutorial(3);
      }

      // Decay vibration & bridge instability
      if (state.shakeTimer > 0) {
        state.shakeTimer = Math.max(0, state.shakeTimer - dt);
      }
      if (state.bridgeInstability > 0) {
        state.bridgeInstability = Math.max(0, state.bridgeInstability - dt * 1.1);
      }

      // Update moving resonant crystal shards & check collisions (Level 2+)
      for (const s of state.shards) {
        const t = 0.5 + 0.5 * Math.sin(state.elapsed * s.speed + s.phase);
        s.x = s.x1 + (s.x2 - s.x1) * t;
        s.y = s.y1 + (s.y2 - s.y1) * t;
        if (s.cooldown > 0) s.cooldown = Math.max(0, s.cooldown - dt);
        if (s.hitFlash > 0) s.hitFlash = Math.max(0, s.hitFlash - dt);

        s.warning = false;
        for (const node of state.nodes) {
          const dist = Math.hypot(s.x - node.x, s.y - node.y);
          if (dist <= node.radius + s.radius + 34) {
            s.warning = true;
          }
          if (dist <= node.radius * 0.78 + s.radius && s.cooldown <= 0) {
            s.cooldown = 1.2;
            s.hitFlash = 0.35;
            state.shakeTimer = 0.38;
            state.bridgeInstability = 1;
            if (state.empRemaining !== Infinity) {
              state.empRemaining = Math.max(0, state.empRemaining - 5);
            }
            if (state.lives !== Infinity) {
              state.lives = Math.max(0, state.lives - 1);
            }
            node.angle = normalizeAngle(node.angle + 0.35);
            triggerFlash("248, 113, 113", 0.34);
            playChime(180, 0.2);
          }
        }
      }

      let alignedCount = 0;
      for (const node of state.nodes) {
        const wasAligned = node.isAligned;
        node.isAligned = isNodeAligned(node);
        node.activated = node.isAligned;
        if (node.isAligned && !wasAligned) {
          playChime(780, 0.14);
        }
        if (node.activated) alignedCount++;
      }
      state.alignedNodes = alignedCount;
      if (state.nodes.length >= 2) {
        state.polarizerAngle = state.nodes[0].angle;
        state.analyzerAngle = state.nodes[1].angle;
      }

      const targetRel = normalizeAngle(state.nodes[1].targetAngle - state.nodes[0].targetAngle);
      const fullLock =
        state.nodes.length >= 2 &&
        alignedCount === state.totalNodes &&
        areCrossFiltersAligned(state.nodes[0], state.nodes[1], targetRel, 0.2);

      // Smoothly reveal hidden stress lines when aligned, keep clearly visible in Level 1
      const baseReveal = state.selectedLevel.id === 1 ? 0.35 : 0.12;
      const targetReveal = fullLock ? 1 : baseReveal;
      state.stressReveal += (targetReveal - state.stressReveal) * Math.min(1, dt * 4.5);

      // Progress tracks node activation (50%) + stress line reveal (50%)
      const nodeRatio = state.totalNodes > 0 ? alignedCount / state.totalNodes : 0;
      const stressRatio = Math.max(0, (state.stressReveal - baseReveal) / (1 - baseReveal));
      state.progress = Math.min(100, (nodeRatio * 0.5 + stressRatio * 0.5) * 100);
      updateHud();

      // Trigger level completion when both nodes are activated and all stress lines are revealed
      if (fullLock && state.stressReveal >= 0.96) {
        state.progress = 100;
        updateHud();
        state.unlockedLevel = Math.min(
          LEVELS.length,
          Math.max(state.unlockedLevel, state.selectedLevel.id + 1)
        );
        localStorage.setItem("geode_unlocked_level", String(state.unlockedLevel));

        const totalSecs = Math.round(state.levelElapsed);
        const mins = Math.floor(totalSecs / 60);
        const secs = totalSecs % 60;
        statTime.textContent = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
        statNodes.textContent = `${state.alignedNodes} / ${state.totalNodes}`;
        statAccuracy.textContent = "100%";

        levelCompleteSummary.textContent = `Level ${state.selectedLevel.id} — ${state.selectedLevel.name}: All stress lines revealed!`;
        if (state.selectedLevel.id < LEVELS.length) {
          btnNextLevel.style.display = "flex";
          btnNextLevel.textContent = `Continue to Level ${state.selectedLevel.id + 1}`;
        } else {
          btnNextLevel.style.display = "none";
        }
        playVictoryFanfare();
        triggerFlash("34, 211, 238", 0.36);
        setGameState(GAME_STATES.LEVEL_COMPLETE);
      } else if (state.empRemaining <= 0 || (state.lives !== Infinity && state.lives <= 0)) {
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
    const isDarkCave = state.selectedLevel.id >= 2 && state.status === GAME_STATES.PLAYING;
    // Deep purple cavern gradient (darker in Level 2+)
    const bg = ctx.createRadialGradient(
      LOGICAL_WIDTH / 2,
      LOGICAL_HEIGHT * 0.45,
      60,
      LOGICAL_WIDTH / 2,
      LOGICAL_HEIGHT / 2,
      780
    );
    bg.addColorStop(0, isDarkCave ? "#180834" : "#2b1254");
    bg.addColorStop(0.55, isDarkCave ? "#0c041c" : "#160930");
    bg.addColorStop(1, isDarkCave ? "#04010a" : "#090314");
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

  function drawNodeBridge(nodeA, nodeB) {
    const bothAligned = nodeA.isAligned && nodeB.isAligned;
    const dx = nodeB.x - nodeA.x;
    const dy = nodeB.y - nodeA.y;
    const len = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);
    const pulse = 0.75 + 0.25 * Math.sin(state.elapsed * 2.4);

    ctx.save();
    const jitterY = state.bridgeInstability > 0 ? Math.sin(state.elapsed * 45) * 3 * state.bridgeInstability : 0;
    ctx.translate(nodeA.x, nodeA.y + jitterY);
    ctx.rotate(angle);

    const h = bothAligned ? 24 : 16;
    const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    grad.addColorStop(0, `rgba(216, 180, 254, ${bothAligned ? 0.5 * pulse : 0.22})`);
    grad.addColorStop(0.5, `rgba(244, 114, 182, ${bothAligned ? 0.35 * pulse : 0.1})`);
    grad.addColorStop(1, `rgba(192, 132, 252, ${bothAligned ? 0.5 * pulse : 0.22})`);

    const startX = nodeA.radius * 0.85;
    const bridgeLen = len - nodeA.radius * 0.85 - nodeB.radius * 0.85;

    ctx.fillStyle = grad;
    ctx.fillRect(startX, -h / 2, bridgeLen, h);

    // Hidden birefringent stress lines (faint when misaligned, glowing cyan & violet when aligned)
    const reveal = state.stressReveal;
    ctx.save();
    ctx.beginPath();
    ctx.rect(startX, -h / 2, bridgeLen, h);
    ctx.clip();

    const waveOffset = state.elapsed * 26;
    const step = 24;
    for (let i = 0, x = startX - step; x < startX + bridgeLen + step; x += step, i++) {
      const isCyan = i % 2 === 0;
      const shift = ((x + waveOffset) % (step * 2)) - step;
      ctx.strokeStyle = isCyan
        ? `rgba(34, 211, 238, ${0.15 + 0.78 * reveal})`
        : `rgba(168, 85, 247, ${0.15 + 0.78 * reveal})`;
      ctx.lineWidth = 1.2 + 1.8 * reveal;
      ctx.shadowColor = isCyan ? "#22d3ee" : "#a855f7";
      ctx.shadowBlur = 12 * reveal;

      ctx.beginPath();
      ctx.moveTo(x + shift * 0.15, -h / 2);
      ctx.lineTo(x + 14 + shift * 0.15, 0);
      ctx.lineTo(x + shift * 0.15, h / 2);
      ctx.stroke();
    }
    ctx.restore();

    ctx.strokeStyle = bothAligned
      ? `rgba(245, 208, 254, ${0.85 * pulse})`
      : "rgba(192, 132, 252, 0.35)";
    ctx.lineWidth = bothAligned ? 2 : 1.2;
    ctx.strokeRect(startX, -h / 2, bridgeLen, h);
    ctx.restore();

    // Relative angle indicator above the bridge
    const relDeg = Math.round((normalizeAngle(nodeB.angle - nodeA.angle) * 180) / Math.PI);
    const targetRelDeg = Math.round((normalizeAngle(nodeB.targetAngle - nodeA.targetAngle) * 180) / Math.PI);
    const midX = (nodeA.x + nodeB.x) / 2;
    const midY = (nodeA.y + nodeB.y) / 2 - 24;

    ctx.save();
    ctx.font = "600 13px monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = bothAligned ? "#22d3ee" : "#ddd6fe";
    const statusText = state.stressReveal >= 0.96
      ? "STRESS LINES REVEALED"
      : `Δ ${relDeg}° / Target ${targetRelDeg}°`;
    ctx.fillText(statusText, midX, midY);
    ctx.restore();
  }

  function drawPolariscopeNode(node) {
    const pulse = 0.8 + 0.2 * Math.sin(state.elapsed * 2.2 + node.x * 0.01);
    const deg = Math.round(((node.angle * 180) / Math.PI) % 360);

    ctx.save();
    ctx.translate(node.x, node.y);

    // Ambient node glow
    const glow = ctx.createRadialGradient(0, 0, node.radius * 0.2, 0, 0, node.radius * 1.65);
    glow.addColorStop(0, `hsla(${node.hue}, 95%, 70%, ${node.isAligned ? 0.42 * pulse : 0.18})`);
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, node.radius * 1.65, 0, Math.PI * 2);
    ctx.fill();

    // Crystal facet decoration around node (stationary in peaceful Level 1)
    ctx.save();
    if (state.selectedLevel.id !== 1) {
      ctx.rotate(state.elapsed * 0.12);
    }
    ctx.fillStyle = `hsla(${node.hue}, 75%, 52%, ${node.isAligned ? 0.28 : 0.14})`;
    ctx.strokeStyle = node.accent;
    ctx.lineWidth = node.hover ? 2.5 : 1.6;
    ctx.beginPath();
    for (let i = 0; i < node.facets; i++) {
      const a = (i / node.facets) * Math.PI * 2;
      const r = node.radius + (i % 2 === 0 ? 18 : 6);
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Target angle indicator marker on outer rim
    ctx.save();
    ctx.rotate(node.targetAngle);
    ctx.fillStyle = "#fde047";
    ctx.beginPath();
    ctx.moveTo(node.radius + 14, 0);
    ctx.lineTo(node.radius + 4, -6);
    ctx.lineTo(node.radius + 4, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 0°–360° rotation arc indicator
    ctx.strokeStyle = node.isAligned ? "rgba(253, 224, 71, 0.55)" : "rgba(216, 180, 254, 0.35)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, node.radius * 0.92, 0, node.angle || 0.001);
    ctx.stroke();

    // Rotating circular cross-filter
    ctx.save();
    ctx.rotate(node.angle);

    ctx.strokeStyle = node.isAligned ? "#fef08a" : node.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, node.radius * 0.78, 0, Math.PI * 2);
    ctx.stroke();

    // Cross-filter perpendicular blades
    ctx.strokeStyle = node.isAligned ? "rgba(254, 240, 138, 0.85)" : "rgba(233, 213, 255, 0.65)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-node.radius * 0.78, 0);
    ctx.lineTo(node.radius * 0.78, 0);
    ctx.moveTo(0, -node.radius * 0.78);
    ctx.lineTo(0, node.radius * 0.78);
    ctx.stroke();

    // Center quartz core
    ctx.fillStyle = node.isAligned ? "rgba(254, 240, 138, 0.55)" : `hsla(${node.hue}, 85%, 65%, 0.4)`;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Label & angle indicator text
    ctx.fillStyle = "#f5f3ff";
    ctx.font = "700 13px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(node.label, 0, node.radius + 36);

    ctx.fillStyle = node.lockedTimer > 0 ? "#fb7185" : node.activated ? "#22d3ee" : "#c4b5fd";
    ctx.font = "600 13px monospace";
    const statusLabel =
      node.lockedTimer > 0
        ? `LOCKED (${node.lockedTimer.toFixed(1)}s)`
        : `${deg}°${node.activated ? " • ACTIVATED" : ""}`;
    ctx.fillText(statusLabel, 0, node.radius + 54);

    if (node.lockedTimer > 0) {
      ctx.strokeStyle = "rgba(251, 113, 133, 0.85)";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, node.radius + 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.restore();
  }

  function drawResonantShards() {
    for (const s of state.shards) {
      // Predefined path trajectory indicator
      ctx.save();
      ctx.setLineDash([6, 8]);
      ctx.strokeStyle = s.warning ? "rgba(251, 113, 133, 0.55)" : "rgba(244, 114, 182, 0.22)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(s.x1, s.y1);
      ctx.lineTo(s.x2, s.y2);
      ctx.stroke();
      ctx.restore();

      // Shard glow & warning ring
      ctx.save();
      ctx.translate(s.x, s.y);
      if (s.warning || s.hitFlash > 0) {
        ctx.strokeStyle = s.hitFlash > 0 ? "rgba(248, 113, 113, 0.95)" : "rgba(251, 191, 36, 0.85)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, s.radius + 9, 0, Math.PI * 2);
        ctx.stroke();
      }

      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, s.radius * 2);
      glow.addColorStop(0, `hsla(${s.hue}, 100%, 75%, 0.75)`);
      glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, s.radius * 2, 0, Math.PI * 2);
      ctx.fill();

      // Rotating diamond crystal shard
      ctx.rotate(state.elapsed * 2.4 + s.phase);
      ctx.fillStyle = s.hitFlash > 0 ? "#f87171" : `hsla(${s.hue}, 92%, 65%, 0.9)`;
      ctx.strokeStyle = "#fbcfe8";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -s.radius);
      ctx.lineTo(s.radius * 0.65, 0);
      ctx.lineTo(0, s.radius);
      ctx.lineTo(-s.radius * 0.65, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawGameplayScene() {
    if (state.nodes.length === 2) {
      drawNodeBridge(state.nodes[0], state.nodes[1]);
    } else if (state.nodes.length >= 3) {
      drawNodeBridge(state.nodes[0], state.nodes[1]);
      drawNodeBridge(state.nodes[1], state.nodes[2]);
      drawNodeBridge(state.nodes[0], state.nodes[2]);
    }
    for (const node of state.nodes) {
      drawPolariscopeNode(node);
    }
    drawResonantShards();

    // Electric EMP shockwave visual effect
    if (state.empPulseFlash > 0) {
      const progress = 1 - state.empPulseFlash;
      const shockRadius = 40 + progress * 680;
      ctx.save();
      ctx.strokeStyle = `rgba(56, 189, 248, ${state.empPulseFlash * 0.75})`;
      ctx.lineWidth = 4 + state.empPulseFlash * 6;
      ctx.shadowColor = "#38bdf8";
      ctx.shadowBlur = 24;
      ctx.beginPath();
      ctx.arc(LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2, shockRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function render() {
    ctx.save();
    if (state.shakeTimer > 0 && state.status === GAME_STATES.PLAYING) {
      const mag = 7 * (state.shakeTimer / 0.38);
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }
    drawCaveBackground();
    if (state.status === GAME_STATES.PLAYING || state.status === GAME_STATES.PAUSED) {
      drawGameplayScene();
    }
    if (state.screenFlash.alpha > 0.01) {
      ctx.fillStyle = `rgba(${state.screenFlash.color}, ${state.screenFlash.alpha})`;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      state.screenFlash.alpha *= 0.88;
    }
    ctx.restore();
  }

  // Keyboard & mouse-drag controls for smooth filter rotation
  const keysPressed = new Set();
  const dragState = { node: null, startPointerAngle: 0, startNodeAngle: 0 };

  window.addEventListener("keydown", (e) => {
    if (["KeyA", "KeyD", "ArrowLeft", "ArrowRight"].includes(e.code)) {
      keysPressed.add(e.code);
      if (state.status === GAME_STATES.PLAYING) {
        e.preventDefault();
      }
      return;
    }

    if (e.repeat) return;

    if (e.code === "KeyP") {
      if (state.status === GAME_STATES.PLAYING) {
        playChime(400, 0.12);
        setGameState(GAME_STATES.PAUSED);
      } else if (state.status === GAME_STATES.PAUSED) {
        playChime(560, 0.12);
        setGameState(GAME_STATES.PLAYING);
      }
    } else if (e.code === "KeyR") {
      if (
        state.status === GAME_STATES.PLAYING ||
        state.status === GAME_STATES.PAUSED ||
        state.status === GAME_STATES.LEVEL_COMPLETE ||
        state.status === GAME_STATES.GAME_OVER
      ) {
        playChime(620, 0.16);
        resetLevelState();
        setGameState(GAME_STATES.PLAYING);
      }
    } else if (e.code === "Escape") {
      if (state.status === GAME_STATES.PLAYING) {
        playChime(400, 0.12);
        setGameState(GAME_STATES.PAUSED);
      } else if (state.status === GAME_STATES.PAUSED) {
        playChime(560, 0.12);
        setGameState(GAME_STATES.PLAYING);
      } else if (
        state.status === GAME_STATES.INSTRUCTIONS ||
        state.status === GAME_STATES.LEVELS
      ) {
        playChime(440, 0.12);
        setGameState(GAME_STATES.MENU);
      }
    }
  });

  window.addEventListener("keyup", (e) => {
    keysPressed.delete(e.code);
  });

  function getCanvasCoords(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * LOGICAL_WIDTH,
      y: ((e.clientY - rect.top) / rect.height) * LOGICAL_HEIGHT,
    };
  }

  canvas.addEventListener("mousedown", (e) => {
    if (state.status !== GAME_STATES.PLAYING) return;
    const pos = getCanvasCoords(e);
    for (const node of state.nodes) {
      if (node.lockedTimer <= 0 && Math.hypot(pos.x - node.x, pos.y - node.y) <= node.radius + 16) {
        dragState.node = node;
        dragState.startPointerAngle = Math.atan2(pos.y - node.y, pos.x - node.x);
        dragState.startNodeAngle = node.angle;
        state.lastUsedNodeId = node.id;
        canvas.style.cursor = "grabbing";
        advanceTutorial(2);
        break;
      }
    }
  });

  window.addEventListener("mousemove", (e) => {
    if (state.status !== GAME_STATES.PLAYING) return;
    const pos = getCanvasCoords(e);

    if (dragState.node) {
      const currentPointerAngle = Math.atan2(pos.y - dragState.node.y, pos.x - dragState.node.x);
      const delta = currentPointerAngle - dragState.startPointerAngle;
      dragState.node.angle = normalizeAngle(dragState.startNodeAngle + delta);
      advanceTutorial(3);
      return;
    }

    let hovering = false;
    for (const node of state.nodes) {
      node.hover = Math.hypot(pos.x - node.x, pos.y - node.y) <= node.radius + 16;
      if (node.hover) hovering = true;
    }
    canvas.style.cursor = hovering ? "grab" : "default";
  });

  window.addEventListener("mouseup", () => {
    if (dragState.node) {
      if (isNodeAligned(dragState.node)) {
        playChime(780, 0.14);
      }
      dragState.node = null;
      canvas.style.cursor = "default";
    }
  });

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
