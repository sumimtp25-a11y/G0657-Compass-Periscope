const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const pressureValueEl = document.getElementById("pressureValue");
const pressureFillEl = document.getElementById("pressureFill");
const bearingValueEl = document.getElementById("bearingValue");
const statusBadgeEl = document.getElementById("statusBadge");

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
  level: 1,
  levelGoal: 3, // Level 1 objective: collect 3 target markers
  levelComplete: false,
  score: 0,
  paused: false,
  lastTime: 0,
  hitFlash: 0,
  pressure: 10, // calm starter pressure (0..100)
  displayPressure: 10, // smoothed needle value
  pressureCritical: false,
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
  invulnTimer: 0, // brief grace period after collision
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

// --- Patrolling Entities (Calm Starter Level) ---
function randomMapPoint(margin = 48) {
  return {
    x: margin + Math.random() * (canvas.width - margin * 2),
    y: margin + Math.random() * (canvas.height - margin * 2),
  };
}

const patrols = [
  {
    type: "linear",
    x: 240,
    y: 120,
    startX: 160,
    startY: 120,
    endX: 380,
    endY: 120,
    speed: 48, // calm starter speed
    radius: 13,
    color: "#991b1b",
  },
  {
    type: "linear",
    x: 610,
    y: 350,
    startX: 610,
    startY: 250,
    endX: 610,
    endY: 420,
    speed: 52, // calm starter speed
    radius: 13,
    color: "#991b1b",
  },
];

// --- Periscope / Azimuth Needle ---
const periscope = {
  angle: 0, // bearing in radians
  range: 240,
  coneHalfAngle: 0.14, // ~8 deg either side
  onSafeCorridor: false,
  corridorAligned: false,
  scanProgress: 0, // 0..1 while scanning a clear corridor
  corridorConfirmed: false,
  bearingDeg: 0,
};

// --- Input Handling ---
const keys = new Set();

window.addEventListener("keydown", (e) => {
  if (state.levelComplete && (e.code === "KeyR" || e.code === "Enter")) {
    resetLevel1();
    return;
  }
  if (e.code === "Space") {
    e.preventDefault();
    if (!state.levelComplete) {
      state.paused = !state.paused;
    }
    return;
  }
  keys.add(e.code);
});

window.addEventListener("keyup", (e) => {
  keys.delete(e.code);
});

canvas.addEventListener("mousemove", (e) => {
  const rect = canvas.getBoundingClientRect();
  const mx = ((e.clientX - rect.left) / rect.width) * canvas.width;
  const my = ((e.clientY - rect.top) / rect.height) * canvas.height;
  periscope.angle = Math.atan2(my - player.y, mx - player.x);
});

// --- Helpers ---
function resetLevel1() {
  state.level = 1;
  state.levelGoal = 3;
  state.levelComplete = false;
  state.score = 0;
  state.paused = false;
  state.hitFlash = 0;
  state.pressure = 10;
  state.displayPressure = 10;
  state.pressureCritical = false;
  scoreEl.textContent = "0";

  player.x = canvas.width / 2;
  player.y = canvas.height / 2;
  player.vx = 0;
  player.vy = 0;
  player.invulnTimer = 0;

  periscope.scanProgress = 0;
  periscope.corridorConfirmed = false;

  target.x = 640;
  target.y = 250;
}

function respawnTarget() {
  const padding = target.radius + 24;
  target.x = padding + Math.random() * (canvas.width - padding * 2);
  target.y = padding + Math.random() * (canvas.height - padding * 2);
}

function distPointToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function isCorridorClear(x1, y1, x2, y2, clearance = 28) {
  for (const p of patrols) {
    if (distPointToSegment(p.x, p.y, x1, y1, x2, y2) < p.radius + clearance) {
      return false;
    }
  }
  return true;
}

function isColliding(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const distSum = a.radius + b.radius;
  return dx * dx + dy * dy <= distSum * distSum;
}

