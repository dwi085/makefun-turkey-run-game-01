// Gobble Dash — game loop, input, physics, collisions and scoring.
// The player is a turkey running from the farmer across a farm at sunset.
// Jump the hay, fences and the oven; slide under the flying carving knife;
// grab corn, reach the woods 1500 m away and you escape.

import { World, GROUND_Y, ESCAPE_DISTANCE_M, OBSTACLES, PICKUPS } from './world.js';
import {
  drawBackground, drawTurkey, drawFarmer, drawObstacle, drawPickup,
  drawHUD, drawTitle, drawEnd, drawPaused,
} from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const GRAVITY = 2400;
const JUMP_VELOCITY = -880;
const TURKEY_X = 180;
const BASE_SPEED = 270;
const MAX_SPEED = 560;

const game = {
  state: 'title', // title | playing | paused | caught | escaped
  time: 0,
  score: 0,
  bonusScore: 0,
  distanceM: 0,
  corn: 0,
  feathers: 3,
  speed: BASE_SPEED,
  farmerGap: 150,
  cleanTime: 0,
  best: 0,
  muted: false,
  restartButton: null,
  turkey: { x: TURKEY_X, y: GROUND_Y, vy: 0, sliding: false, slideT: 0, invulnT: 0 },
  world: new World(20261127),
};

try {
  game.best = Number(localStorage.getItem('gobble-dash-best') || 0) || 0;
} catch {
  game.best = 0;
}

function saveBest() {
  if (game.score > game.best) {
    game.best = game.score;
    try {
      localStorage.setItem('gobble-dash-best', String(game.best));
    } catch {
      // storage unavailable (file://, private mode) — best score just stays in memory
    }
  }
}

function resetRun() {
  game.state = 'playing';
  game.score = 0;
  game.bonusScore = 0;
  game.distanceM = 0;
  game.corn = 0;
  game.feathers = 3;
  game.speed = BASE_SPEED;
  game.farmerGap = 150;
  game.cleanTime = 0;
  game.turkey = { x: TURKEY_X, y: GROUND_Y, vy: 0, sliding: false, slideT: 0, invulnT: 0 };
  game.world.reset(20261127);
  announce('Running! Jump the obstacles, slide under the knives, reach the woods.');
}

function announce(text) {
  statusEl.textContent = text;
}

function doJump() {
  const tk = game.turkey;
  if (game.state !== 'playing') return;
  if (tk.y >= GROUND_Y) {
    tk.vy = JUMP_VELOCITY;
    tk.sliding = false;
    tk.slideT = 0;
    sfx.jump();
  }
}

function doSlide() {
  const tk = game.turkey;
  if (game.state !== 'playing') return;
  if (tk.y >= GROUND_Y && !tk.sliding) {
    tk.sliding = true;
    tk.slideT = 0.45;
  }
}

function endRun(escaped) {
  game.state = escaped ? 'escaped' : 'caught';
  saveBest();
  if (escaped) {
    sfx.gobble();
    announce('Escaped! You reached the woods with a score of ' + game.score + '.');
  } else {
    sfx.caught();
    announce('Caught! The farmer got you after ' + Math.floor(game.distanceM) + ' metres.');
  }
}

function hitObstacle(obstacle) {
  const tk = game.turkey;
  if (tk.invulnT > 0) return;
  game.feathers -= 1;
  game.farmerGap = Math.max(12, game.farmerGap - 55);
  game.cleanTime = 0;
  game.speed = Math.max(BASE_SPEED, game.speed - 70);
  tk.invulnT = 1.4;
  tk.vy = Math.min(tk.vy, -260); // stumble-hop
  sfx.hit();
  if (Math.random() < 0.5) sfx.shout();
  if (game.feathers <= 0 || game.farmerGap <= 12) {
    endRun(false);
  } else {
    announce('Ouch! ' + game.feathers + (game.feathers === 1 ? ' feather' : ' feathers') + ' left — the farmer is closer!');
  }
}

function turkeyBox() {
  const tk = game.turkey;
  if (tk.sliding) return { x: tk.x - 26, y: tk.y - 30, w: 56, h: 30 };
  return { x: tk.x - 20, y: tk.y - 62, w: 44, h: 62 };
}

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function update(dt) {
  const tk = game.turkey;
  const w = game.world;

  // Speed ramps up with distance; the farmer keeps pace.
  game.speed = Math.min(MAX_SPEED, BASE_SPEED + game.distanceM * 0.19);
  w.update(dt, game.speed, game.distanceM, true);
  game.distanceM = w.distancePx / 50;

  // Turkey physics.
  if (tk.y < GROUND_Y || tk.vy !== 0) {
    tk.vy += GRAVITY * dt;
    tk.y += tk.vy * dt;
    if (tk.y >= GROUND_Y) {
      tk.y = GROUND_Y;
      tk.vy = 0;
    }
  }
  if (tk.sliding) {
    tk.slideT -= dt;
    if (tk.slideT <= 0) tk.sliding = false;
  }
  if (tk.invulnT > 0) tk.invulnT -= dt;

  // The farmer closes in after a stumble, then slowly falls back while you run clean.
  game.cleanTime += dt;
  if (game.cleanTime > 3 && game.farmerGap < 150) {
    game.farmerGap = Math.min(150, game.farmerGap + 6 * dt);
  }

  // Obstacles: pass bonus + collision.
  const box = turkeyBox();
  for (const o of w.obstacles) {
    if (!o.passed && o.x + o.w < tk.x - 20) {
      o.passed = true;
      game.bonusScore += OBSTACLES[o.kind].score;
    }
    const hitBox = { x: o.x + 6, y: o.y + 2, w: o.w - 12, h: o.h - 4 };
    if (overlaps(box, hitBox)) hitObstacle(o);
    if (game.state !== 'playing') return;
  }

  // Pickups.
  for (const p of w.pickups) {
    if (p.taken) continue;
    const pb = { x: p.x - 18, y: p.y - 18, w: 36, h: 36 };
    if (overlaps(box, pb)) {
      p.taken = true;
      const def = PICKUPS[p.kind];
      game.bonusScore += def.points;
      if (p.kind === 'corn') {
        game.corn += 1;
        sfx.corn();
      } else if (p.kind === 'drumstick') {
        sfx.drumstick();
      } else if (p.kind === 'pie') {
        if (game.feathers < 3) game.feathers += 1;
        sfx.drumstick();
      }
    }
  }

  game.score = Math.floor(game.distanceM * 2) + game.bonusScore;

  if (game.distanceM >= ESCAPE_DISTANCE_M) {
    endRun(true);
  }
}

