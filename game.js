const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");

// --- Offscreen (Unseen) Cartographer Chart Canvas ---
const chartCanvas = document.createElement("canvas");
chartCanvas.width = canvas.width;
chartCanvas.height = canvas.height;
const chartCtx = chartCanvas.getContext("2d");

function drawCompassRose(c, cx, cy, outerR) {
  c.save();
  c.translate(cx, cy);
  c.strokeStyle = "rgba(74, 56, 36, 0.45)";
  c.fillStyle = "rgba(74, 56, 36, 0.35)";
  c.lineWidth = 1.2;

  // Outer rings
  c.beginPath();
  c.arc(0, 0, outerR, 0, Math.PI * 2);
  c.stroke();

  c.beginPath();
  c.arc(0, 0, outerR * 0.82, 0, Math.PI * 2);
  c.stroke();

  // 8-point star
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    const isCardinal = i % 2 === 0;
    const len = isCardinal ? outerR * 0.95 : outerR * 0.65;
    const spread = isCardinal ? 0.18 : 0.14;

    c.save();
    c.rotate(angle);

    // Filled half
    c.beginPath();
    c.moveTo(0, -len);
    c.lineTo(outerR * spread, 0);
    c.lineTo(0, 0);
    c.closePath();
    c.fill();

    // Outlined half
    c.beginPath();
    c.moveTo(0, -len);
    c.lineTo(-outerR * spread, 0);
    c.lineTo(0, 0);
    c.closePath();
    c.stroke();

    c.restore();
  }

  // Cardinal labels
  c.fillStyle = "rgba(74, 56, 36, 0.7)";
  c.font = "bold 11px Georgia, serif";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText("N", 0, -outerR - 10);
  c.fillText("S", 0, outerR + 10);
  c.fillText("E", outerR + 10, 0);
  c.fillText("W", -outerR - 10, 0);

  c.restore();
}

function buildCartographerChart() {
  const w = chartCanvas.width;
  const h = chartCanvas.height;

  // 1. Aged parchment base gradient
  const grad = chartCtx.createRadialGradient(
    w * 0.5,
    h * 0.5,
    w * 0.1,
    w * 0.5,
    h * 0.5,
    w * 0.7
  );
  grad.addColorStop(0, "#f4e8cf");
  grad.addColorStop(0.65, "#e6d2aa");
  grad.addColorStop(1, "#c8ab7c");
  chartCtx.fillStyle = grad;
  chartCtx.fillRect(0, 0, w, h);

  // 2. Subtle latitude & longitude graticule grid
  const step = 50;
  chartCtx.strokeStyle = "rgba(92, 68, 42, 0.18)";
  chartCtx.lineWidth = 1;
  chartCtx.beginPath();
  for (let x = step; x < w; x += step) {
    chartCtx.moveTo(x, 0);
    chartCtx.lineTo(x, h);
  }
  for (let y = step; y < h; y += step) {
    chartCtx.moveTo(0, y);
    chartCtx.lineTo(w, y);
  }
  chartCtx.stroke();

  // 3. Rhumb lines radiating from compass center
  const roseX = w - 120;
  const roseY = h - 110;
  chartCtx.strokeStyle = "rgba(107, 81, 52, 0.12)";
  chartCtx.lineWidth = 1;
  chartCtx.beginPath();
  for (let i = 0; i < 16; i++) {
    const angle = (i * Math.PI) / 8;
    chartCtx.moveTo(roseX, roseY);
    chartCtx.lineTo(roseX + Math.cos(angle) * w, roseY + Math.sin(angle) * w);
  }
  chartCtx.stroke();

  // 4. Decorative contour rings (subtle island/landmass shapes)
  const islands = [
    { x: 185, y: 165, rx: 95, ry: 60 },
    { x: 520, y: 140, rx: 70, ry: 45 },
    { x: 260, y: 370, rx: 110, ry: 50 },
  ];
  chartCtx.strokeStyle = "rgba(92, 68, 42, 0.28)";
  chartCtx.lineWidth = 1.1;
  for (const isl of islands) {
    for (let ring = 0; ring < 3; ring++) {
      const scale = 1 - ring * 0.26;
      chartCtx.beginPath();
      chartCtx.ellipse(isl.x, isl.y, isl.rx * scale, isl.ry * scale, -0.2, 0, Math.PI * 2);
      chartCtx.fillStyle = ring === 0 ? "rgba(196, 173, 132, 0.25)" : "transparent";
      if (ring === 0) chartCtx.fill();
      chartCtx.stroke();
    }
  }

  // 5. Compass rose
  drawCompassRose(chartCtx, roseX, roseY, 44);

  // 6. Scale bar
  const sbX = 32;
  const sbY = h - 32;
  chartCtx.strokeStyle = "rgba(74, 56, 36, 0.65)";
  chartCtx.fillStyle = "rgba(74, 56, 36, 0.65)";
  chartCtx.lineWidth = 1.5;
  chartCtx.beginPath();
  chartCtx.moveTo(sbX, sbY);
  chartCtx.lineTo(sbX + 120, sbY);
  for (let i = 0; i <= 4; i++) {
    const tx = sbX + i * 30;
    chartCtx.moveTo(tx, sbY - 5);
    chartCtx.lineTo(tx, sbY + 5);
  }
  chartCtx.stroke();
  chartCtx.font = "10px Georgia, serif";
  chartCtx.textAlign = "left";
  chartCtx.fillText("0", sbX - 2, sbY - 10);
  chartCtx.textAlign = "right";
  chartCtx.fillText("100 NM", sbX + 124, sbY - 10);

  // 7. Double cartographic border frame
  chartCtx.strokeStyle = "rgba(74, 56, 36, 0.6)";
  chartCtx.lineWidth = 2;
  chartCtx.strokeRect(10, 10, w - 20, h - 20);
  chartCtx.lineWidth = 1;
  chartCtx.strokeRect(16, 16, w - 32, h - 32);
}