// --- Update Game Logic ---
function update(dt) {
  if (state.paused || state.levelComplete) return;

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
    scoreEl.textContent = `${state.score}/${state.levelGoal}`;
    state.pressure = Math.max(0, state.pressure - 18);
    periscope.scanProgress = 0;
    periscope.corridorConfirmed = false;

    if (state.score >= state.levelGoal) {
      state.levelComplete = true;
    } else {
      respawnTarget();
    }
  }

  // Update patrolling entities dynamically across the map
  for (const p of patrols) {
    if (p.type === "linear") {
      const dx = p.endX - p.x;
      const dy = p.endY - p.y;
      const dist = Math.hypot(dx, dy);
      const step = p.speed * dt;

      if (dist <= step || dist < 1) {
        // Reached waypoint — pick a new dynamic destination across the map
        p.x = p.endX;
        p.y = p.endY;
        p.startX = p.x;
        p.startY = p.y;
        const next = randomMapPoint(52);
        p.endX = next.x;
        p.endY = next.y;
        p.speed = 85 + Math.random() * 65;
      } else {
        p.x += (dx / dist) * step;
        p.y += (dy / dist) * step;
      }
    } else if (p.type === "orbit") {
      p.driftTimer -= dt;
      if (p.driftTimer <= 0) {
        const next = randomMapPoint(p.orbitR + 36);
        p.targetCenterX = next.x;
        p.targetCenterY = next.y;
        p.driftTimer = 4 + Math.random() * 4;
      }
      // Smoothly drift orbit center toward new map region
      p.centerX += (p.targetCenterX - p.centerX) * Math.min(1, 0.8 * dt);
      p.centerY += (p.targetCenterY - p.centerY) * Math.min(1, 0.8 * dt);

      p.angle += p.angularSpeed * dt;
      p.x = p.centerX + Math.cos(p.angle) * p.orbitR;
      p.y = p.centerY + Math.sin(p.angle) * p.orbitR;
    }

    // Clamp patrol inside chart border
    const pm = 18 + p.radius;
    p.x = Math.max(pm, Math.min(canvas.width - pm, p.x));
    p.y = Math.max(pm, Math.min(canvas.height - pm, p.y));

    // Update hit timers
    if (player.invulnTimer > 0) {
      player.invulnTimer = Math.max(0, player.invulnTimer - dt);
    }
    if (state.hitFlash > 0) {
      state.hitFlash = Math.max(0, state.hitFlash - dt * 2.5);
    }

    // Check collision with player (with invulnerability frames + knockback)
    if (player.invulnTimer <= 0 && isColliding(player, p)) {
      state.score = Math.max(0, state.score - 1);
      scoreEl.textContent = state.score;
      player.invulnTimer = 1.2;
      state.hitFlash = 0.85;
      state.pressure = Math.min(100, state.pressure + 22);

      const nx = player.x - p.x;
      const ny = player.y - p.y;
      const dist = Math.hypot(nx, ny) || 1;
      const knockSpeed = 320;
      player.vx = (nx / dist) * knockSpeed;
      player.vy = (ny / dist) * knockSpeed;
    }
  }

  // Update central pressure gauge dynamically based on navigation state
  let minPatrolDist = Infinity;
  for (const p of patrols) {
    minPatrolDist = Math.min(minPatrolDist, Math.hypot(player.x - p.x, player.y - p.y));
  }

  const speed = Math.hypot(player.vx, player.vy);
  const speedRatio = speed / player.maxSpeed;
  const nearBorder =
    player.x < 56 ||
    player.x > canvas.width - 56 ||
    player.y < 56 ||
    player.y > canvas.height - 56;

  let pressureDelta = 0;
  // Navigation speed adds slight strain unless inside a verified corridor
  pressureDelta += speedRatio * (periscope.corridorConfirmed ? 2 : 6);
  // Patrol proximity increases pressure sharply
  if (minPatrolDist < 120) {
    pressureDelta += 14 + (1 - minPatrolDist / 120) * 12;
  }
  // Navigating close to chart borders adds minor pressure
  if (nearBorder) {
    pressureDelta += 5;
  }
  // Relief when calm, stationary, or inside a verified corridor
  if (periscope.corridorConfirmed) {
    pressureDelta -= 12;
  } else if (minPatrolDist >= 120) {
    pressureDelta -= speedRatio < 0.15 ? 8 : 4;
  }

  state.pressure = Math.max(0, Math.min(100, state.pressure + pressureDelta * dt));
  state.displayPressure += (state.pressure - state.displayPressure) * Math.min(1, 8 * dt);
  state.pressureCritical = state.pressure >= 75;
  if (state.pressure >= 100) {
    state.pressure = 0;
    state.displayPressure = 0;
    state.score = Math.max(0, state.score - 1);
    scoreEl.textContent = state.score;
    state.hitFlash = 0.95;
  }

  // Update HTML HUD
  const pct = Math.round(state.pressure);
  pressureValueEl.textContent = `${pct}%`;
  pressureFillEl.style.width = `${pct}%`;
  pressureFillEl.classList.toggle("critical", state.pressureCritical);
  bearingValueEl.textContent = `${String(periscope.bearingDeg).padStart(3, "0")}°`;

  statusBadgeEl.classList.remove("caution", "critical");
  if (state.pressureCritical) {
    statusBadgeEl.textContent = "CRITICAL";
    statusBadgeEl.classList.add("critical");
  } else if (!periscope.onSafeCorridor) {
    statusBadgeEl.textContent = "CAUTION";
    statusBadgeEl.classList.add("caution");
  } else if (periscope.corridorConfirmed) {
    statusBadgeEl.textContent = "VERIFIED";
  } else {
    statusBadgeEl.textContent = "CLEAR";
  }

  // Update azimuth needle periscope bearing & connect scan to safe-corridor detection
  const rawDeg = (periscope.angle * 180) / Math.PI + 90;
  periscope.bearingDeg = ((Math.round(rawDeg) % 360) + 360) % 360;

  const endX = player.x + Math.cos(periscope.angle) * periscope.range;
  const endY = player.y + Math.sin(periscope.angle) * periscope.range;
  const beamClear = isCorridorClear(player.x, player.y, endX, endY, 26);

  const targetAngle = Math.atan2(target.y - player.y, target.x - player.x);
  let angleDiff = targetAngle - periscope.angle;
  while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
  while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

  periscope.corridorAligned = Math.abs(angleDiff) <= periscope.coneHalfAngle * 1.4;
  periscope.onSafeCorridor = beamClear;

  const corridorClear = isCorridorClear(player.x, player.y, target.x, target.y, 28);
  if (periscope.corridorAligned && beamClear && corridorClear) {
    periscope.scanProgress = Math.min(1, periscope.scanProgress + dt * 1.4);
    if (periscope.scanProgress >= 1) {
      periscope.corridorConfirmed = true;
    }
  } else {
    periscope.scanProgress = Math.max(0, periscope.scanProgress - dt * 1.8);
    if (!corridorClear) {
      periscope.corridorConfirmed = false;
    }
  }
}

