// The cove's rules: one angler, one rod, a day that runs 06:00 to 20:00.
// Phases: idle -> charging -> flying -> waiting -> nibble -> bite -> reeling
// -> caught card, with snapped/escaped falling back to idle. Fish swim the
// whole water column; the one that bites is a real fish from the school,
// chosen by depth, hour and bait, so spot and time decide the catch.
import { ANGLER, BITE, CAST, DAY, ECONOMY, REEL, RIG, STAGE, WATER_Y } from './config.js';
import { BAITS, LINES, RODS } from './gear.js';
import { makeRng, pick, range } from './random.js';
import { SPECIES, speciesAt } from './species.js';

export const PX_PER_METRE = 42;
export const depthToY = (metres) => WATER_Y + metres * PX_PER_METRE;
export const yToDepth = (y) => (y - WATER_Y) / PX_PER_METRE;

/** Seabed depth in metres at stage x: a shallow shelf by the pier, deep right. */
export function seabedDepth(x) {
  const t = Math.min(1, Math.max(0, (x - 360) / 820));
  return 3.2 + t * t * 6.6;
}
export const seabedY = (x) => depthToY(seabedDepth(x));

export const PHASE = {
  IDLE: 'idle', CHARGING: 'charging', FLYING: 'flying', WAITING: 'waiting',
  NIBBLE: 'nibble', BITE: 'bite', REELING: 'reeling', CAUGHT: 'caught',
};

export class World {
  constructor(seed = 1) {
    this.rng = makeRng(seed);
    this.reset();
  }

  reset() {
    this.day = 1;
    this.coins = ECONOMY.startCoins;
    this.gear = { rod: 0, line: 0, bait: 0 };
    this.log = []; // today's catches: {species, kg, price, hour}
    this.bestKg = 0;
    this.seen = new Set();
    this.startDay();
  }

  startDay() {
    this.hour = DAY.startHour;
    this.phase = PHASE.IDLE;
    this.anglerX = ANGLER.startX;
    this.power = 0;
    this.bobber = null; // {x, y, depth} once cast
    this.fly = null; // cast flight {t, fromX, fromY, toX}
    this.hooked = null; // the fish on the line while reeling
    this.tension = 0;
    this.lineOut = 0; // px of line still out while reeling
    this.timer = 0; // phase timer
    this.message = '';
    this.messageT = 0;
    this.lastCatch = null;
    this.school = [];
    for (let i = 0; i < 16; i += 1) this.school.push(this.spawnFish(true));
  }

  get rod() { return RODS[this.gear.rod]; }
  get line() { return LINES[this.gear.line]; }
  get bait() { return BAITS[this.gear.bait]; }
  get dayOver() { return this.hour >= DAY.endHour; }
  get todayValue() { return this.log.reduce((sum, c) => sum + c.price, 0); }
  get todayKg() { return this.log.reduce((sum, c) => sum + c.kg, 0); }

  rodTip() {
    const lean = this.phase === PHASE.CHARGING ? -this.power * 26
      : this.phase === PHASE.REELING ? 14 + this.tension * 10 : 6;
    return { x: this.anglerX + 58 + lean, y: 196 - Math.abs(lean) * 0.4 };
  }

  spawnFish(anywhere = false) {
    const awake = SPECIES.filter((s) => this.hour >= s.hours[0] - 1 && this.hour <= s.hours[1] + 1);
    const species = pick(this.rng, awake.length ? awake : SPECIES);
    const depth = range(this.rng, species.depth[0], species.depth[1]);
    const x = anywhere ? range(this.rng, 380, STAGE.width - 40) : (this.rng() < 0.5 ? 350 : STAGE.width - 30);
    return {
      species, x, y: depthToY(Math.min(depth, seabedDepth(x) - 0.4)),
      dir: this.rng() < 0.5 ? -1 : 1, speed: range(this.rng, 14, 34),
      size: range(this.rng, 0.75, 1.3), phase: range(this.rng, 0, Math.PI * 2),
      state: 'swim', // swim | approach | nibble | hooked | flee
      stamina: 1, surgeT: 0, surging: false,
    };
  }

  say(text) { this.message = text; this.messageT = 3.2; }

