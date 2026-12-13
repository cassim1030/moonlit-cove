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
    if (code === 'KeyM') world.say(sound.toggleMute() ? 'Sound off.' : 'Sound on.');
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
requestAnimationFrame(frame);
