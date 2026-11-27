// Gobble Dash — the scrolling farm world: obstacle + pickup spawns, scenery, leaves.
// The turkey runs in place at a fixed x; the world scrolls left past it.

export const GROUND_Y = 470;
export const ESCAPE_DISTANCE_M = 1500;

// Obstacle kinds. `h` is height above the ground, `w` is width.
// ground obstacles are jumped over; knives fly at neck height (56 px up),
// so a standing or jumping turkey is hit and a sliding turkey ducks under.
export const OBSTACLES = {
  hay: { kind: 'hay', w: 58, h: 44, score: 25 },
  fence: { kind: 'fence', w: 34, h: 62, score: 35 },
  oven: { kind: 'oven', w: 96, h: 104, score: 80 },
  knife: { kind: 'knife', w: 74, h: 16, score: 60 },
};

export const PICKUPS = {
  corn: { kind: 'corn', points: 50 },
  drumstick: { kind: 'drumstick', points: 150 },
  pie: { kind: 'pie', points: 100, heals: true },
};

// Small deterministic RNG so screenshot states can be staged exactly.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class World {
  constructor(seed = 20261127) {
    this.rng = mulberry32(seed);
    this.obstacles = []; // {kind, x, y, w, h, passed, spin}
    this.pickups = []; // {kind, x, y, taken, bob}
    this.leaves = []; // drifting autumn leaves {x, y, size, rot, spin, vy}
    this.clouds = []; // {x, y, s, speed}
    this.fencePosts = []; // x positions of the fence line
    this.trees = []; // {x, kind} distant trees
    this.spawnTimer = 0;
    this.distancePx = 0;
    this.nextFenceX = 0;
    this.nextTreeX = 120;
    for (let i = 0; i < 7; i++) {
      this.clouds.push({ x: this.rng() * 960, y: 30 + this.rng() * 90, s: 0.6 + this.rng() * 0.9, speed: 6 + this.rng() * 10 });
    }
    for (let i = 0; i < 26; i++) {
      this.leaves.push({
        x: this.rng() * 960,
        y: this.rng() * 540,
        size: 4 + this.rng() * 6,
        rot: this.rng() * Math.PI * 2,
        spin: (this.rng() - 0.5) * 3,
        vy: 12 + this.rng() * 22,
      });
    }
  }

  reset(seed = 20261127) {
    this.rng = mulberry32(seed);
    this.obstacles.length = 0;
    this.pickups.length = 0;
    this.spawnTimer = 0.9;
    this.distancePx = 0;
  }

  // Pick the next obstacle. Early on only hay + fences; ovens and knives
  // join in as the run gets longer and the speed rises.
  pickObstacle(distanceM, speed) {
    const r = this.rng();
    const hard = Math.min(1, distanceM / 900);
    if (r < 0.3 - hard * 0.08) return 'hay';
    if (r < 0.55 - hard * 0.05) return 'fence';
    if (r < 0.55 + hard * 0.22) return 'oven';
    return 'knife';
  }

  spawnObstacle(kind, x) {
    const def = OBSTACLES[kind];
    const y = kind === 'knife' ? GROUND_Y - 56 : GROUND_Y - def.h;
    this.obstacles.push({ kind, x, y, w: def.w, h: def.h, passed: false, spin: this.rng() * Math.PI * 2 });
  }

  spawnPickup(kind, x, y) {
    this.pickups.push({ kind, x, y, taken: false, bob: this.rng() * Math.PI * 2 });
  }

  // Lay out a little arc of corn over a ground obstacle so jumping pays off.
  spawnCornArc(cx) {
    for (let i = -1; i <= 1; i++) {
      this.spawnPickup('corn', cx + i * 34, GROUND_Y - 150 + Math.abs(i) * 34);
    }
  }

  update(dt, speed, distanceM, playing) {
    const dx = speed * dt;
    this.distancePx += dx;
    if (!playing) return;

    // Obstacle + pickup spawner: gap shrinks as speed rises.
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      const kind = this.pickObstacle(distanceM, speed);
      const x = 1000 + this.rng() * 120;
      this.spawnObstacle(kind, x);
      if (kind !== 'knife' && this.rng() < 0.55) this.spawnCornArc(x + 10);
      if (kind === 'knife' && this.rng() < 0.4) {
        this.spawnPickup('corn', x + 40, GROUND_Y - 170);
      }
      if (this.rng() < 0.07) this.spawnPickup('drumstick', x + 160, GROUND_Y - 130);
      if (this.rng() < 0.05) this.spawnPickup('pie', x + 220, GROUND_Y - 120);
      const gap = Math.max(300, 640 - speed * 0.55) + this.rng() * 260;
      this.spawnTimer = gap / speed;
    }

    for (const o of this.obstacles) {
      o.x -= dx * (o.kind === 'knife' ? 1.55 : 1);
      if (o.kind === 'knife') o.spin += dt * 9;
    }
    this.obstacles = this.obstacles.filter((o) => o.x + o.w > -40);

    for (const p of this.pickups) {
      p.x -= dx;
      p.bob += dt * 4;
    }
    this.pickups = this.pickups.filter((p) => !p.taken && p.x > -40);

    // Scenery scrolls at different depths for parallax.
    for (const c of this.clouds) {
      c.x -= c.speed * dt;
      if (c.x < -140) { c.x = 980; c.y = 30 + this.rng() * 90; }
    }
    for (const l of this.leaves) {
      l.x -= (dx * 0.35 + 14) * dt;
      l.y += l.vy * dt;
      l.rot += l.spin * dt;
      if (l.y > 545 || l.x < -12) {
        l.x = 960 + this.rng() * 60;
        l.y = -10 - this.rng() * 40;
      }
    }
    this.nextFenceX -= dx;
    while (this.nextFenceX < -90) this.nextFenceX += 90;
    this.nextTreeX -= dx * 0.45;
    while (this.nextTreeX < -160) {
      this.nextTreeX += 300 + this.rng() * 260;
      this.trees.push({ x: 980, kind: this.rng() < 0.5 ? 'oak' : 'pine' });
    }
    this.trees = this.trees.filter((t) => t.x > -160);
    for (const t of this.trees) t.x -= dx * 0.45;
  }
}
