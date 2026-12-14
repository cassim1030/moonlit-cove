// Moonlit Cove — boot, fixed-step loop, overlay routing. The world runs at
// 60 steps a second whatever the display does; rendering reads the world.
import { SoundBank } from './audio.js';
import { STAGE, STEP } from './config.js';
import { SHOP_SECTIONS } from './gear.js';
import { Input } from './input.js';
import { drawCatchCard, drawDayEnd, drawLog, drawShop, drawTitle } from './panels.js';
import { drawScene } from './render.js';
import { stageShot } from './shots.js';
import { PHASE, World } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || (Date.now() % 2147483647);
const world = new World(seed);
const sound = new SoundBank();
const input = new Input(canvas);

let screen = 'title'; // title | play | shop | log | dayend
let shopCursor = 0;

const shot = params.get('shot');
if (shot) {
  const overlay = stageShot(shot, world);
  screen = overlay === 'none' ? 'play' : overlay;
  shopCursor = 4;
}

function resize() {
  const scale = Math.min(innerWidth / STAGE.width, innerHeight / STAGE.height);
  canvas.width = Math.round(STAGE.width * scale);
  canvas.height = Math.round(STAGE.height * scale);
}
addEventListener('resize', resize);
resize();

function handleUiKeys() {
  for (const code of input.takeUiKeys()) {
    sound.ensure();
    if (code === 'KeyM') { sound.toggleMute(); refreshSoundIcon(); }
    if (screen === 'title' && code === 'Space') screen = 'play';
    else if (screen === 'play' && code === 'KeyB') { screen = 'shop'; shopCursor = 0; }
    else if (screen === 'play' && code === 'KeyL') screen = 'log';
    else if (screen === 'shop') {
      const rows = SHOP_SECTIONS.reduce((n, s) => n + s.items.length, 0);
      if (code === 'ArrowDown' || code === 'KeyS') shopCursor = (shopCursor + 1) % rows;
      if (code === 'ArrowUp' || code === 'KeyW') shopCursor = (shopCursor + rows - 1) % rows;
      if (code === 'Enter') buyAtCursor();
      if (code === 'KeyB' || code === 'Escape') screen = 'play';
    } else if (screen === 'log' && (code === 'KeyL' || code === 'Escape')) screen = 'play';
    else if (screen === 'dayend' && code === 'Enter') { world.nextDay(); screen = 'play'; }
  }
}

function buyAtCursor() {
  let row = 0;
  for (const section of SHOP_SECTIONS) {
    for (let index = 0; index < section.items.length; index += 1) {
      if (row === shopCursor) {
        if (world.buy(section.key, index, section.items)) {
          sound.play('buy');
          world.say(`${section.items[index].name} — good choice.`);
        } else {
          world.say('Not enough coins, or already yours.');
        }
        return;
      }
      row += 1;
    }
  }
}

let last = performance.now();
let accumulator = 0;
let announced = '';

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  handleUiKeys();

  if (screen === 'play' && !shot) {
    accumulator += dt;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      const events = world.step(STEP, input.snapshot());
      for (const event of events) sound.play(event);
      if (world.dayOver && world.phase === PHASE.IDLE) screen = 'dayend';
    }
  } else {
    input.snapshot(); // drain presses so overlays do not leak into play
  }

  const scale = canvas.width / STAGE.width;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  drawScene(ctx, world, now / 1000);
  if (screen === 'title') drawTitle(ctx, world);
  else if (screen === 'shop') drawShop(ctx, world, shopCursor);
  else if (screen === 'log') drawLog(ctx, world);
  else if (screen === 'dayend') drawDayEnd(ctx, world);
  else if (world.phase === PHASE.CAUGHT) drawCatchCard(ctx, world);

  const line = `${world.phase} ${world.log.length} caught ${world.coins} coins`;
  if (line !== announced) { announced = line; status.textContent = line; }
}

// On-screen shortcuts: shop / log buttons bottom-left, sound icon top-right.
// Same actions as the B / L / M keys, for mouse and touch players.
const shortcutBar = document.createElement('div');
shortcutBar.style.cssText = 'position:fixed;left:14px;bottom:14px;display:flex;gap:8px;z-index:10;font-family:Georgia,serif;';
for (const [label, code] of [['商店 B', 'KeyB'], ['日誌 L', 'KeyL']]) {
  const btn = document.createElement('button');
  btn.textContent = label;
  btn.style.cssText = 'background:rgba(16,34,52,0.85);color:#f3e5c3;border:1px solid #c9a86a;border-radius:10px;padding:8px 14px;font-size:15px;cursor:pointer;';
  btn.addEventListener('pointerdown', (e) => { e.stopPropagation(); sound.ensure(); input.uiKeys.push(code); });
  shortcutBar.appendChild(btn);
}
document.body.appendChild(shortcutBar);

const soundIconBtn = document.createElement('button');
soundIconBtn.title = '音效開關 (M)';
soundIconBtn.style.cssText = 'position:fixed;right:14px;top:78px;z-index:10;width:44px;height:44px;display:grid;place-items:center;background:rgba(16,34,52,0.85);border:1px solid #c9a86a;border-radius:50%;cursor:pointer;padding:0;';
function refreshSoundIcon() {
  const waves = sound.muted
    ? '<line x1="16" y1="9" x2="22" y2="15" stroke="#f3e5c3" stroke-width="2" stroke-linecap="round"/><line x1="22" y1="9" x2="16" y2="15" stroke="#f3e5c3" stroke-width="2" stroke-linecap="round"/>'
    : '<path d="M15.5 9.5a4 4 0 0 1 0 5" fill="none" stroke="#f3e5c3" stroke-width="2" stroke-linecap="round"/><path d="M18 7a7.5 7.5 0 0 1 0 10" fill="none" stroke="#f3e5c3" stroke-width="2" stroke-linecap="round"/>';
  soundIconBtn.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="#f3e5c3"/>' + waves + '</svg>';
  soundIconBtn.style.opacity = sound.muted ? '0.55' : '1';
}
soundIconBtn.addEventListener('pointerdown', (e) => { e.stopPropagation(); sound.ensure(); input.uiKeys.push('KeyM'); });
document.body.appendChild(soundIconBtn);
refreshSoundIcon();
window.addEventListener('pointerdown', () => sound.ensure());
canvas.addEventListener('pointerdown', () => {
  if (screen === 'title') screen = 'play';
  else if (screen === 'dayend') { world.nextDay(); screen = 'play'; }
});

requestAnimationFrame(frame);
