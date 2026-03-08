import type { PoseMovement } from "./poseDetection";

export interface Player {
  x: number;
  y: number;
  width: number;
  height: number;
  vy: number;
  isJumping: boolean;
  isPunching: boolean;
  punchTimer: number;
  lane: number; // 0=top, 1=mid, 2=bottom
}

export interface Obstacle {
  x: number;
  y: number;
  width: number;
  height: number;
  type: "block" | "spike" | "fireball";
  lane: number;
  speed: number;
  destroyed: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface GameState {
  player: Player;
  obstacles: Obstacle[];
  particles: Particle[];
  score: number;
  level: number;
  gameOver: boolean;
  groundY: number;
  time: number;
  spawnTimer: number;
  combo: number;
  lastMovement: PoseMovement;
}

const CANVAS_W = 800;
const CANVAS_H = 500;
const GROUND_Y = 400;
const LANES = [180, 280, 360];
const PLAYER_W = 50;
const PLAYER_H = 60;

export function createGameState(): GameState {
  return {
    player: {
      x: 120,
      y: LANES[1],
      width: PLAYER_W,
      height: PLAYER_H,
      vy: 0,
      isJumping: false,
      isPunching: false,
      punchTimer: 0,
      lane: 1,
    },
    obstacles: [],
    particles: [],
    score: 0,
    level: 1,
    gameOver: false,
    groundY: GROUND_Y,
    time: 0,
    spawnTimer: 0,
    combo: 0,
    lastMovement: "idle",
  };
}

export function updateGame(state: GameState, movement: PoseMovement, dt: number): GameState {
  if (state.gameOver) return state;

  const s = { ...state };
  s.time += dt;
  s.score += dt * 10 * s.level;
  s.level = Math.floor(s.time / 15) + 1;
  s.lastMovement = movement;

  // Player movement
  const player = { ...s.player };

  // Lane switching (lean left/right)
  if (movement === "left" && player.lane > 0) {
    player.lane = Math.max(0, player.lane - 1);
  } else if (movement === "right" && player.lane < 2) {
    player.lane = Math.min(2, player.lane + 1);
  }

  // Target Y based on lane
  const targetY = LANES[player.lane];
  player.y += (targetY - player.y) * 0.15;

  // Jump (squat)
  if (movement === "jump" && !player.isJumping) {
    player.isJumping = true;
    player.vy = -12;
  }

  if (player.isJumping) {
    player.vy += 0.6; // gravity
    player.y += player.vy;
    if (player.y >= LANES[player.lane]) {
      player.y = LANES[player.lane];
      player.isJumping = false;
      player.vy = 0;
    }
  }

  // Punch
  if (movement === "punch") {
    player.isPunching = true;
    player.punchTimer = 15;
  }
  if (player.punchTimer > 0) {
    player.punchTimer--;
    if (player.punchTimer === 0) player.isPunching = false;
  }

  s.player = player;

  // Spawn obstacles
  s.spawnTimer -= dt;
  if (s.spawnTimer <= 0) {
    const baseSpeed = 3 + s.level * 0.5;
    const lane = Math.floor(Math.random() * 3);
    const types: Obstacle["type"][] = ["block", "spike", "fireball"];
    const type = types[Math.floor(Math.random() * types.length)];
    s.obstacles.push({
      x: CANVAS_W + 50,
      y: LANES[lane],
      width: type === "fireball" ? 35 : 45,
      height: type === "spike" ? 50 : 40,
      type,
      lane,
      speed: baseSpeed + Math.random() * 2,
      destroyed: false,
    });
    s.spawnTimer = Math.max(0.5, 2 - s.level * 0.1) + Math.random() * 0.5;
  }

  // Update obstacles
  s.obstacles = s.obstacles
    .map((o) => ({ ...o, x: o.x - o.speed }))
    .filter((o) => o.x > -100 && !o.destroyed);

  // Collision detection
  for (const obs of s.obstacles) {
    const px = player.x;
    const py = player.y;

    // Punch destroys nearby obstacles
    if (player.isPunching && obs.x < px + 120 && obs.x > px && Math.abs(obs.y - py) < 50) {
      obs.destroyed = true;
      s.combo++;
      s.score += 50 * s.combo;
      // Spawn particles
      for (let i = 0; i < 8; i++) {
        s.particles.push({
          x: obs.x,
          y: obs.y,
          vx: (Math.random() - 0.5) * 8,
          vy: (Math.random() - 0.5) * 8,
          life: 30,
          maxLife: 30,
          color: obs.type === "fireball" ? "hsl(25, 100%, 55%)" : "hsl(180, 100%, 50%)",
          size: 4 + Math.random() * 4,
        });
      }
      continue;
    }

    // Player collision
    if (
      !obs.destroyed &&
      obs.x < px + player.width - 10 &&
      obs.x + obs.width > px + 10 &&
      Math.abs(obs.y - py) < 35
    ) {
      s.gameOver = true;
      // Explosion particles
      for (let i = 0; i < 20; i++) {
        s.particles.push({
          x: px + player.width / 2,
          y: py,
          vx: (Math.random() - 0.5) * 12,
          vy: (Math.random() - 0.5) * 12,
          life: 40,
          maxLife: 40,
          color: "hsl(0, 80%, 55%)",
          size: 3 + Math.random() * 6,
        });
      }
    }
  }

  if (movement !== "punch") {
    s.combo = 0;
  }

  // Update particles
  s.particles = s.particles
    .map((p) => ({
      ...p,
      x: p.x + p.vx,
      y: p.y + p.vy,
      life: p.life - 1,
      vy: p.vy + 0.2,
    }))
    .filter((p) => p.life > 0);

  return s;
}

export function renderGame(ctx: CanvasRenderingContext2D, state: GameState) {
  const { player, obstacles, particles } = state;

  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

  // Background grid
  ctx.strokeStyle = "hsla(180, 100%, 50%, 0.07)";
  ctx.lineWidth = 1;
  const gridSize = 40;
  const offset = (state.time * 60) % gridSize;
  for (let x = -offset; x < CANVAS_W; x += gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, CANVAS_H);
    ctx.stroke();
  }
  for (let y = 0; y < CANVAS_H; y += gridSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(CANVAS_W, y);
    ctx.stroke();
  }