function drawAzimuthPeriscope(c) {
  const color = periscope.onSafeCorridor ? "#0f766e" : "#7c2d12";
  const coneFill = periscope.onSafeCorridor
    ? "rgba(20, 184, 166, 0.22)"
    : "rgba(180, 83, 9, 0.14)";

  c.save();
  c.translate(player.x, player.y);

  // Periscope sight cone
  c.beginPath();
  c.moveTo(0, 0);
  c.arc(
    0,
    0,
    periscope.range,
    periscope.angle - periscope.coneHalfAngle,
    periscope.angle + periscope.coneHalfAngle
  );
  c.closePath();
  c.fillStyle = coneFill;
  c.fill();

  // Azimuth dial ring around player
  const ringR = player.radius + 14;
  c.strokeStyle = "rgba(74, 56, 36, 0.45)";
  c.lineWidth = 1;
  c.beginPath();
  c.arc(0, 0, ringR, 0, Math.PI * 2);
  c.stroke();

  // Tick marks every 30°
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const inner = i % 3 === 0 ? ringR - 5 : ringR - 3;
    c.beginPath();
    c.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
    c.lineTo(Math.cos(a) * ringR, Math.sin(a) * ringR);
    c.stroke();
  }

  // Azimuth needle line
  c.save();
  c.rotate(periscope.angle);
  c.strokeStyle = color;
  c.lineWidth = 2;
  c.setLineDash([6, 4]);
  c.beginPath();
  c.moveTo(ringR, 0);
  c.lineTo(periscope.range, 0);
  c.stroke();
  c.setLineDash([]);

  // Needle pointer tip on the dial ring
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(ringR + 9, 0);
  c.lineTo(ringR - 3, -5);
  c.lineTo(ringR - 3, 5);
  c.closePath();
  c.fill();
  c.restore();

  // Bearing readout label & scan state
  let label = `${String(periscope.bearingDeg).padStart(3, "0")}°`;
  if (!periscope.onSafeCorridor) {
    label += " HAZARD";
  } else if (periscope.corridorConfirmed) {
    label += " VERIFIED";
  } else if (periscope.corridorAligned && periscope.scanProgress > 0) {
    label += ` SCAN ${Math.round(periscope.scanProgress * 100)}%`;
  } else {
    label += " SAFE";
  }
  c.font = "bold 11px Georgia, serif";
  c.textAlign = "center";
  c.textBaseline = "bottom";
  c.fillStyle = color;
  c.fillText(label, 0, -ringR - 6);

  c.restore();
}

