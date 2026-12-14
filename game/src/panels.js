// Overlay panels: title, the catch card that lands with each fish, the
// tackle shop, the day's log, and the end-of-day tally — the log and shop
// are where the day's worth is counted.
import { STAGE } from './config.js';
import { drawFish } from './draw-fish.js';
import { SHOP_SECTIONS } from './gear.js';
import { SPECIES, rarityStars } from './species.js';

function sheet(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(13,26,40,0.88)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

export function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(10,22,36,0.38)';
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fdf6e0';
  ctx.font = 'bold 84px Georgia, serif';
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 14;
  ctx.fillText('Moonlit Cove', STAGE.width / 2, 168);
  ctx.shadowBlur = 0;
  ctx.font = 'italic 27px Georgia, serif';
  ctx.fillStyle = '#ffe9b8';
  ctx.fillText('one pier, twelve species, a single day at a time', STAGE.width / 2, 212);
  sheet(ctx, STAGE.width / 2 - 330, 452, 660, 196);
  ctx.fillStyle = '#eef4f6';
  ctx.font = '21px Georgia, serif';
  const lines = [
    'Hold SPACE to charge a cast, release to throw.',
    'Trim the bait depth with W / S — species keep their own depths and hours.',
    'When the bobber plunges and “!” flashes, tap SPACE to hook.',
    'Hold to wind in; ease off while the fish surges or the line snaps.',
    'Sell the catch, buy better tackle (B), check the log (L).',
  ];
  lines.forEach((line, i) => ctx.fillText(line, STAGE.width / 2, 492 + i * 31));
  ctx.font = 'bold 25px Georgia, serif';
  ctx.fillStyle = '#ffd98a';
  ctx.fillText('Press SPACE to start the day', STAGE.width / 2, 692);
}

export function drawCatchCard(ctx, world) {
  const c = world.lastCatch;
  if (!c) return;
  const x = STAGE.width / 2 - 250;
  const y = 120;
  sheet(ctx, x, y, 500, 300);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('CAUGHT!', STAGE.width / 2, y + 42);
  const fish = { species: c.species, dir: 1, size: 1.5, phase: 0.6 };
  drawFish(ctx, fish, STAGE.width / 2, y + 118, 1.6);
  ctx.fillStyle = '#fdf6e0';
  ctx.font = 'bold 38px Georgia, serif';
  ctx.fillText(c.species.name, STAGE.width / 2, y + 196);
  ctx.font = '21px Georgia, serif';
  ctx.fillStyle = '#ffe9b8';
  ctx.fillText(rarityStars(c.species), STAGE.width / 2, y + 228);
  ctx.fillStyle = '#eef4f6';
  ctx.fillText(`${c.kg.toFixed(2)} kg · sold for ${c.price} coins`, STAGE.width / 2, y + 262);
  ctx.font = 'italic 17px Georgia, serif';
  ctx.fillStyle = '#b9d2e0';
  ctx.fillText(`today: ${world.log.length} fish · ${world.todayKg.toFixed(1)} kg · ${world.todayValue} coins — SPACE to fish on`,
    STAGE.width / 2, y + 290);
}

export function drawShop(ctx, world, cursor) {
  sheet(ctx, 240, 62, 800, 596);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fdf6e0';
  ctx.font = 'bold 36px Georgia, serif';
  ctx.fillText('Tackle Shop', 284, 118);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText(`◉ ${world.coins}`, 996, 118);
  let y = 148;
  let row = 0;
  for (const section of SHOP_SECTIONS) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffe9b8';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText(section.title, 284, y);
    y += 18;
    section.items.forEach((item, index) => {
      const owned = world.gear[section.key] >= index;
      const equipped = world.gear[section.key] === index;
      const selected = cursor === row;
      if (selected) {
        ctx.fillStyle = 'rgba(255,217,138,0.16)';
        ctx.beginPath();
        ctx.roundRect(272, y + 4, 736, 40, 9);
        ctx.fill();
      }
      ctx.fillStyle = equipped ? '#7fd8a8' : owned ? '#9db4bd' : '#eef4f6';
      ctx.font = 'bold 21px Georgia, serif';
      ctx.fillText(`${selected ? '▸ ' : '  '}${item.name}`, 284, y + 32);
      ctx.font = 'italic 17px Georgia, serif';
      ctx.fillStyle = '#b9d2e0';
      ctx.fillText(item.blurb, 512, y + 32);
      ctx.textAlign = 'right';
      ctx.font = 'bold 20px Georgia, serif';
      ctx.fillStyle = equipped ? '#7fd8a8' : world.coins >= item.price ? '#ffd98a' : '#8a97a3';
      ctx.fillText(equipped ? 'EQUIPPED' : owned ? 'owned' : `${item.price}c`, 996, y + 32);
      ctx.textAlign = 'left';
      y += 38;
      row += 1;
    });
    y += 30;
  }
  ctx.fillStyle = '#b9d2e0';
  ctx.font = 'italic 18px Georgia, serif';
  ctx.fillText('↑↓ choose · ENTER buy · B / ESC close', 284, 648);
}

