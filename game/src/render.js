// Gobble Dash — all canvas drawing: farm background, turkey, farmer,
// oven, carving knife, pickups, HUD, title and end screens.
// Everything is drawn with canvas paths; no image files, no network.

import { GROUND_Y, ESCAPE_DISTANCE_M } from './world.js';

const TAU = Math.PI * 2;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fill();
}

function circle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

// ---------- background ----------

export function drawBackground(ctx, world, t, width = 960, height = 540) {
  // Autumn sunset sky.
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#ff9d5c');
  sky.addColorStop(0.55, '#ffb37a');
  sky.addColorStop(1, '#ffd9a0');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, GROUND_Y + 2);

  // Low sun.
  const sunGlow = ctx.createRadialGradient(790, 120, 8, 790, 120, 120);
  sunGlow.addColorStop(0, 'rgba(255,236,170,0.95)');
  sunGlow.addColorStop(1, 'rgba(255,236,170,0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(660, 0, 260, 250);
  circle(ctx, 790, 120, 44, '#ffedb0');
  circle(ctx, 790, 120, 36, '#fff3c4');

  // Clouds.
  ctx.fillStyle = 'rgba(255,244,230,0.85)';
  for (const c of world.clouds) {
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, 52 * c.s, 16 * c.s, 0, 0, TAU);
    ctx.ellipse(c.x - 30 * c.s, c.y + 6 * c.s, 30 * c.s, 12 * c.s, 0, 0, TAU);
    ctx.ellipse(c.x + 32 * c.s, c.y + 6 * c.s, 32 * c.s, 13 * c.s, 0, 0, TAU);
    ctx.fill();
  }

  // Distant hills + barn silhouette.
  ctx.fillStyle = '#c97e46';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.quadraticCurveTo(220, 360, 480, GROUND_Y);
  ctx.quadraticCurveTo(700, 400, 960, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a85f33';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.quadraticCurveTo(300, 410, 620, GROUND_Y);
  ctx.quadraticCurveTo(820, 430, 960, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  // Red barn on the horizon.
  ctx.fillStyle = '#8e2f24';
  ctx.fillRect(52, 372, 120, 62);
  ctx.beginPath();
  ctx.moveTo(44, 374);
  ctx.lineTo(112, 332);
  ctx.lineTo(180, 374);
  ctx.closePath();
  ctx.fillStyle = '#6e2118';
  ctx.fill();
  ctx.fillStyle = '#f5e6c8';
  ctx.fillRect(102, 396, 20, 38);
  ctx.strokeStyle = '#f5e6c8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(102, 396); ctx.lineTo(122, 434);
  ctx.moveTo(122, 396); ctx.lineTo(102, 434);
  ctx.stroke();

  // Trees.
  for (const tree of world.trees) {
    drawTree(ctx, tree.x, GROUND_Y, tree.kind);
  }

  // Ground: dirt path with grass edges.
  const dirt = ctx.createLinearGradient(0, GROUND_Y, 0, height);
  dirt.addColorStop(0, '#b07a3e');
  dirt.addColorStop(1, '#7d5226');
  ctx.fillStyle = dirt;
  ctx.fillRect(0, GROUND_Y, width, height - GROUND_Y);
  ctx.fillStyle = '#5e8c3a';
  ctx.fillRect(0, GROUND_Y, width, 10);
  ctx.fillStyle = '#4c7a2e';
  for (let x = 0; x < width; x += 47) {
    const off = (world.distancePx * 1) % 47;
    ctx.beginPath();
    ctx.moveTo(x - off, GROUND_Y + 10);
    ctx.lineTo(x - off + 4, GROUND_Y - 4);
    ctx.lineTo(x - off + 8, GROUND_Y + 10);
    ctx.fill();
  }

  // Fence line scrolling past.
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y - 26);
  ctx.lineTo(width, GROUND_Y - 26);
  ctx.moveTo(0, GROUND_Y - 48);
  ctx.lineTo(width, GROUND_Y - 48);
  ctx.stroke();
  ctx.fillStyle = '#7d4f27';
  for (let x = world.nextFenceX; x < width + 90; x += 90) {
    rr(ctx, x, GROUND_Y - 62, 10, 62, 3);
    ctx.fill();
  }

  // Drifting leaves.
  for (const l of world.leaves) {
    ctx.save();
    ctx.translate(l.x, l.y);
    ctx.rotate(l.rot);
    ctx.fillStyle = ['#d97b2b', '#c94f2e', '#e8a13c'][Math.floor(l.size) % 3];
    ctx.fillRect(-l.size / 2, -l.size / 4, l.size, l.size / 2);
    ctx.restore();
  }
}

