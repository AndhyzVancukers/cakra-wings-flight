// The Lantern Archipelago: nine islands, one lantern runway, a ring course
// and the post stops. World units are metres; x east, z north, y up.

export const ISLANDS = [
  { name: 'Cakra Home', x: 0, z: 0, r: 620, h: 46, hue: 96 },
  { name: 'Palm Bight', x: -1500, z: 1250, r: 520, h: 88, hue: 110 },
  { name: 'Ember Cay', x: 1350, z: 1500, r: 470, h: 120, hue: 78 },
  { name: 'Mistral Rock', x: -2300, z: -350, r: 560, h: 165, hue: 122 },
  { name: 'Saffron Shoal', x: 2150, z: -650, r: 640, h: 58, hue: 64 },
  { name: 'Turtle Atoll', x: -650, z: 2650, r: 720, h: 74, hue: 104 },
  { name: 'Violet Peak', x: 950, z: 3150, r: 540, h: 210, hue: 132 },
  { name: 'Driftwood Isle', x: -2750, z: 2050, r: 430, h: 66, hue: 88 },
  { name: 'Far Lantern', x: 3050, z: 2350, r: 500, h: 96, hue: 100 },
];

export const RUNWAY = { x: 0, z: -160, heading: 0, length: 720, width: 46, elev: 46 };

export const RINGS = [
  { x: 0, y: 190, z: 520, r: 42 },
  { x: -520, y: 230, z: 1050, r: 42 },
  { x: -1250, y: 300, z: 1400, r: 44 },
  { x: -420, y: 360, z: 2150, r: 44 },
  { x: 520, y: 330, z: 2550, r: 44 },
  { x: 1400, y: 290, z: 2050, r: 42 },
  { x: 1500, y: 240, z: 1150, r: 42 },
  { x: 620, y: 200, z: 420, r: 40 },
];

export const POST_STOPS = [
  { name: 'Palm Bight', x: -1500, y: 210, z: 1250 },
  { name: 'Ember Cay', x: 1350, y: 260, z: 1500 },
  { name: 'Turtle Atoll', x: -650, y: 230, z: 2650 },
  { name: 'Far Lantern', x: 3050, y: 250, z: 2350 },
];

export function terrainHeight(x, z) {
  let best = 0;
  for (const isl of ISLANDS) {
    const dx = x - isl.x;
    const dz = z - isl.z;
    const d = Math.hypot(dx, dz) / isl.r;
    if (d < 1) {
      const dome = isl.h * Math.pow(Math.cos(d * Math.PI * 0.5), 1.35);
      const ridge = 1 + 0.16 * Math.sin(Math.atan2(dz, dx) * 5 + isl.hue);
      best = Math.max(best, dome * ridge);
    }
  }
  return best;
}

export function seededTrees() {
  const trees = [];
  let seed = 20261221;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  for (const isl of ISLANDS) {
    const count = Math.round(isl.r / 9);
    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2;
      const d = Math.sqrt(rand()) * isl.r * 0.86;
      const x = isl.x + Math.cos(a) * d;
      const z = isl.z + Math.sin(a) * d;
      const y = terrainHeight(x, z);
      if (y > 14 && Math.hypot(x - RUNWAY.x, z - RUNWAY.z) > 260) {
        trees.push({ x, y, z, s: 0.75 + rand() * 0.9, lean: (rand() - 0.5) * 0.24 });
      }
    }
  }
  return trees;
}

export const TREES = seededTrees();

export function lanternPosts() {
  const posts = [];
  for (let i = 0; i <= 12; i++) {
    const z = RUNWAY.z - RUNWAY.length / 2 + (RUNWAY.length / 12) * i;
    posts.push({ x: RUNWAY.x - RUNWAY.width / 2 - 9, y: RUNWAY.elev, z });
    posts.push({ x: RUNWAY.x + RUNWAY.width / 2 + 9, y: RUNWAY.elev, z });
  }
  return posts;
}

export const LANTERNS = lanternPosts();