function drawPlayer(c) {
  // Blink gently during invulnerability frames
  if (player.invulnTimer > 0 && Math.floor(player.invulnTimer * 10) % 2 === 0) {
    return;
  }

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

function drawPatrols(c) {
  for (const p of patrols) {
    // Draw faint dashed patrol route
    c.save();
    c.strokeStyle = "rgba(153, 27, 27, 0.25)";
    c.lineWidth = 1;
    c.setLineDash([4, 4]);
    c.beginPath();
    if (p.type === "linear") {
      c.moveTo(p.startX, p.startY);
      c.lineTo(p.endX, p.endY);
    } else if (p.type === "orbit") {
      c.arc(p.centerX, p.centerY, p.orbitR, 0, Math.PI * 2);
    }
    c.stroke();
    c.setLineDash([]);

    // Draw patrol entity (hazard diamond marker)
    c.translate(p.x, p.y);
    c.fillStyle = p.color;
    c.strokeStyle = "#fef2f2";
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(0, -p.radius);
    c.lineTo(p.radius, 0);
    c.lineTo(0, p.radius);
    c.lineTo(-p.radius, 0);
    c.closePath();
    c.fill();
    c.stroke();
    c.restore();
  }
}

function drawSafeCorridors(c) {
  // Draw dynamic safe navigation corridor between player and target
  const clear = isCorridorClear(player.x, player.y, target.x, target.y, 28);
  const dx = target.x - player.x;
  const dy = target.y - player.y;
  const len = Math.hypot(dx, dy);
  if (len < 1) return;

  const angle = Math.atan2(dy, dx);
  const halfWidth = 22;

  c.save();
  c.translate(player.x, player.y);
  c.rotate(angle);

  c.fillStyle = !clear
    ? "rgba(220, 38, 38, 0.14)"
    : periscope.corridorConfirmed
      ? "rgba(16, 185, 129, 0.24)"
      : "rgba(20, 184, 166, 0.12)";
  c.fillRect(0, -halfWidth, len, halfWidth * 2);

  c.strokeStyle = !clear
    ? "rgba(185, 28, 28, 0.55)"
    : periscope.corridorConfirmed
      ? "rgba(5, 150, 105, 0.85)"
      : "rgba(15, 118, 110, 0.45)";
  c.lineWidth = periscope.corridorConfirmed ? 2 : 1.25;
  c.setLineDash([8, 6]);
  c.beginPath();
  c.moveTo(0, -halfWidth);
  c.lineTo(len, -halfWidth);
  c.moveTo(0, halfWidth);
  c.lineTo(len, halfWidth);
  c.stroke();
  c.setLineDash([]);

  c.restore();
}

function drawPressureGauge(c) {
  const gx = canvas.width / 2;
  const gy = 58;
  const r = 34;
  const startA = Math.PI * 0.78;
  const endA = Math.PI * 2.22;
  const critA = startA + (endA - startA) * 0.75;
  const valA = startA + (endA - startA) * (state.displayPressure / 100);

  c.save();
  c.translate(gx, gy);

  // Dial backing
  c.beginPath();
  c.arc(0, 0, r + 4, 0, Math.PI * 2);
  c.fillStyle = "rgba(244, 232, 207, 0.92)";
  c.fill();
  c.lineWidth = 2.5;
  c.strokeStyle = state.pressureCritical ? "#b91c1c" : "rgba(74, 56, 36, 0.75)";
  c.stroke();

  // Normal arc
  c.beginPath();
  c.arc(0, 0, r - 4, startA, critA);
  c.strokeStyle = "rgba(15, 118, 110, 0.55)";
  c.lineWidth = 5;
  c.stroke();

  // Critical zone arc (>= 75%)
  c.beginPath();
  c.arc(0, 0, r - 4, critA, endA);
  c.strokeStyle = state.pressureCritical ? "#dc2626" : "rgba(185, 28, 28, 0.65)";
  c.lineWidth = 5;
  c.stroke();

  // Needle
  c.save();
  c.rotate(valA);
  c.beginPath();
  c.moveTo(-4, 0);
  c.lineTo(r - 7, 0);
  c.strokeStyle = state.pressureCritical ? "#991b1b" : "#1f2937";
  c.lineWidth = 2;
  c.stroke();
  c.restore();

  // Center pivot pin
  c.beginPath();
  c.arc(0, 0, 3.5, 0, Math.PI * 2);
  c.fillStyle = "#78350f";
  c.fill();

  // Readout label
  c.font = "bold 10px Georgia, serif";
  c.textAlign = "center";
  c.fillStyle = state.pressureCritical ? "#b91c1c" : "#4a3824";
  c.fillText(`${Math.round(state.pressure)}%`, 0, 17);
  c.font = "bold 9px Georgia, serif";
  c.fillText(state.pressureCritical ? "CRITICAL" : "PRESSURE", 0, r + 15);

  c.restore();
}

// --- Render Scene ---
function render() {
  // Stamp the pre-rendered unseen cartographer chart canvas
  ctx.drawImage(chartCanvas, 0, 0);

  // Draw dynamic safe navigation corridor between patrolling entities
  drawSafeCorridors(ctx);

  // Draw patrolling entities & routes
  drawPatrols(ctx);

  // Draw target marker
  ctx.beginPath();
  ctx.arc(target.x, target.y, target.radius, 0, Math.PI * 2);
  ctx.fillStyle = target.color;
  ctx.fill();
  ctx.strokeStyle = "#fef2f2";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Draw azimuth needle periscope
  drawAzimuthPeriscope(ctx);

  // Draw player character
  drawPlayer(ctx);

  // Draw central pressure gauge
  drawPressureGauge(ctx);

  // Brief red flash on patrol collision
  if (state.hitFlash > 0) {
    ctx.fillStyle = `rgba(185, 28, 28, ${state.hitFlash * 0.28})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  // Level 1 Complete overlay
  if (state.levelComplete) {
    ctx.fillStyle = "rgba(42, 30, 18, 0.72)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#f9f1e1";
    ctx.font = "bold 30px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("LEVEL 1 COMPLETE", canvas.width / 2, canvas.height / 2 - 22);

    ctx.font = "16px Georgia, serif";
    ctx.fillStyle = "#e6d2aa";
    ctx.fillText(
      `Objectives: ${state.score}/${state.levelGoal} · Final Pressure: ${Math.round(state.pressure)}%`,
      canvas.width / 2,
      canvas.height / 2 + 12
    );

    ctx.font = "14px Georgia, serif";
    ctx.fillStyle = "#facc15";
    ctx.fillText("Press Enter or R to play again", canvas.width / 2, canvas.height / 2 + 44);
  } else if (state.paused) {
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

// Build offscreen chart once and start on the calm starter level
buildCartographerChart();
scoreEl.textContent = `0/${state.levelGoal}`;
target.x = 640;
target.y = 250;
requestAnimationFrame((timestamp) => {
  state.lastTime = timestamp;
  gameLoop(timestamp);
});