function drawTree(ctx, x, groundY, kind) {
  ctx.fillStyle = '#5d3a1e';
  ctx.fillRect(x - 5, groundY - 52, 10, 52);
  if (kind === 'pine') {
    ctx.fillStyle = '#3f6b2f';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(x - 34 + i * 8, groundY - 40 - i * 26);
      ctx.lineTo(x, groundY - 78 - i * 26);
      ctx.lineTo(x + 34 - i * 8, groundY - 40 - i * 26);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    ctx.fillStyle = '#b4631f';
    circle(ctx, x, groundY - 78, 34, '#b4631f');
    circle(ctx, x - 24, groundY - 60, 22, '#c9711f');
    circle(ctx, x + 24, groundY - 60, 22, '#d97b2b');
  }
}

// ---------- the turkey ----------

export function drawTurkey(ctx, tk, t, big = false) {
  const s = big ? 1.7 : 1;
  const x = tk.x;
  const feetY = tk.y;
  const sliding = tk.sliding;
  const air = tk.vy !== 0 || tk.y < GROUND_Y;
  const legSwing = air ? 0.5 : Math.sin(t * 14) * 0.9;
  ctx.save();
  ctx.translate(x, feetY);
  ctx.scale(s, s);

  if (sliding) {
    // Low duck: body squashed forward, head out front.
    ctx.translate(6, -14);
    ctx.rotate(-0.12);
    ellipse(ctx, 0, 0, 34, 16, '#8a5a2b');
    ellipse(ctx, -6, -4, 26, 13, '#a06a35');
    circle(ctx, 34, -12, 11, '#8a5a2b');
    circle(ctx, 41, -16, 4, '#f2a541');
    ctx.fillStyle = '#f2a541';
    ctx.beginPath();
    ctx.moveTo(44, -18); ctx.lineTo(56, -14); ctx.lineTo(44, -10);
    ctx.closePath(); ctx.fill();
    circle(ctx, 36, -16, 2, '#1c1410');
    ctx.strokeStyle = '#5d3a1e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-18, 10); ctx.lineTo(-30, 18);
    ctx.moveTo(8, 12); ctx.lineTo(20, 18);
    ctx.stroke();
  } else {
    // Tail feather fan.
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.translate(-26, -34);
      ctx.rotate(i * 0.42);
      ctx.fillStyle = i % 2 === 0 ? '#7a4a22' : '#935c2c';
      ctx.beginPath();
      ctx.ellipse(0, -22, 9, 24, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#e8b23c';
      ctx.beginPath();
      ctx.ellipse(0, -34, 5, 9, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    // Legs (running).
    ctx.strokeStyle = '#e8912d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-6, -12);
    ctx.lineTo(-6 + Math.sin(legSwing) * 10, 0);
    ctx.moveTo(8, -12);
    ctx.lineTo(8 + Math.sin(legSwing + Math.PI) * 10, 0);
    ctx.stroke();
    // Body.
    ellipse(ctx, 0, -30, 26, 22, '#8a5a2b');
    ellipse(ctx, 4, -26, 18, 15, '#a06a35');
    // Wing.
    ctx.save();
    ctx.translate(2, -30);
    ctx.rotate(air ? -0.5 : Math.sin(t * 14) * 0.15 - 0.1);
    ellipse(ctx, -2, 0, 15, 9, '#6b4423');
    ctx.restore();
    // Head + beak + wattle.
    circle(ctx, 24, -52, 12, '#8a5a2b');
    ctx.fillStyle = '#c94f2e';
    ctx.beginPath();
    ctx.moveTo(24, -62); ctx.lineTo(28, -56); ctx.lineTo(21, -57);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f2a541';
    ctx.beginPath();
    ctx.moveTo(34, -54); ctx.lineTo(46, -50); ctx.lineTo(34, -46);
    ctx.closePath(); ctx.fill();
    ellipse(ctx, 30, -42, 3, 6, '#d9382b');
    circle(ctx, 27, -55, 2.4, '#1c1410');
    circle(ctx, 28, -56, 0.9, '#fff');
  }
  ctx.restore();
}

// ---------- the farmer ----------

export function drawFarmer(ctx, x, feetY, t, grabbing = false) {
  const swing = Math.sin(t * 12);
  ctx.save();
  ctx.translate(x, feetY);
  // Legs.
  ctx.strokeStyle = '#2e4a7a';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-4, -44);
  ctx.lineTo(-4 + swing * 12, 0);
  ctx.moveTo(8, -44);
  ctx.lineTo(8 - swing * 12, 0);
  ctx.stroke();
  // Overalls + plaid shirt.
  ctx.fillStyle = '#b03a2e';
  rr(ctx, -16, -84, 34, 44, 8);
  ctx.fill();
  ctx.strokeStyle = '#7d241c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-16, -70); ctx.lineTo(18, -70);
  ctx.moveTo(-16, -58); ctx.lineTo(18, -58);
  ctx.moveTo(-4, -84); ctx.lineTo(-4, -40);
  ctx.moveTo(6, -84); ctx.lineTo(6, -40);
  ctx.stroke();
  ctx.fillStyle = '#2e4a7a';
  ctx.fillRect(-14, -58, 30, 18);
  // Arms pumping, one hand gripping a pitchfork.
  ctx.strokeStyle = '#e8b88a';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(14, -76);
  ctx.lineTo(26, -62 + swing * 6);
  ctx.moveTo(-14, -76);
  ctx.lineTo(-26, -60 - swing * 6);
  ctx.stroke();
  // Pitchfork.
  ctx.save();
  ctx.translate(30, -58 + swing * 6);
  ctx.rotate(grabbing ? -0.9 : -0.35);
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -64); ctx.stroke();
  ctx.strokeStyle = '#c9c9c9';
  ctx.lineWidth = 3;
  for (const px of [-7, 0, 7]) {
    ctx.beginPath(); ctx.moveTo(px, -64); ctx.lineTo(px, -78); ctx.stroke();
  }
  ctx.restore();
  // Head + straw hat + angry brows.
  circle(ctx, 2, -96, 14, '#e8b88a');
  ctx.fillStyle = '#e8c95a';
  ctx.beginPath();
  ctx.ellipse(2, -106, 24, 7, 0, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(2, -110, 13, 9, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#1c1410';
  ctx.fillRect(-4, -100, 5, 2);
  ctx.fillRect(6, -100, 5, 2);
  ctx.strokeStyle = '#1c1410';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-5, -103); ctx.lineTo(1, -101);
  ctx.moveTo(11, -103); ctx.lineTo(5, -101);
  ctx.stroke();
  // Moustache.
  ctx.fillStyle = '#5d3a1e';
  ctx.beginPath();
  ctx.ellipse(2, -88, 8, 3, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
}

// ---------- obstacles & pickups ----------

export function drawObstacle(ctx, o, t) {
  if (o.kind === 'hay') {
    ctx.fillStyle = '#d9a441';
    rr(ctx, o.x, o.y, o.w, o.h, 12);
    ctx.fill();
    ctx.strokeStyle = '#b57f22';
    ctx.lineWidth = 2;
    for (let i = 1; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(o.x + 6, o.y + i * 11);
      ctx.lineTo(o.x + o.w - 6, o.y + i * 11);
      ctx.stroke();
    }
    ctx.strokeStyle = '#8a5f14';
    ctx.beginPath();
    ctx.moveTo(o.x + 4, o.y + 4);
    ctx.lineTo(o.x + o.w - 4, o.y + o.h - 4);
    ctx.moveTo(o.x + o.w - 4, o.y + 4);
    ctx.lineTo(o.x + 4, o.y + o.h - 4);
    ctx.stroke();
  } else if (o.kind === 'fence') {
    ctx.fillStyle = '#7d4f27';
    ctx.fillRect(o.x, o.y, 6, o.h);
    ctx.fillRect(o.x + o.w - 6, o.y, 6, o.h);
    ctx.fillStyle = '#96622f';
    rr(ctx, o.x - 4, o.y + 6, o.w + 8, 9, 3);
    ctx.fill();
    rr(ctx, o.x - 4, o.y + 30, o.w + 8, 9, 3);
    ctx.fill();
  } else if (o.kind === 'oven') {
    // Brick oven with a roaring open door.
    ctx.fillStyle = '#7a3b26';
    rr(ctx, o.x, o.y, o.w, o.h, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    for (let r = 0; r < 4; r++) {
      ctx.beginPath();
      ctx.moveTo(o.x, o.y + 20 + r * 22);
      ctx.lineTo(o.x + o.w, o.y + 20 + r * 22);
      ctx.stroke();
    }
    for (let c = 1; c < 4; c++) {
      ctx.beginPath();
      ctx.moveTo(o.x + c * 24, o.y);
      ctx.lineTo(o.x + c * 24, o.y + o.h);
      ctx.stroke();
    }
    // Chimney with smoke.
    ctx.fillStyle = '#5d2c1c';
    ctx.fillRect(o.x + o.w - 30, o.y - 26, 18, 28);
    const puff = (t * 30) % 60;
    ctx.fillStyle = 'rgba(200,200,200,0.55)';
    circle(ctx, o.x + o.w - 21, o.y - 30 - puff * 0.5, 5 + puff * 0.12, 'rgba(200,200,200,0.55)');
    circle(ctx, o.x + o.w - 14, o.y - 44 - puff * 0.4, 4 + puff * 0.1, 'rgba(200,200,200,0.4)');
    // Open door: fire inside.
    ctx.fillStyle = '#1c0f08';
    ctx.beginPath();
    ctx.arc(o.x + o.w / 2, o.y + o.h - 8, 26, Math.PI, 0);
    ctx.fill();
    const flick = Math.sin(t * 17) * 3;
    ctx.fillStyle = '#ff7b1c';
    ctx.beginPath();
    ctx.moveTo(o.x + o.w / 2 - 18, o.y + o.h - 8);
    ctx.quadraticCurveTo(o.x + o.w / 2 - 12, o.y + o.h - 34 + flick, o.x + o.w / 2, o.y + o.h - 26);
    ctx.quadraticCurveTo(o.x + o.w / 2 + 12, o.y + o.h - 34 - flick, o.x + o.w / 2 + 18, o.y + o.h - 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd23c';
    ctx.beginPath();
    ctx.moveTo(o.x + o.w / 2 - 10, o.y + o.h - 8);
    ctx.quadraticCurveTo(o.x + o.w / 2 - 5, o.y + o.h - 22 - flick, o.x + o.w / 2, o.y + o.h - 18);
    ctx.quadraticCurveTo(o.x + o.w / 2 + 5, o.y + o.h - 22 + flick, o.x + o.w / 2 + 10, o.y + o.h - 8);
    ctx.closePath();
    ctx.fill();
    // Warning sign.
    ctx.fillStyle = '#f5e6c8';
    rr(ctx, o.x + 6, o.y + 8, 34, 16, 4);
    ctx.fill();
    ctx.fillStyle = '#a32c1a';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HOT!', o.x + 23, o.y + 20);
  } else if (o.kind === 'knife') {
    // Carving knife, spinning as it flies, with motion streaks.
    ctx.save();
    ctx.translate(o.x + o.w / 2, o.y + o.h / 2);
    ctx.rotate(Math.sin(o.spin) * 0.35);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 3;
    for (let i = 1; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(o.w / 2 + i * 16, -4);
      ctx.lineTo(o.w / 2 + i * 16 + 14, -4);
      ctx.stroke();
    }
    // Blade.
    const blade = ctx.createLinearGradient(-o.w / 2, 0, o.w / 2, 0);
    blade.addColorStop(0, '#e8ecf2');
    blade.addColorStop(1, '#9aa4b2');
    ctx.fillStyle = blade;
    ctx.beginPath();
    ctx.moveTo(-o.w / 2 + 22, -7);
    ctx.lineTo(o.w / 2 - 4, -7);
    ctx.lineTo(o.w / 2 + 8, 0);
    ctx.lineTo(o.w / 2 - 4, 7);
    ctx.lineTo(-o.w / 2 + 22, 7);
    ctx.closePath();
    ctx.fill();
    // Handle.
    ctx.fillStyle = '#5d3a1e';
    rr(ctx, -o.w / 2, -6, 24, 12, 5);
    ctx.fill();
    ctx.fillStyle = '#c9a86a';
    circle(ctx, -o.w / 2 + 6, 0, 2, '#c9a86a');
    circle(ctx, -o.w / 2 + 17, 0, 2, '#c9a86a');
    ctx.restore();
  }
}

export function drawPickup(ctx, p, t) {
  const bobY = Math.sin(p.bob) * 4;
  const x = p.x;
  const y = p.y + bobY;
  if (p.kind === 'corn') {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.4);
    ctx.fillStyle = '#3f7a2e';
    ctx.beginPath();
    ctx.ellipse(-8, 10, 5, 12, 0.5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#f2c531';
    rr(ctx, -8, -16, 16, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#d9a41c';
    for (let r = 0; r < 3; r++) {
      ctx.fillRect(-6, -10 + r * 9, 12, 2);
    }
    ctx.restore();
  } else if (p.kind === 'drumstick') {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.5);
    ellipse(ctx, 0, 0, 16, 12, '#b06a2e');
    ellipse(ctx, 4, 2, 10, 8, '#c97e3a');
    ctx.strokeStyle = '#f5e6c8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(-24, -8);
    ctx.moveTo(-14, 0);
    ctx.lineTo(-24, 8);
    ctx.stroke();
    circle(ctx, -25, -9, 3, '#f5e6c8');
    circle(ctx, -25, 9, 3, '#f5e6c8');
    ctx.restore();
  } else if (p.kind === 'pie') {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#e8b23c';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(26, -8);
    ctx.lineTo(26, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#a34d1f';
    ctx.beginPath();
    ctx.moveTo(2, 0);
    ctx.lineTo(24, -6);
    ctx.lineTo(24, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff';
    circle(ctx, 16, -2, 4, '#fff');
    ctx.restore();
  }
}

// ---------- HUD ----------

function drawFeatherIcon(ctx, x, y, scale, lost) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(-0.6);
  ctx.fillStyle = lost ? 'rgba(120,90,60,0.35)' : '#e8b23c';
  ctx.beginPath();
  ctx.ellipse(0, 0, 5, 11, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = lost ? 'rgba(120,90,60,0.4)' : '#8a5a2b';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(0, 12);
  ctx.stroke();
  ctx.restore();
}

export function drawHUD(ctx, g) {
  const W = 960;
  ctx.fillStyle = 'rgba(28,16,8,0.72)';
  rr(ctx, 12, 10, W - 24, 54, 12);
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // Score.
  ctx.fillStyle = '#ffd23c';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('SCORE ' + g.score, 28, 34);
  ctx.fillStyle = '#fff';
  ctx.font = '13px sans-serif';
  ctx.fillText('CORN ' + g.corn, 28, 54);

  // Distance progress to freedom.
  const barX = 250;
  const barW = 300;
  const prog = Math.min(1, g.distanceM / ESCAPE_DISTANCE_M);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('DISTANCE  ' + Math.floor(g.distanceM) + ' m / ' + ESCAPE_DISTANCE_M + ' m', barX, 28);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, barX, 36, barW, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#7bc043';
  rr(ctx, barX, 36, Math.max(10, barW * prog), 10, 5);
  ctx.fill();
  // Little turkey marker on the bar.
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(barX + barW * prog, 41, 6, 0, TAU);
  ctx.fill();

  // Feathers (lives).
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('FEATHERS', 590, 28);
  for (let i = 0; i < 3; i++) {
    drawFeatherIcon(ctx, 610 + i * 26, 46, 1, i >= g.feathers);
  }

  // Speed + farmer warning.
  ctx.fillStyle = '#ffd9a0';
  ctx.font = '13px sans-serif';
  ctx.fillText('SPEED ' + Math.round(g.speed * 0.12) + ' km/h', 700, 54);
  if (g.farmerGap < 70 && g.state === 'playing') {
    const pulse = 0.6 + Math.sin(g.time * 10) * 0.4;
    ctx.fillStyle = 'rgba(255,60,40,' + pulse.toFixed(2) + ')';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('! THE FARMER IS RIGHT BEHIND YOU !', W / 2, 88);
    ctx.textAlign = 'left';
  }

  // Mute + pause hints.
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText((g.muted ? 'MUTED (M)' : 'M (mute)') + '   ·   P (pause)', W - 24, 54);
  ctx.textAlign = 'left';
}

// ---------- screens ----------

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(28,16,8,0.82)';
  rr(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = '#e8b23c';
  ctx.lineWidth = 3;
  rr(ctx, x, y, w, h, 18);
  ctx.stroke();
}

export function drawTitle(ctx, g) {
  ctx.fillStyle = 'rgba(20,10,4,0.45)';
  ctx.fillRect(0, 0, 960, 540);
  drawTurkey(ctx, { x: 480, y: 330, vy: 0, sliding: false }, g.time, true);
  panel(ctx, 180, 40, 600, 96);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23c';
  ctx.font = 'bold 56px sans-serif';
  ctx.fillText('GOBBLE DASH', 480, 96);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('A THANKSGIVING ESCAPE', 480, 126);

  panel(ctx, 230, 360, 500, 118);
  ctx.fillStyle = '#fff';
  ctx.font = '16px sans-serif';
  ctx.fillText('The farmer wants you for dinner. Run 1500 m to the woods!', 480, 388);
  ctx.fillText('SPACE / CLICK — jump      ↓ / S — slide under the knife', 480, 414);
  ctx.fillText('Dodge the oven, grab corn, keep your feathers.', 480, 440);
  const blink = Math.sin(g.time * 4) > -0.2;
  if (blink) {
    ctx.fillStyle = '#ffd23c';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('CLICK OR PRESS ENTER TO RUN', 480, 512);
  }
  if (g.best > 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.font = '14px sans-serif';
    ctx.fillText('BEST SCORE: ' + g.best, 480, 160);
  }
  ctx.textAlign = 'left';
}

export function drawEnd(ctx, g) {
  const escaped = g.state === 'escaped';
  ctx.fillStyle = escaped ? 'rgba(20,60,20,0.5)' : 'rgba(40,8,4,0.55)';
  ctx.fillRect(0, 0, 960, 540);
  // Characters stand to the right of the panel, never behind it.
  if (!escaped) {
    drawFarmer(ctx, 830, GROUND_Y, g.time, true);
    drawTurkey(ctx, { x: 730, y: GROUND_Y, vy: 0, sliding: false }, g.time);
  } else {
    drawTurkey(ctx, { x: 780, y: 330, vy: 0, sliding: false }, g.time, true);
  }
  panel(ctx, 60, 60, 540, 290);
  ctx.textAlign = 'center';
  ctx.fillStyle = escaped ? '#7bc043' : '#ff6b4a';
  ctx.font = 'bold 54px sans-serif';
  ctx.fillText(escaped ? 'ESCAPED!' : 'CAUGHT!', 330, 128);
  ctx.fillStyle = '#fff';
  ctx.font = '19px sans-serif';
  ctx.fillText(
    escaped
      ? 'You made it to the woods. No Thanksgiving dinner today!'
      : 'Thanksgiving dinner it is... the farmer got you.',
    330, 164,
  );
  ctx.font = 'bold 24px sans-serif';
  ctx.fillStyle = '#ffd23c';
  ctx.fillText('SCORE  ' + g.score, 330, 212);
  ctx.fillStyle = '#fff';
  ctx.font = '17px sans-serif';
  ctx.fillText(
    'Distance ' + Math.floor(g.distanceM) + ' m   ·   Corn ' + g.corn +
    '   ·   Best ' + Math.max(g.best, g.score),
    330, 244,
  );
  ctx.fillStyle = '#ffd23c';
  ctx.font = 'bold 18px sans-serif';
  const blink = Math.sin(g.time * 4) > -0.2;
  if (blink) ctx.fillText('PRESS R OR CLICK TO RUN AGAIN', 330, 300);
  if (!escaped && g.distanceM >= ESCAPE_DISTANCE_M - 120) {
    ctx.fillStyle = '#ffb37a';
    ctx.font = '15px sans-serif';
    ctx.fillText('So close — the woods were just ahead!', 330, 322);
  }
  ctx.textAlign = 'left';
  // Restart button hit-box (also used by mouse input).
  g.restartButton = { x: 230, y: 370, w: 200, h: 48 };
  ctx.fillStyle = '#ffd23c';
  rr(ctx, 230, 370, 200, 48, 12);
  ctx.fill();
  ctx.fillStyle = '#2b1608';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('RUN AGAIN', 330, 401);
  ctx.textAlign = 'left';
}

export function drawPaused(ctx, g) {
  ctx.fillStyle = 'rgba(20,10,4,0.55)';
  ctx.fillRect(0, 0, 960, 540);
  panel(ctx, 330, 200, 300, 110);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('PAUSED', 480, 252);
  ctx.font = '16px sans-serif';
  ctx.fillText('Press P or click to keep running', 480, 282);
  ctx.textAlign = 'left';
}