  /** Advance one fixed step. `input`: {move, trim, hold, press}. Returns event names. */
  step(dt, input) {
    const events = [];
    if (this.messageT > 0) this.messageT -= dt;
    if (!this.dayOver && !this.freezeClock) this.hour = Math.min(DAY.endHour, this.hour + (dt / DAY.seconds) * (DAY.endHour - DAY.startHour));
    this.swimSchool(dt);

    switch (this.phase) {
      case PHASE.IDLE:
        this.anglerX = clamp(this.anglerX + input.move * 130 * dt, ANGLER.minX, ANGLER.maxX);
        if (input.press && !this.dayOver) { this.phase = PHASE.CHARGING; this.power = 0; }
        break;
      case PHASE.CHARGING:
        this.power = Math.min(1, this.power + dt / CAST.chargeSeconds);
        if (!input.hold) this.releaseCast(events);
        break;
      case PHASE.FLYING: {
        this.fly.t += dt / CAST.flightSeconds;
        if (this.fly.t >= 1) {
          this.bobber = { x: this.fly.toX, depth: Math.min(2.2, seabedDepth(this.fly.toX) - 0.5) };
          this.fly = null;
          this.phase = PHASE.WAITING;
          this.timer = range(this.rng, 2.5, 6) / this.bait.rareBoost ** 0.4;
          events.push('splash');
          this.say('Bobber down. Trim depth with W / S.');
        }
        break;
      }
      case PHASE.WAITING:
        this.trimDepth(dt, input);
        if (input.press) { this.reelInEmpty(events); break; }
        this.timer -= dt;
        if (this.timer <= 0) this.beginNibble(events);
        break;
      case PHASE.NIBBLE:
        this.trimDepth(dt, input);
        this.timer -= dt;
        if (input.press) { this.scareFish(events, 'Too soon — it bolted.'); break; }
        if (this.timer <= 0) {
          this.phase = PHASE.BITE;
          this.timer = BITE.windowSeconds;
          events.push('bite');
        }
        break;
      case PHASE.BITE:
        this.timer -= dt;
        if (input.press) this.hookFish(events);
        else if (this.timer <= 0) this.scareFish(events, 'It spat the bait. Watch the bobber!');
        break;
      case PHASE.REELING:
        this.reelStep(dt, input, events);
        break;
      case PHASE.CAUGHT:
        if (input.press) { this.phase = PHASE.IDLE; this.lastCatch = null; }
        break;
      default:
        break;
    }
    return events;
  }

  trimDepth(dt, input) {
    if (!this.bobber) return;
    const maxHere = Math.min(RIG.maxDepth, seabedDepth(this.bobber.x) - 0.35);
    this.bobber.depth = clamp(this.bobber.depth + input.trim * RIG.trimSpeed * dt, RIG.minDepth, maxHere);
  }

  releaseCast(events) {
    const tip = this.rodTip();
    const dist = CAST.minDist + this.power * (this.rod.maxDist - CAST.minDist);
    const toX = Math.min(STAGE.width - 36, tip.x + dist);
    this.fly = { t: 0, fromX: tip.x, fromY: tip.y, toX };
    this.phase = PHASE.FLYING;
    events.push('cast');
  }

  /** Pick the fish that will bite: awake, near the bait depth, bait-weighted. */
  chooseBiter() {
    const depth = this.bobber.depth;
    const candidates = speciesAt(this.hour, depth);
    if (!candidates.length) return null;
    const weighted = [];
    for (const s of candidates) {
      const depthFit = 1 - Math.min(0.85, Math.abs((s.depth[0] + s.depth[1]) / 2 - depth) / 4);
      const weight = depthFit * (6 - s.rarity) * (s.rarity >= 3 ? this.bait.rareBoost : 1);
      weighted.push([s, weight]);
    }
    let total = weighted.reduce((sum, [, w]) => sum + w, 0);
    let roll = this.rng() * total;
    for (const [s, w] of weighted) { roll -= w; if (roll <= 0) return s; }
    return weighted[weighted.length - 1][0];
  }

  beginNibble(events) {
    const species = this.chooseBiter();
    if (!species) {
      this.timer = range(this.rng, 2, 4);
      this.say('Nothing awake at this depth. Trim W / S or move.');
      return;
    }
    // The biter is a real member of the school, re-specied to the pick and
    // sent to circle the bait.
    let fish = this.school.find((f) => f.state === 'swim');
    if (!fish) { fish = this.spawnFish(); this.school.push(fish); }
    fish.species = species;
    fish.state = 'approach';
    fish.stamina = 1;
    this.hooked = fish;
    this.phase = PHASE.NIBBLE;
    this.timer = range(this.rng, BITE.nibbleMin, BITE.nibbleMax);
    events.push('nibble');
  }

  hookFish(events) {
    const fish = this.hooked;
    fish.state = 'hooked';
    this.bobber = null;
    fish.stamina = 1;
    fish.surgeT = range(this.rng, 0.8, 1.8);
    fish.surging = false;
    this.phase = PHASE.REELING;
    this.tension = 0.25;
    const tip = this.rodTip();
    this.lineOut = Math.hypot(fish.x - tip.x, fish.y - tip.y);
    events.push('hook');
    this.say(`${fish.species.name} on! Hold to wind, ease off on surges.`);
  }

