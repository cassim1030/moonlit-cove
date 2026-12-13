// Moonlit Cove — tuning constants. The cove is a 1280x720 logical stage; the
// canvas scales it to the window. Waterline sits at y=300, the seabed slopes
// down to the right, so casting farther reaches deeper water.
export const STAGE = { width: 1280, height: 720 };
export const WATER_Y = 300;
export const PIER = { x0: 0, x1: 330, deckY: 292 }; // wooden pier on the left
export const ANGLER = { minX: 150, maxX: 300, startX: 258 };
export const STEP = 1 / 60;

// One fishing day runs 06:00 -> 20:00 in DAY_SECONDS of play.
export const DAY = { startHour: 6, endHour: 20, seconds: 240 };

// Casting: hold to charge, release to throw. Power maps to distance from the
// rod tip; better rods throw farther (gear.js).
export const CAST = { chargeSeconds: 1.1, minDist: 120, flightSeconds: 0.85 };

// The bobber floats on the surface; the bait hangs below it at a depth the
// player trims with W/S. Depth is measured in metres under the surface.
export const RIG = { minDepth: 0.6, maxDepth: 9.5, trimSpeed: 3.2 };

// Bite timing: a fish nibbles (bobber dips), then commits. Hook inside the
// window or it spits the bait.
export const BITE = { nibbleMin: 0.5, nibbleMax: 1.6, windowSeconds: 0.85 };

// Reeling: hold to wind in, let go to bleed tension. The fish surges in
// bursts; winding through a surge spikes tension. Over the limit, line snaps.
export const REEL = {
  windSpeed: 95, // px of line per second while holding
  tensionRise: 0.55, // per second winding against a calm fish
  tensionSurge: 1.5, // per second winding through a surge
  tensionBleed: 0.9, // per second while letting go
  staminaDrain: 0.16, // fish stamina lost per second of steady winding
};

export const ECONOMY = { startCoins: 40 };
