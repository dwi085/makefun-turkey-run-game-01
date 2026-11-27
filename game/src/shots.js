// Gobble Dash — deterministic screenshot states (?shot=start|play|action|end).
// These stage a real, playable game state and render it with the game's own
// draw code, so a screenshot is a true render of this game, not a mock-up.

import { GROUND_Y } from './world.js';

function stageRun(g, opts) {
  g.state = 'playing';
  g.score = opts.score;
  g.distanceM = opts.distanceM;
  g.corn = opts.corn;
  g.feathers = opts.feathers;
  g.speed = opts.speed;
  g.farmerGap = opts.farmerGap;
  g.time = opts.time;
  g.turkey.y = opts.turkeyY;
  g.turkey.vy = opts.turkeyVy;
  g.turkey.sliding = !!opts.sliding;
  g.world.reset(7);
  g.world.distancePx = opts.distanceM * 50;
  g.world.spawnTimer = 99; // no surprise spawns while staging
  for (const o of opts.obstacles) g.world.spawnObstacle(o.kind, o.x);
  for (const p of opts.pickups) g.world.spawnPickup(p.kind, p.x, p.y);
}

// Stage one of the four screenshot states. Returns true when a shot was applied.
export function applyShot(g, shot) {
  if (shot === 'start') {
    g.state = 'title';
    g.time = 1.2;
    g.score = 0;
    g.distanceM = 0;
    g.corn = 0;
    g.feathers = 3;
    g.best = 4860;
    g.world.reset(7);
    return true;
  }
  if (shot === 'play') {
    stageRun(g, {
      score: 1240,
      distanceM: 640,
      corn: 9,
      feathers: 3,
      speed: 380,
      farmerGap: 95,
      time: 2.4,
      turkeyY: GROUND_Y,
      turkeyVy: 0,
      obstacles: [
        { kind: 'hay', x: 560 },
        { kind: 'oven', x: 800 },
        { kind: 'fence', x: 920 },
      ],
      pickups: [
        { kind: 'corn', x: 560, y: GROUND_Y - 150 },
        { kind: 'corn', x: 594, y: GROUND_Y - 116 },
        { kind: 'corn', x: 628, y: GROUND_Y - 150 },
        { kind: 'corn', x: 420, y: GROUND_Y - 90 },
        { kind: 'drumstick', x: 700, y: GROUND_Y - 130 },
      ],
    });
    return true;
  }
  if (shot === 'action') {
    stageRun(g, {
      score: 2310,
      distanceM: 1180,
      corn: 14,
      feathers: 2,
      speed: 470,
      farmerGap: 52,
      time: 3.1,
      turkeyY: GROUND_Y - 96,
      turkeyVy: -260,
      obstacles: [
        { kind: 'knife', x: 330 },
        { kind: 'oven', x: 560 },
        { kind: 'hay', x: 860 },
      ],
      pickups: [
        { kind: 'corn', x: 560, y: GROUND_Y - 150 },
        { kind: 'corn', x: 594, y: GROUND_Y - 116 },
      ],
    });
    return true;
  }
  if (shot === 'end') {
    g.state = 'escaped';
    g.time = 1.6;
    g.score = 4860;
    g.distanceM = 1500;
    g.corn = 23;
    g.feathers = 2;
    g.speed = 0;
    g.farmerGap = 220;
    g.best = 4860;
    g.world.reset(7);
    return true;
  }
  if (shot === 'caught') {
    g.state = 'caught';
    g.time = 1.6;
    g.score = 2140;
    g.distanceM = 1070;
    g.corn = 12;
    g.feathers = 0;
    g.speed = 0;
    g.farmerGap = 12;
    g.best = 4860;
    g.world.reset(7);
    return true;
  }
  return false;
}