export function drawLog(ctx, world) {
  sheet(ctx, 300, 70, 680, 580);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fdf6e0';
  ctx.font = 'bold 36px Georgia, serif';
  ctx.fillText(`Day ${world.day} — Catch Log`, 344, 126);
  ctx.font = '20px Georgia, serif';
  let y = 168;
  if (!world.log.length) {
    ctx.fillStyle = '#b9d2e0';
    ctx.font = 'italic 21px Georgia, serif';
    ctx.fillText('Nothing yet. The cove is patient; be patient back.', 344, y + 12);
    y += 44;
  }
  for (const c of world.log.slice(-11)) {
    const hh = Math.floor(c.hour);
    const mm = Math.floor((c.hour - hh) * 60);
    drawFish(ctx, { species: c.species, dir: 1, size: 0.62, phase: 0.4 }, 392, y - 7, 0.62);
    ctx.fillStyle = '#eef4f6';
    ctx.font = '20px Georgia, serif';
    ctx.fillText(c.species.name, 452, y);
    ctx.fillStyle = '#b9d2e0';
    ctx.fillText(`${c.kg.toFixed(2)} kg · ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`, 680, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd98a';
    ctx.fillText(`${c.price}c`, 936, y);
    ctx.textAlign = 'left';
    y += 33;
  }
  ctx.strokeStyle = 'rgba(255,217,138,0.5)';
  ctx.beginPath();
  ctx.moveTo(344, y + 4);
  ctx.lineTo(936, y + 4);
  ctx.stroke();
  ctx.fillStyle = '#fdf6e0';
  ctx.font = 'bold 23px Georgia, serif';
  ctx.fillText(`Today's worth: ${world.log.length} fish · ${world.todayKg.toFixed(1)} kg · ${world.todayValue} coins`, 344, y + 40);
  ctx.font = '18px Georgia, serif';
  ctx.fillStyle = '#b9d2e0';
  ctx.fillText(`Species seen ${world.seen.size} / ${SPECIES.length} · best ${world.bestKg.toFixed(2)} kg · purse ◉ ${world.coins}`, 344, y + 72);
  // The cove guide: where and when each species can be found.
  ctx.fillStyle = '#ffe9b8';
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText('Cove guide — depth & hours', 344, y + 106);
  ctx.font = '16.5px Georgia, serif';
  SPECIES.forEach((s, i) => {
    const col = i % 2;
    const gx = 344 + col * 320;
    const gy = y + 132 + Math.floor(i / 2) * 25;
    const seen = world.seen.has(s.id);
    ctx.fillStyle = seen ? '#eef4f6' : 'rgba(185,210,224,0.62)';
    ctx.fillText(`${seen ? '✓' : '?'} ${s.name}`, gx, gy);
    ctx.fillStyle = 'rgba(185,210,224,0.8)';
    ctx.fillText(`${s.depth[0]}–${s.depth[1]}m · ${s.hours[0]}–${s.hours[1]}h`, gx + 168, gy);
  });
  ctx.font = 'italic 17px Georgia, serif';
  ctx.fillStyle = '#b9d2e0';
  ctx.fillText('L / ESC close', 344, 622);
}

export function drawDayEnd(ctx, world) {
  ctx.fillStyle = 'rgba(8,16,30,0.55)';
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);
  sheet(ctx, STAGE.width / 2 - 320, 150, 640, 400);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fdf6e0';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText(`Day ${world.day} is done`, STAGE.width / 2, 226);
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillStyle = '#ffe9b8';
  ctx.fillText('the lantern is lit, the cove keeps its secrets', STAGE.width / 2, 264);
  ctx.font = '24px Georgia, serif';
  ctx.fillStyle = '#eef4f6';
  const biggest = world.log.reduce((a, c) => (c.kg > (a?.kg || 0) ? c : a), null);
  const lines = [
    `${world.log.length} fish · ${world.todayKg.toFixed(1)} kg landed`,
    `sold for ${world.todayValue} coins · purse ◉ ${world.coins}`,
    biggest ? `biggest: ${biggest.species.name}, ${biggest.kg.toFixed(2)} kg` : 'the big one is still out there',
    `species seen ${world.seen.size} / ${SPECIES.length}`,
  ];
  lines.forEach((line, i) => ctx.fillText(line, STAGE.width / 2, 330 + i * 42));
  ctx.font = 'bold 25px Georgia, serif';
  ctx.fillStyle = '#ffd98a';
  ctx.fillText('ENTER — sleep, then fish Day ' + (world.day + 1), STAGE.width / 2, 516);
}