  // Lane indicators
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = "hsla(180, 100%, 50%, 0.15)";
    ctx.lineWidth = 1;
    ctx.setLineDash([10, 10]);
    ctx.beginPath();
    ctx.moveTo(0, LANES[i]);
    ctx.lineTo(CANVAS_W, LANES[i]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Obstacles
  for (const obs of obstacles) {
    ctx.save();
    if (obs.type === "block") {
      ctx.fillStyle = "hsl(320, 100%, 60%)";
      ctx.shadowColor = "hsl(320, 100%, 60%)";
      ctx.shadowBlur = 15;
      ctx.fillRect(obs.x - obs.width / 2, obs.y - obs.height / 2, obs.width, obs.height);
      // X pattern
      ctx.strokeStyle = "hsl(320, 100%, 80%)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(obs.x - obs.width / 2 + 5, obs.y - obs.height / 2 + 5);
      ctx.lineTo(obs.x + obs.width / 2 - 5, obs.y + obs.height / 2 - 5);
      ctx.moveTo(obs.x + obs.width / 2 - 5, obs.y - obs.height / 2 + 5);
      ctx.lineTo(obs.x - obs.width / 2 + 5, obs.y + obs.height / 2 - 5);
      ctx.stroke();
    } else if (obs.type === "spike") {
      ctx.fillStyle = "hsl(55, 100%, 55%)";
      ctx.shadowColor = "hsl(55, 100%, 55%)";
      ctx.shadowBlur = 15;
      ctx.beginPath();
      ctx.moveTo(obs.x, obs.y - obs.height / 2);
      ctx.lineTo(obs.x + obs.width / 2, obs.y + obs.height / 2);
      ctx.lineTo(obs.x - obs.width / 2, obs.y + obs.height / 2);
      ctx.closePath();
      ctx.fill();
    } else {
      // Fireball
      ctx.fillStyle = "hsl(25, 100%, 55%)";
      ctx.shadowColor = "hsl(25, 100%, 55%)";
      ctx.shadowBlur = 20;
      ctx.beginPath();
      ctx.arc(obs.x, obs.y, obs.width / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "hsl(55, 100%, 70%)";
      ctx.beginPath();
      ctx.arc(obs.x, obs.y, obs.width / 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Player character
  ctx.save();
  const px = player.x;
  const py = player.y;

  // Body glow
  ctx.shadowColor = "hsl(140, 100%, 50%)";
  ctx.shadowBlur = 20;
  ctx.fillStyle = "hsl(140, 100%, 50%)";

  // Body
  ctx.fillRect(px + 10, py - 25, 30, 35);

  // Head
  ctx.beginPath();
  ctx.arc(px + 25, py - 35, 14, 0, Math.PI * 2);
  ctx.fill();

  // Eyes
  ctx.fillStyle = "hsl(230, 25%, 7%)";
  ctx.shadowBlur = 0;
  ctx.fillRect(px + 19, py - 38, 4, 4);
  ctx.fillRect(px + 27, py - 38, 4, 4);

  // Legs
  ctx.fillStyle = "hsl(180, 100%, 50%)";
  ctx.shadowColor = "hsl(180, 100%, 50%)";
  ctx.shadowBlur = 10;
  ctx.fillRect(px + 12, py + 10, 10, 20);
  ctx.fillRect(px + 28, py + 10, 10, 20);

  // Arms / punch
  if (player.isPunching) {
    ctx.fillStyle = "hsl(320, 100%, 60%)";
    ctx.shadowColor = "hsl(320, 100%, 60%)";
    ctx.shadowBlur = 15;
    // Extended arm
    ctx.fillRect(px + 40, py - 20, 60, 10);
    // Fist
    ctx.beginPath();
    ctx.arc(px + 100, py - 15, 8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = "hsl(140, 100%, 50%)";
    ctx.fillRect(px + 5, py - 20, 8, 25);
    ctx.fillRect(px + 37, py - 20, 8, 25);
  }

  ctx.restore();

  // Particles
  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = p.life / p.maxLife;
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (p.life / p.maxLife), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Combo display
  if (state.combo > 1) {
    ctx.save();
    ctx.font = "bold 24px 'Orbitron'";
    ctx.fillStyle = "hsl(55, 100%, 55%)";
    ctx.shadowColor = "hsl(55, 100%, 55%)";
    ctx.shadowBlur = 15;
    ctx.textAlign = "center";
    ctx.fillText(`${state.combo}x COMBO!`, CANVAS_W / 2, 60);
    ctx.restore();
  }

  // Game over overlay
  if (state.gameOver) {
    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.font = "24px 'Press Start 2P'";
    ctx.fillStyle = "hsl(0, 80%, 55%)";
    ctx.shadowColor = "hsl(0, 80%, 55%)";
    ctx.shadowBlur = 20;
    ctx.textAlign = "center";
    ctx.fillText("GAME OVER", CANVAS_W / 2, CANVAS_H / 2 - 20);
    ctx.font = "12px 'Press Start 2P'";
    ctx.fillStyle = "hsl(180, 100%, 50%)";
    ctx.shadowColor = "hsl(180, 100%, 50%)";
    ctx.fillText(`SCORE: ${Math.floor(state.score)}`, CANVAS_W / 2, CANVAS_H / 2 + 25);
    ctx.restore();
  }
}

export { CANVAS_W, CANVAS_H };
