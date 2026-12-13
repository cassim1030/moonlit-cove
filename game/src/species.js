// The cove's twelve species. Each lives at a depth band (metres under the
// surface) and keeps its own hours, so where and when you fish decides what
// can bite. `shape` picks a silhouette in draw-fish.js; colours make the
// species readable at a glance underwater and on the catch card.
export const SPECIES = [
  { id: 'sprat', name: 'Silver Sprat', depth: [0.4, 1.6], hours: [6, 20], kg: [0.05, 0.3], price: 4,
    shape: 'slim', body: '#c8d6dd', belly: '#eef4f6', fin: '#8fb2c4', rarity: 1, fight: 0.5 },
  { id: 'mackerel', name: 'Dusk Mackerel', depth: [1.0, 3.0], hours: [16, 20], kg: [0.3, 0.9], price: 11,
    shape: 'slim', body: '#3e7d8c', belly: '#d9e8ea', fin: '#2b5a68', rarity: 2, fight: 0.9 },
  { id: 'perch', name: 'Reed Perch', depth: [1.2, 2.8], hours: [6, 12], kg: [0.2, 0.8], price: 9,
    shape: 'deep', body: '#7d9b4a', belly: '#e6e3c8', fin: '#c46a3a', rarity: 2, fight: 0.8 },
  { id: 'bream', name: 'Golden Bream', depth: [2.0, 4.2], hours: [8, 17], kg: [0.5, 1.6], price: 16,
    shape: 'deep', body: '#d9a84e', belly: '#f2e2b8', fin: '#b07f2e', rarity: 2, fight: 1.0 },
  { id: 'trout', name: 'Cove Trout', depth: [1.6, 3.6], hours: [6, 10], kg: [0.4, 1.4], price: 18,
    shape: 'slim', body: '#8a6f9e', belly: '#e8ddf0', fin: '#5f4a75', rarity: 3, fight: 1.2 },
  { id: 'bass', name: 'Lantern Bass', depth: [2.6, 5.0], hours: [17, 20], kg: [0.8, 2.6], price: 26,
    shape: 'deep', body: '#4a6b8a', belly: '#cfdde8', fin: '#e0a83c', rarity: 3, fight: 1.4 },
  { id: 'eel', name: 'Glass Eel', depth: [4.5, 7.5], hours: [18, 20], kg: [0.3, 1.1], price: 30,
    shape: 'eel', body: '#9fd8c9', belly: '#e2f4ee', fin: '#5fae9c', rarity: 3, fight: 1.1 },
  { id: 'cod', name: 'Harbour Cod', depth: [4.0, 7.0], hours: [6, 20], kg: [1.0, 3.4], price: 24,
    shape: 'stout', body: '#7a7f5e', belly: '#e3e0cc', fin: '#565b42', rarity: 2, fight: 1.3 },
  { id: 'ray', name: 'Moon Ray', depth: [5.5, 8.6], hours: [18, 20], kg: [2.0, 5.5], price: 55,
    shape: 'ray', body: '#5b6fa6', belly: '#dbe2f4', fin: '#42548a', rarity: 4, fight: 1.7 },
  { id: 'koi', name: 'Ember Koi', depth: [0.8, 2.2], hours: [7, 9], kg: [0.6, 1.8], price: 48,
    shape: 'stout', body: '#e0662f', belly: '#f7e3d3', fin: '#b84a1f', rarity: 4, fight: 1.5 },
  { id: 'sturgeon', name: 'Old Sturgeon', depth: [6.5, 9.4], hours: [6, 20], kg: [4.0, 9.0], price: 80,
    shape: 'stout', body: '#5e625f', belly: '#d8d5c9', fin: '#3f423f', rarity: 5, fight: 2.1 },
  { id: 'comet', name: 'Comet Carp', depth: [3.0, 6.0], hours: [19, 20], kg: [1.2, 3.0], price: 120,
    shape: 'deep', body: '#e8c85a', belly: '#fdf3d0', fin: '#e07b39', rarity: 5, fight: 1.9 },
];

/** Species that can be awake at `hour` and near `depth` metres. */
export function speciesAt(hour, depth) {
  return SPECIES.filter(
    (s) => hour >= s.hours[0] && hour <= s.hours[1] && depth >= s.depth[0] - 0.8 && depth <= s.depth[1] + 0.8,
  );
}

export function rarityStars(species) {
  return '★'.repeat(species.rarity) + '☆'.repeat(5 - species.rarity);
}