  reelStep(dt, input, events) {
    const fish = this.hooked;
    fish.surgeT -= dt;
    if (fish.surgeT <= 0) {
      fish.surging = !fish.surging;
      fish.surgeT = fish.surging ? range(this.rng, 0.7, 1.4) : range(this.rng, 1.0, 2.2) / fish.species.fight;
      if (fish.surging) events.push('surge');
    }
    if (input.hold) {
      const wind = REEL.windSpeed * (fish.surging ? 0.35 : 1) * (1.6 - fish.stamina * 0.6);
      this.lineOut -= wind * dt;
      this.tension += (fish.surging ? REEL.tensionSurge : REEL.tensionRise) * fish.species.fight * dt;
      fish.stamina = Math.max(0, fish.stamina - REEL.staminaDrain * (fish.surging ? 0.4 : 1) * dt);
    } else {
      this.tension -= REEL.tensionBleed * dt;
      this.lineOut += (fish.surging ? 26 : 6) * dt; // it takes line back
    }
    this.tension = Math.max(0, this.tension);
    // The fish is dragged toward the pier as line comes in.
    const tip = this.rodTip();
    const angle = Math.atan2(fish.y - tip.y, fish.x - tip.x);
    fish.x = tip.x + Math.cos(angle) * this.lineOut;
    fish.y = Math.max(WATER_Y + 14, tip.y + Math.sin(angle) * this.lineOut);
    fish.dir = fish.x > tip.x ? -1 : 1;

    if (this.tension >= this.line.tensionMax) {
      fish.state = 'flee';
      this.hooked = null;
      this.bobber = null;
      this.phase = PHASE.IDLE;
      events.push('snap');
      this.say('Line snapped! Ease off when it surges — or buy stronger line.');
    } else if (this.lineOut <= 120) {
      this.landFish(events);
    }
  }

  landFish(events) {
    const fish = this.hooked;
    const [lo, hi] = fish.species.kg;
    const kg = Math.round(range(this.rng, lo, hi) * 100) / 100;
    const price = Math.max(1, Math.round(fish.species.price * (0.6 + kg / hi)));
    const record = { species: fish.species, kg, price, hour: this.hour };
    this.log.push(record);
    this.coins += price;
    this.bestKg = Math.max(this.bestKg, kg);
    this.seen.add(fish.species.id);
    this.lastCatch = record;
    this.school = this.school.filter((f) => f !== fish);
    this.school.push(this.spawnFish());
    this.hooked = null;
    this.bobber = null;
    this.phase = PHASE.CAUGHT;
    events.push('caught');
  }

  scareFish(events, text) {
    if (this.hooked) { this.hooked.state = 'flee'; this.hooked = null; }
    this.phase = PHASE.WAITING;
    this.timer = range(this.rng, 2.5, 5.5);
    events.push('escape');
    this.say(text);
  }

  reelInEmpty(events) {
    this.bobber = null;
    this.phase = PHASE.IDLE;
    events.push('reel-in');
    this.say('Reeled in. Cast again when ready.');
  }

  swimSchool(dt) {
    for (const fish of this.school) {
      fish.phase += dt * 6;
      if (fish.state === 'approach' && this.bobber) {
        const tx = this.bobber.x;
        const ty = depthToY(this.bobber.depth);
        fish.x += clamp(tx - fish.x, -70 * dt, 70 * dt);
        fish.y += clamp(ty - fish.y, -50 * dt, 50 * dt);
        fish.dir = tx >= fish.x ? 1 : -1;
      } else if (fish.state === 'flee') {
        fish.x += fish.dir * 190 * dt;
        if (fish.x < 330 || fish.x > STAGE.width - 20) Object.assign(fish, this.spawnFish());
      } else if (fish.state === 'swim') {
        fish.x += fish.dir * fish.speed * dt;
        const homeY = depthToY(clamp((fish.species.depth[0] + fish.species.depth[1]) / 2, 0.4, seabedDepth(fish.x) - 0.4));
        fish.y += (homeY - fish.y) * 0.2 * dt + Math.sin(fish.phase * 0.7) * 4 * dt;
        if (fish.x < 360) fish.dir = 1;
        if (fish.x > STAGE.width - 36) fish.dir = -1;
      }
    }
  }

  /** Buy gear from the shop. Returns true when the purchase went through. */
  buy(sectionKey, index, items) {
    const item = items[index];
    if (this.gear[sectionKey] >= index || this.coins < item.price) return false;
    this.coins -= item.price;
    this.gear[sectionKey] = index;
    return true;
  }

  nextDay() {
    this.day += 1;
    this.log = [];
    this.startDay();
  }
}

export function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}