// --- Game State ---
const state = {
  score: 0,
  paused: false,
  lastTime: 0,
};

// --- Player Character ---
const player = {
  x: canvas.width / 2,
  y: canvas.height / 2,
  vx: 0,
  vy: 0,
  radius: 16,
  maxSpeed: 280, // pixels per second
  accel: 1200, // acceleration (px/s^2)
  friction: 8, // damping factor when coasting
  angle: 0, // facing direction in radians
  moving: false,
  color: "#1e3a8a",
  trimColor: "#f8fafc",
};

// --- Collectible Target ---
const target = {
  x: 150,
  y: 120,
  radius: 12,
  color: "#b91c1c",
};

// --- Input Handling ---
const keys = new Set();

window.addEventListener("keydown", (e) => {
  if (e.code === "Space") {
    e.preventDefault();
    state.paused = !state.paused;
    return;
  }
  keys.add(e.code);
});

window.addEventListener("keyup", (e) => {
  keys.delete(e.code);
});

// --- Helpers ---
function respawnTarget() {
  const padding = target.radius + 24;
  target.x = padding + Math.random() * (canvas.width - padding * 2);
  target.y = padding + Math.random() * (canvas.height - padding * 2);
}

function isColliding(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const distSum = a.radius + b.radius;
  return dx * dx + dy * dy <= distSum * distSum;
}

