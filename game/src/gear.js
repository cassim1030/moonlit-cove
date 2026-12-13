// Tackle shop stock. Gear changes the cast and the fight, not just numbers:
// a longer rod reaches the deep shelf, braided line holds more tension,
// scented bait pulls rarer fish to the hook.
export const RODS = [
  { id: 'bamboo', name: 'Bamboo Rod', price: 0, maxDist: 520, blurb: 'Grandad\'s old pole. Honest, short.' },
  { id: 'willow', name: 'Willow Rod', price: 60, maxDist: 680, blurb: 'Bends deep, throws past the reef.' },
  { id: 'carbon', name: 'Carbon Rod', price: 160, maxDist: 840, blurb: 'Feather-light. Reaches the deep shelf.' },
];

export const LINES = [
  { id: 'twine', name: 'Hemp Twine', price: 0, tensionMax: 1.0, blurb: 'Snaps if you bully a big fish.' },
  { id: 'mono', name: 'Mono Line', price: 45, tensionMax: 1.35, blurb: 'Forgives one hard surge.' },
  { id: 'braid', name: 'Braided Line', price: 120, tensionMax: 1.8, blurb: 'Hold on through almost anything.' },
];

export const BAITS = [
  { id: 'worm', name: 'Garden Worm', price: 0, rareBoost: 1, blurb: 'Everything eats it. Mostly sprats.' },
  { id: 'shrimp', name: 'Brine Shrimp', price: 35, rareBoost: 1.8, blurb: 'Bass and bream come looking.' },
  { id: 'glow', name: 'Glow Lure', price: 90, rareBoost: 3.2, blurb: 'Night fish cannot leave it alone.' },
];

export const SHOP_SECTIONS = [
  { key: 'rod', title: 'Rods — cast farther', items: RODS },
  { key: 'line', title: 'Line — hold more tension', items: LINES },
  { key: 'bait', title: 'Bait — draw rarer fish', items: BAITS },
];
