// Screenshot scenes behind ?shot=cover|morning|log|shop. Each one plays the
// real rules forward with a patient autopilot — cast, trim depth, hook on
// the plunge, ease off on surges — so every frame is a moment a player
// really reaches, and the same seed always gives the same frame.
import { STEP } from './config.js';
import { PHASE } from './world.js';

const IDLE_INPUT = { move: 0, trim: 0, hold: false, press: false };

/** One autopilot decision for the world's current phase. */
function autopilot(world, plan) {
  const input = { ...IDLE_INPUT };
  switch (world.phase) {
    case PHASE.IDLE:
      input.press = true;
      input.hold = true;
      break;
    case PHASE.CHARGING:
      input.hold = world.power < plan.power;
      break;
    case PHASE.WAITING:
    case PHASE.NIBBLE:
      if (world.bobber) {
        const diff = plan.depth - world.bobber.depth;
        input.trim = Math.abs(diff) > 0.15 ? Math.sign(diff) : 0;
      }
      break;
    case PHASE.BITE:
      input.press = true;
      break;
    case PHASE.REELING: {
      const t = world.tension / world.line.tensionMax;
      input.hold = !(world.hooked?.surging && t > 0.45) && t < 0.8;
      break;
    }
    case PHASE.CAUGHT:
      input.press = true;
      break;
    default:
      break;
  }
  return input;
}

function play(world, plan, until, maxSeconds = 240) {
  for (let i = 0; i < maxSeconds / STEP; i += 1) {
    world.step(STEP, autopilot(world, plan));
    if (until(world)) return true;
  }
  return false;
}

/**
 * Stage the named scene in `world` and return which overlay to draw:
 * 'none' | 'log' | 'shop'. The day clock is set first so the light, the
 * awake species and the catch all belong to that hour.
 */
export function stageShot(name, world) {
  world.freezeClock = true; // the frame belongs to one hour; light stays put
  if (name === 'morning') {
    world.hour = 7.4;
    play(world, { power: 0.62, depth: 2.4 }, (w) => w.phase === PHASE.WAITING && w.timer < 3.4);
    // Let the school gather around the bait before the frame.
    for (let i = 0; i < 2.2 / STEP; i += 1) world.step(STEP, autopilot(world, { power: 0.62, depth: 2.4 }));
    return 'none';
  }
  if (name === 'log') {
    world.hour = 16.8;
    world.coins = 96;
    play(world, { power: 0.7, depth: 3.1 }, (w) => w.log.length >= 5);
    // The catches were landed across the afternoon, not in one minute.
    world.log.forEach((c, i) => { c.hour = 13.2 + i * 0.83; });
    world.phase = PHASE.IDLE;
    world.bobber = null;
    world.hooked = null;
    return 'log';
  }
  if (name === 'shop') {
    world.hour = 19.3;
    world.coins = 214;
    world.gear = { rod: 1, line: 1, bait: 0 };
    play(world, { power: 0.8, depth: 4.2 }, (w) => w.log.length >= 4);
    world.phase = PHASE.IDLE;
    world.bobber = null;
    world.hooked = null;
    return 'shop';
  }
  // cover: dusk, a bass on the line near the surface, tension up, log behind.
  world.hour = 17.9;
  world.coins = 132;
  world.gear = { rod: 1, line: 1, bait: 1 };
  play(world, { power: 0.78, depth: 3.6 }, (w) => w.log.length >= 3);
  world.hour = 18.35;
  play(world, { power: 0.82, depth: 3.8 },
    (w) => w.phase === PHASE.REELING && w.lineOut < 340 && w.hooked && w.hooked.y < 430
      && w.tension / w.line.tensionMax < 0.78 && w.tension / w.line.tensionMax > 0.3);
  return 'none';
}