// --- Update Game Logic ---
function update(dt) {
  if (state.paused) return;

  let inputX = 0;
  let inputY = 0;

  if (keys.has("ArrowLeft") || keys.has("KeyA")) inputX -= 1;
  if (keys.has("ArrowRight") || keys.has("KeyD")) inputX += 1;
  if (keys.has("ArrowUp") || keys.has("KeyW")) inputY -= 1;
  if (keys.has("ArrowDown") || keys.has("KeyS")) inputY += 1;

  player.moving = inputX !== 0 || inputY !== 0;

  if (player.moving) {
    // Normalize diagonal input
    const len = Math.hypot(inputX, inputY);
    inputX /= len;
    inputY /= len;

    // Smooth acceleration
    player.vx += inputX * player.accel * dt;
    player.vy += inputY * player.accel * dt;

    // Clamp to max speed
    const speed = Math.hypot(player.vx, player.vy);
    if (speed > player.maxSpeed) {
      player.vx = (player.vx / speed) * player.maxSpeed;
      player.vy = (player.vy / speed) * player.maxSpeed;
    }

    // Smoothly rotate toward movement direction (shortest angle)
    const targetAngle = Math.atan2(player.vy, player.vx);
    let diff = targetAngle - player.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    player.angle += diff * Math.min(1, 12 * dt);
  } else {
    // Apply smooth friction/deceleration
    const damping = Math.exp(-player.friction * dt);
    player.vx *= damping;
    player.vy *= damping;
    if (Math.hypot(player.vx, player.vy) < 1) {
      player.vx = 0;
      player.vy = 0;
    }
  }

  player.x += player.vx * dt;
  player.y += player.vy * dt;

  // Keep player inside the cartographer border frame & zero edge velocity
  const minX = 18 + player.radius;
  const maxX = canvas.width - 18 - player.radius;
  const minY = 18 + player.radius;
  const maxY = canvas.height - 18 - player.radius;

  if (player.x < minX) {
    player.x = minX;
    player.vx = 0;
  } else if (player.x > maxX) {
    player.x = maxX;
    player.vx = 0;
  }

  if (player.y < minY) {
    player.y = minY;
    player.vy = 0;
  } else if (player.y > maxY) {
    player.y = maxY;
    player.vy = 0;
  }

  // Check collision with target
  if (isColliding(player, target)) {
    state.score += 1;
    scoreEl.textContent = state.score;
    respawnTarget();
  }
}

function drawPlayer(c) {
  c.save();
  c.translate(player.x, player.y);
  c.rotate(player.angle);

  // Soft shadow on parchment
  c.fillStyle = "rgba(42, 30, 18, 0.28)";
  c.beginPath();
  c.ellipse(-2, 4, player.radius + 2, player.radius * 0.72, 0, 0, Math.PI * 2);
  c.fill();

  // Character body (explorer vessel / arrow marker)
  c.beginPath();
  c.moveTo(player.radius + 4, 0); // bow (front)
  c.lineTo(-player.radius + 2, -player.radius * 0.75);
  c.lineTo(-player.radius * 0.45, 0);
  c.lineTo(-player.radius + 2, player.radius * 0.75);
  c.closePath();

  c.fillStyle = player.color;
  c.fill();
  c.strokeStyle = player.trimColor;
  c.lineWidth = 2;
  c.stroke();

  // Small center lantern/compass dot
  c.beginPath();
  c.arc(2, 0, 3.5, 0, Math.PI * 2);
  c.fillStyle = "#facc15";
  c.fill();

  c.restore();
}

// --- Render Scene ---
function render() {
  // Stamp the pre-rendered unseen cartographer chart canvas
  ctx.drawImage(chartCanvas, 0, 0);

  // Draw target marker
  ctx.beginPath();
  ctx.arc(target.x, target.y, target.radius, 0, Math.PI * 2);
  ctx.fillStyle = target.color;
  ctx.fill();
  ctx.strokeStyle = "#fef2f2";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Draw player character
  drawPlayer(ctx);

  // Pause overlay
  if (state.paused) {
    ctx.fillStyle = "rgba(42, 30, 18, 0.55)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#f9f1e1";
    ctx.font = "bold 28px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("PAUSED", canvas.width / 2, canvas.height / 2);
  }
}

// --- Main Game Loop ---
function gameLoop(timestamp) {
  const dt = Math.min((timestamp - state.lastTime) / 1000, 0.05);
  state.lastTime = timestamp;

  update(dt);
  render();

  requestAnimationFrame(gameLoop);
}

// Build offscreen chart once and start the game
buildCartographerChart();
respawnTarget();
requestAnimationFrame((timestamp) => {
  state.lastTime = timestamp;
  gameLoop(timestamp);
});
