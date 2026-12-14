// Scene painting: sky that runs dawn -> noon -> dusk -> night with the day
// clock, a cutaway cove (pier and angler above, fish below), the line and
// bobber, and a HUD that stays out of the water.
import { PIER, STAGE, WATER_Y } from './config.js';
import { drawFish } from './draw-fish.js';
import { PHASE, depthToY, seabedY } from './world.js';

// Sky keyframes by hour: [top, horizon, waterTop, waterDeep, sunGlow]
const SKY = [
  [6, '#7fa8c9', '#f6c98b', '#4d84a6', '#173d57'],
  [9, '#6db3e8', '#cfe9f7', '#3f8fb8', '#14506e'],
  [13, '#5aa7e6', '#d8f0fa', '#3593c2', '#0f5578'],
  [17, '#7d8fc4', '#f4b183', '#3d7196', '#173d57'],
  [18.6, '#4a4a86', '#f08a5d', '#2e5a80', '#102c44'],
  [20, '#1c2340', '#5a4a72', '#1d3d5c', '#0a1e30'],
];

function lerpColor(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',')})`;
}

export function skyAt(hour) {
  for (let i = 0; i < SKY.length - 1; i += 1) {
    const [h0, ...c0] = SKY[i];
    const [h1, ...c1] = SKY[i + 1];
    if (hour >= h0 && hour <= h1) {
      const t = (hour - h0) / (h1 - h0);
      return c0.map((c, j) => lerpColor(c, c1[j], t));
    }
  }
  return SKY[SKY.length - 1].slice(1);
}

export function drawScene(ctx, world, time) {
  const [skyTop, skyHorizon, waterTop, waterDeep] = skyAt(world.hour);
  drawSky(ctx, world, time, skyTop, skyHorizon);
  drawWater(ctx, world, time, waterTop, waterDeep);
  drawPierAndAngler(ctx, world, time);
  drawLineAndBobber(ctx, world, time);
  drawHud(ctx, world);
}

function drawSky(ctx, world, time, top, horizon) {
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, top);
  grad.addColorStop(1, horizon);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, STAGE.width, WATER_Y);

  // Sun arcs across the day; the moon takes over after 18:30.
  const dayT = (world.hour - 6) / 14;
  if (world.hour < 18.8) {
    const sx = 180 + dayT * 920;
    const sy = 250 - Math.sin(Math.min(1, dayT * 1.15) * Math.PI) * 190;
    const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, 120);
    glow.addColorStop(0, 'rgba(255,236,180,0.95)');
    glow.addColorStop(0.25, 'rgba(255,214,140,0.55)');
    glow.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sx - 130, sy - 130, 260, 260);
    ctx.fillStyle = '#fff3cf';
    ctx.beginPath();
    ctx.arc(sx, sy, 26, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 70; i += 1) {
      const x = (i * 173) % STAGE.width;
      const y = (i * 97) % 210;
      ctx.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(time * 0.8 + i));
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#f4ecd8';
    ctx.beginPath();
    ctx.arc(1080, 82, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = top;
    ctx.beginPath();
    ctx.arc(1096, 72, 26, 0, Math.PI * 2);
    ctx.fill();
  }

  // Far headland and lighthouse on the right.
  ctx.fillStyle = 'rgba(46,64,92,0.55)';
  ctx.beginPath();
  ctx.moveTo(760, WATER_Y);
  ctx.quadraticCurveTo(960, 196, 1120, 238);
  ctx.quadraticCurveTo(1210, 262, STAGE.width, 252);
  ctx.lineTo(STAGE.width, WATER_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8e2d4';
  ctx.fillRect(1152, 168, 22, 76);
  ctx.fillStyle = '#c4553b';
  ctx.fillRect(1152, 186, 22, 13);
  ctx.fillRect(1152, 214, 22, 13);
  ctx.fillStyle = '#33404f';
  ctx.fillRect(1148, 156, 30, 12);
  if (world.hour > 17.4) {
    const beam = ctx.createLinearGradient(1163, 162, 760, 250);
    beam.addColorStop(0, 'rgba(255,240,190,0.5)');
    beam.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(1163, 158);
    ctx.lineTo(740, 226 + Math.sin(time * 0.5) * 16);
    ctx.lineTo(740, 282 + Math.sin(time * 0.5) * 16);
    ctx.lineTo(1163, 168);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(1163, 162, 5, 0, Math.PI * 2);
  ctx.fill();

  // Gulls.
  ctx.strokeStyle = 'rgba(40,55,75,0.7)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    const gx = 420 + i * 190 + Math.sin(time * 0.3 + i * 2) * 26;
    const gy = 84 + i * 26 + Math.cos(time * 0.7 + i) * 6;
    const flap = Math.sin(time * 6 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(gx - 13, gy + flap);
    ctx.quadraticCurveTo(gx, gy - 6, gx, gy);
    ctx.quadraticCurveTo(gx, gy - 6, gx + 13, gy + flap);
    ctx.stroke();
  }
}

function drawWater(ctx, world, time, top, deep) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, STAGE.height);
  grad.addColorStop(0, top);
  grad.addColorStop(1, deep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, STAGE.width, STAGE.height - WATER_Y);

  // Light shafts slanting into the cove.
  ctx.fillStyle = 'rgba(255,244,200,0.07)';
  for (let i = 0; i < 5; i += 1) {
    const x = 430 + i * 180 + Math.sin(time * 0.4 + i) * 12;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y);
    ctx.lineTo(x + 56, WATER_Y);
    ctx.lineTo(x + 150, STAGE.height);
    ctx.lineTo(x + 40, STAGE.height);
    ctx.closePath();
    ctx.fill();
  }

  // Seabed, reef rocks and kelp.
  ctx.fillStyle = '#8a7a56';
  ctx.beginPath();
  ctx.moveTo(0, STAGE.height);
  for (let x = 0; x <= STAGE.width; x += 40) ctx.lineTo(x, seabedY(x) + Math.sin(x * 0.05) * 3);
  ctx.lineTo(STAGE.width, STAGE.height);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(60,70,80,0.85)';
  for (const rx of [520, 700, 905, 1110]) {
    const ry = seabedY(rx);
    ctx.beginPath();
    ctx.ellipse(rx, ry - 8, 46, 24, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(rx + 34, ry - 4, 28, 15, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(46,120,84,0.8)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 14; i += 1) {
    const kx = 400 + i * 64 + (i % 3) * 17;
    const ky = seabedY(kx);
    const sway = Math.sin(time * 1.3 + i * 1.4) * 9;
    ctx.beginPath();
    ctx.moveTo(kx, ky);
    ctx.quadraticCurveTo(kx + sway, ky - 34, kx + sway * 1.6, ky - 62 - (i % 4) * 9);
    ctx.stroke();
  }

  // The school, dimmer with depth.
  for (const fish of world.school) {
    const depthT = Math.min(1, (fish.y - WATER_Y) / 380);
    ctx.globalAlpha = 1 - depthT * 0.35;
    drawFish(ctx, fish, fish.x, fish.y, fish === world.hooked ? 1.3 : 0.9);
  }
  ctx.globalAlpha = 1;

  // Surface sparkle and the bobber's ripple.
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i += 1) {
    const x = (i * 131 + Math.sin(time * 1.6 + i * 2.3) * 14 + STAGE.width) % STAGE.width;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y + 3 + (i % 3) * 5);
    ctx.lineTo(x + 22 + (i % 4) * 7, WATER_Y + 3 + (i % 3) * 5);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(0, WATER_Y - 2, STAGE.width, 3);
}

function drawPierAndAngler(ctx, world, time) {
  // Pier deck and posts.
  ctx.fillStyle = '#7a5a3c';
  ctx.fillRect(PIER.x0, PIER.deckY, PIER.x1 - PIER.x0, 14);
  ctx.fillStyle = '#66492e';
  for (let x = 8; x < PIER.x1; x += 34) ctx.fillRect(x, PIER.deckY, 3, 14);
  ctx.fillStyle = '#5b4128';
  for (const px of [40, 150, 300]) ctx.fillRect(px, PIER.deckY + 12, 13, 130);
  // Tackle box, bucket and lantern on the deck.
  ctx.fillStyle = '#b84a3a';
  ctx.fillRect(96, PIER.deckY - 22, 44, 22);
  ctx.fillStyle = '#8f372b';
  ctx.fillRect(96, PIER.deckY - 22, 44, 6);
  ctx.fillStyle = '#9db4bd';
  ctx.beginPath();
  ctx.moveTo(150, PIER.deckY - 26);
  ctx.lineTo(178, PIER.deckY - 26);
  ctx.lineTo(174, PIER.deckY);
  ctx.lineTo(154, PIER.deckY);
  ctx.closePath();
  ctx.fill();
  const lanternGlow = world.hour > 17 ? 0.85 : 0.25;
  const lg = ctx.createRadialGradient(66, PIER.deckY - 34, 4, 66, PIER.deckY - 34, 74);
  lg.addColorStop(0, `rgba(255,205,120,${lanternGlow})`);
  lg.addColorStop(1, 'rgba(255,205,120,0)');
  ctx.fillStyle = lg;
  ctx.fillRect(0, PIER.deckY - 110, 150, 130);
  ctx.fillStyle = '#33404f';
  ctx.fillRect(58, PIER.deckY - 48, 16, 26);
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(62, PIER.deckY - 43, 8, 15);

  // The angler: hat, coat, boots; arms follow the rod.
  const x = world.anglerX;
  const deckY = PIER.deckY;
  const bob = Math.sin(time * 1.8) * 1.2;
  ctx.fillStyle = '#2e3d4d'; // legs
  ctx.fillRect(x - 11, deckY - 44, 9, 44);
  ctx.fillRect(x + 3, deckY - 44, 9, 44);
  ctx.fillStyle = '#1d2833'; // boots
  ctx.fillRect(x - 13, deckY - 7, 14, 7);
  ctx.fillRect(x + 2, deckY - 7, 14, 7);
  ctx.fillStyle = '#c46a3a'; // coat
  ctx.beginPath();
  ctx.moveTo(x - 15, deckY - 42);
  ctx.quadraticCurveTo(x - 17, deckY - 92 + bob, x, deckY - 96 + bob);
  ctx.quadraticCurveTo(x + 17, deckY - 92 + bob, x + 15, deckY - 42);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8b48c'; // head
  ctx.beginPath();
  ctx.arc(x + 2, deckY - 108 + bob, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e0c25a'; // sou'wester hat
  ctx.beginPath();
  ctx.ellipse(x + 2, deckY - 116 + bob, 21, 6, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 2, deckY - 117 + bob, 12, Math.PI, Math.PI * 2);
  ctx.fill();

  // Rod, bent by charge or tension.
  const tip = world.rodTip();
  const grip = { x: x + 16, y: deckY - 78 + bob };
  ctx.strokeStyle = '#e8b48c';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 8, deckY - 84 + bob);
  ctx.lineTo(grip.x, grip.y);
  ctx.stroke();
  ctx.strokeStyle = '#4a3520';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(grip.x - 14, grip.y + 9);
  ctx.quadraticCurveTo((grip.x + tip.x) / 2, Math.min(grip.y, tip.y) - 26, tip.x, tip.y);
  ctx.stroke();
  ctx.fillStyle = '#c9d4da'; // reel
  ctx.beginPath();
  ctx.arc(grip.x + 2, grip.y + 7, 6, 0, Math.PI * 2);
  ctx.fill();
}

function drawLineAndBobber(ctx, world, time) {
  const tip = world.rodTip();
  ctx.lineWidth = 1.6;
  if (world.phase === PHASE.FLYING && world.fly) {
    const { t, fromX, fromY, toX } = world.fly;
    const bx = fromX + (toX - fromX) * t;
    const by = fromY + (WATER_Y - fromY) * t - Math.sin(t * Math.PI) * 130;
    ctx.strokeStyle = 'rgba(240,246,250,0.85)';
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + bx) / 2, Math.min(tip.y, by) - 30, bx, by);
    ctx.stroke();
    drawBobber(ctx, bx, by, 0);
    return;
  }
  if (!world.bobber && world.phase !== PHASE.REELING) return;

  if (world.phase === PHASE.REELING && world.hooked) {
    const fish = world.hooked;
    const taut = Math.min(1, world.tension / world.line.tensionMax);
    ctx.strokeStyle = taut > 0.75 ? '#ff9a7a' : 'rgba(240,246,250,0.9)';
    ctx.lineWidth = 1.4 + taut * 1.4;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    const sag = (1 - taut) * 46;
    ctx.quadraticCurveTo((tip.x + fish.x) / 2, (tip.y + fish.y) / 2 + sag, fish.x - fish.dir * 20, fish.y);
    ctx.stroke();
    if (fish.y < WATER_Y + 60) drawSplash(ctx, fish.x, WATER_Y, time, fish.surging ? 1.6 : 0.8);
    return;
  }

  const bobber = world.bobber;
  const dip = world.phase === PHASE.BITE ? 13 : world.phase === PHASE.NIBBLE ? 5 + Math.sin(time * 14) * 3 : Math.sin(time * 2.2) * 2;
  const by = WATER_Y + dip;
  ctx.strokeStyle = 'rgba(240,246,250,0.85)';
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + bobber.x) / 2, Math.min(tip.y, by) + 26, bobber.x, by - 8);
  ctx.stroke();
  // Leader down to the bait at the trimmed depth.
  const baitY = depthToY(bobber.depth);
  ctx.strokeStyle = 'rgba(240,246,250,0.55)';
  ctx.beginPath();
  ctx.moveTo(bobber.x, by);
  ctx.lineTo(bobber.x, baitY);
  ctx.stroke();
  ctx.fillStyle = '#e8dcc0'; // bait
  ctx.beginPath();
  ctx.ellipse(bobber.x, baitY + 4, 4, 7, 0.5, 0, Math.PI * 2);
  ctx.fill();
  drawBobber(ctx, bobber.x, by, dip);
  drawRipple(ctx, bobber.x, time, world.phase === PHASE.BITE ? 1.8 : 1);
  if (world.phase === PHASE.BITE) {
    ctx.fillStyle = '#ffdf5e';
    ctx.strokeStyle = '#7a4a12';
    ctx.lineWidth = 2;
    ctx.font = 'bold 44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.strokeText('!', bobber.x, by - 34 + Math.sin(time * 10) * 3);
    ctx.fillText('!', bobber.x, by - 34 + Math.sin(time * 10) * 3);
  }
}

function drawBobber(ctx, x, y, dip) {
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath();
  ctx.arc(x, y, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d84a3a';
  ctx.beginPath();
  ctx.arc(x, y, 8, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 1.5, y - 18 + Math.min(0, dip), 3, 12);
  ctx.fillStyle = '#ffdf5e';
  ctx.beginPath();
  ctx.arc(x, y - 19 + Math.min(0, dip), 3.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawRipple(ctx, x, time, strength) {
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 2; i += 1) {
    const r = ((time * 26 + i * 17) % 34) * strength;
    ctx.globalAlpha = Math.max(0, 0.6 - r / 60);
    ctx.beginPath();
    ctx.ellipse(x, WATER_Y + 4, r + 8, (r + 8) * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawSplash(ctx, x, y, time, strength) {
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI - Math.PI;
    const r = 14 + ((time * 90 + i * 23) % 30) * strength;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.55, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(16,30,44,0.72)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
}

function drawHud(ctx, world) {
  const hh = Math.floor(world.hour);
  const mm = Math.floor((world.hour - hh) * 60);
  panel(ctx, 18, 16, 376, 58);
  ctx.fillStyle = '#f4ecd8';
  ctx.font = 'bold 25px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Day ${world.day} · ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`, 36, 44);
  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(`◉ ${world.coins} coins`, 36, 66);
  ctx.fillStyle = '#cfe3ee';
  ctx.fillText(`🐟 ${world.log.length} caught · ${world.todayKg.toFixed(1)} kg · ${world.todayValue}c`, 178, 66);

  // Depth gauge on the right edge while the bobber is out.
  if (world.bobber) {
    panel(ctx, STAGE.width - 128, 16, 110, 58);
    ctx.fillStyle = '#f4ecd8';
    ctx.font = 'bold 21px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${world.bobber.depth.toFixed(1)} m`, STAGE.width - 73, 44);
    ctx.font = '14px Georgia, serif';
    ctx.fillStyle = '#cfe3ee';
    ctx.fillText('bait depth W/S', STAGE.width - 73, 65);
  }

  // Charge bar while casting.
  if (world.phase === PHASE.CHARGING) {
    bar(ctx, world.anglerX - 70, 128, 190, 16, world.power, '#ffd98a', 'CAST POWER — release to throw');
  }
  // Tension bar while reeling, with the fish's stamina under it.
  if (world.phase === PHASE.REELING && world.hooked) {
    const t = Math.min(1, world.tension / world.line.tensionMax);
    bar(ctx, STAGE.width / 2 - 210, 42, 420, 20, t, t > 0.75 ? '#ff7a5e' : '#ffd98a',
      world.hooked.surging ? 'IT SURGES — ease off!' : 'LINE TENSION — hold SPACE to wind');
    bar(ctx, STAGE.width / 2 - 210, 72, 420, 12, world.hooked.stamina, '#7fd8a8', '');
  }

  if (world.messageT > 0 && world.message) {
    ctx.font = 'italic 21px Georgia, serif';
    const w = ctx.measureText(world.message).width + 44;
    panel(ctx, STAGE.width / 2 - w / 2, STAGE.height - 64, w, 44);
    ctx.fillStyle = '#f4ecd8';
    ctx.textAlign = 'center';
    ctx.fillText(world.message, STAGE.width / 2, STAGE.height - 36);
  }

  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = 'rgba(244,236,216,0.85)';
  ctx.textAlign = 'left';
  ctx.fillText('←→ move · hold SPACE cast / wind · W/S depth · B shop · L log · M mute', 196, STAGE.height - 16);
}

function bar(ctx, x, y, w, h, frac, colour, label) {
  ctx.fillStyle = 'rgba(16,30,44,0.72)';
  ctx.beginPath();
  ctx.roundRect(x - 6, y - (label ? 24 : 6), w + 12, h + (label ? 36 : 12), 10);
  ctx.fill();
  if (label) {
    ctx.fillStyle = '#f4ecd8';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x + w / 2, y - 7);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2);
  ctx.fill();
}
