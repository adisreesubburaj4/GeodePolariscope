(() => {
  const LOGICAL_WIDTH = 1280;
  const LOGICAL_HEIGHT = 720;

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  canvas.width = LOGICAL_WIDTH;
  canvas.height = LOGICAL_HEIGHT;

  const state = {
    elapsed: 0,
    polarizerAngle: 0,
    fps: 0,
  };

  let lastTimestamp = 0;

  function update(dt) {
    state.elapsed += dt;
    state.polarizerAngle = (state.polarizerAngle + dt * 0.6) % (Math.PI * 2);
    if (dt > 0) {
      state.fps = Math.round(1 / dt);
    }
  }

  function render() {
    // Clear logical canvas
    ctx.fillStyle = "#111624";
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Subtle background grid
    ctx.strokeStyle = "rgba(130, 160, 220, 0.08)";
    ctx.lineWidth = 1;
    const gridSize = 40;
    ctx.beginPath();
    for (let x = gridSize; x < LOGICAL_WIDTH; x += gridSize) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, LOGICAL_HEIGHT);
    }
    for (let y = gridSize; y < LOGICAL_HEIGHT; y += gridSize) {
      ctx.moveTo(0, y);
      ctx.lineTo(LOGICAL_WIDTH, y);
    }
    ctx.stroke();

    // Center polariscope ring
    const cx = LOGICAL_WIDTH / 2;
    const cy = LOGICAL_HEIGHT / 2;
    const radius = 150;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(state.polarizerAngle);

    ctx.strokeStyle = "#5eead4";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Polarization axis line
    ctx.strokeStyle = "rgba(94, 234, 212, 0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-radius, 0);
    ctx.lineTo(radius, 0);
    ctx.stroke();

    // Geode crystal placeholder
    ctx.fillStyle = "rgba(167, 139, 250, 0.35)";
    ctx.strokeStyle = "#a78bfa";
    ctx.lineWidth = 2;
    ctx.beginPath();
    const sides = 6;
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const r = 55;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();

    // HUD text
    ctx.fillStyle = "#e6edf7";
    ctx.font = "600 22px system-ui, sans-serif";
    ctx.fillText("Geode Polariscope", 28, 42);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "14px monospace";
    ctx.fillText(`Resolution: ${LOGICAL_WIDTH}x${LOGICAL_HEIGHT} | FPS: ${state.fps}`, 28, 68);
  }

  function gameLoop(timestamp) {
    if (lastTimestamp === 0) {
      lastTimestamp = timestamp;
    }

    // Clamp delta time to avoid large jumps when tab is inactive
    const dt = Math.min((timestamp - lastTimestamp) / 1000, 0.1);
    lastTimestamp = timestamp;

    update(dt);
    render();

    requestAnimationFrame(gameLoop);
  }

  requestAnimationFrame(gameLoop);
})();