function render() {
  const t = game.time;
  drawBackground(ctx, game.world, t);
  const w = game.world;

  for (const p of w.pickups) drawPickup(ctx, p, t);
  for (const o of w.obstacles) drawObstacle(ctx, o, t);

  // The farmer runs behind the turkey; closer after every stumble.
  // Title and end screens draw their own characters, so the in-game
  // turkey and farmer only appear while a run is in progress.
  if (game.state === 'playing' || game.state === 'paused') {
    const farmerX = game.turkey.x - game.farmerGap - 46;
    drawFarmer(ctx, farmerX, GROUND_Y, t);
  }

  // Blink while invulnerable after a hit.
  const tk = game.turkey;
  if (game.state === 'playing' || game.state === 'paused') {
    if (!(tk.invulnT > 0 && Math.floor(t * 12) % 2 === 0)) {
      drawTurkey(ctx, tk, t);
    }
  }

  if (game.state === 'playing' || game.state === 'paused') drawHUD(ctx, game);
  if (game.state === 'title') drawTitle(ctx, game);
  if (game.state === 'caught' || game.state === 'escaped') drawEnd(ctx, game);
  if (game.state === 'paused') drawPaused(ctx, game);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (game.state === 'playing') {
    game.time += dt;
    update(dt);
  } else if (game.state === 'title' || game.state === 'caught' || game.state === 'escaped') {
    game.time += dt;
  }
  render();
  requestAnimationFrame(frame);
}

// ---------- input: keyboard + mouse ----------

function inButton(x, y, b) {
  return b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
}

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (canvas.width / rect.width),
    y: (event.clientY - rect.top) * (canvas.height / rect.height),
  };
}

function onPress() {
  if (game.state === 'title') {
    sfx.click();
    resetRun();
  } else if (game.state === 'playing') {
    doJump();
  } else if (game.state === 'paused') {
    game.state = 'playing';
    announce('Running again.');
  }
}

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const k = event.key;
  if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W') {
    event.preventDefault();
    onPress();
  } else if (k === 'ArrowDown' || k === 's' || k === 'S') {
    event.preventDefault();
    doSlide();
  } else if (k === 'Enter') {
    if (game.state === 'title' || game.state === 'caught' || game.state === 'escaped') {
      sfx.click();
      resetRun();
    }
  } else if (k === 'r' || k === 'R') {
    if (game.state === 'caught' || game.state === 'escaped') {
      sfx.click();
      resetRun();
    }
  } else if (k === 'p' || k === 'P') {
    if (game.state === 'playing') {
      game.state = 'paused';
      announce('Paused.');
    } else if (game.state === 'paused') {
      game.state = 'playing';
    }
  } else if (k === 'm' || k === 'M') {
    game.muted = !game.muted;
    setMuted(game.muted);
  }
});

canvas.addEventListener('pointerdown', (event) => {
  event.preventDefault();
  const pt = canvasPoint(event);
  if (game.state === 'caught' || game.state === 'escaped') {
    if (inButton(pt.x, pt.y, game.restartButton)) {
      sfx.click();
      resetRun();
    }
    return;
  }
  if (game.state === 'playing' && pt.y > 480) {
    doSlide(); // low click = slide, anywhere else = jump
    return;
  }
  onPress();
});

// ---------- deterministic screenshot states ----------

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const shotApplied = shot ? applyShot(game, shot) : false;

// Test hook: play-tests read live state through this (never rendered).
window.__gobble = {
  get state() { return game.state; },
  get score() { return game.score; },
  get distanceM() { return Math.floor(game.distanceM); },
  get corn() { return game.corn; },
  get feathers() { return game.feathers; },
  get speed() { return Math.round(game.speed); },
  get farmerGap() { return Math.round(game.farmerGap); },
  get turkeyY() { return Math.round(game.turkey.y); },
  get obstacleCount() { return game.world.obstacles.length; },
  get muted() { return game.muted; },
  start() { if (game.state === 'title') resetRun(); },
  jump() { doJump(); },
  slide() { doSlide(); },
};

if (shotApplied) {
  // Frozen frame: render once with fixed time so the screenshot is deterministic.
  render();
} else {
  requestAnimationFrame(frame);
}
