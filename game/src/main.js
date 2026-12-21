// Cakra Wings: fly the evening mail around the Lantern Archipelago.
// Three sorties share one sky: thread the lantern rings, tour the post
// stops, or simply wander the dusk and land when the fuel says so.
import { CockpitAudio } from './audio.js';
import { airbornePlane, freshPlane, stepFlight } from './flight.js';
import { drawBanner, drawHud } from './hud.js';
import { drawIslands, drawPlane, drawRings, drawRunway, drawSea, drawSky, drawTrees, makeCamera } from './render.js';
import { POST_STOPS, RINGS } from './world.js';

const canvas = document.getElementById('sky');
const ctx = canvas.getContext('2d');
const panel = document.getElementById('panel');
const toast = document.getElementById('toast');
const audio = new CockpitAudio();

const MISSIONS = {
  rings: { name: 'Lantern Ring Run', goal: 'Thread all 8 rings, then land' },
  post: { name: 'Island Post Tour', goal: 'Visit each glowing post stop' },
  free: { name: 'Free Dusk Flight', goal: 'Explore, then land on the runway' },
};

const game = {
  mode: 'title',
  mission: 'rings',
  missionName: MISSIONS.rings.name,
  objective: MISSIONS.rings.goal,
  plane: airbornePlane(),
  camera: 'chase',
  nextRing: 0,
  nextStop: 0,
  score: 0,
  seconds: 0,
  clock: '0:00',
  banner: null,
  paused: false,
  finished: false,
};

const keys = new Set();
let toastTimer = 0;

function say(text) {
  toast.textContent = text;
  toast.classList.add('show');
  toastTimer = 2.6;
}

function startMission(name) {
  game.mission = name;
  game.missionName = MISSIONS[name].name;
  game.objective = MISSIONS[name].goal;
  game.mode = 'flying';
  game.plane = name === 'free' ? airbornePlane() : freshPlane();
  game.nextRing = 0;
  game.nextStop = 0;
  game.score = 0;
  game.seconds = 0;
  game.banner = null;
  game.finished = false;
  game.paused = false;
  panel.classList.add('hidden');
  audio.start();
  say(name === 'rings' ? 'Throttle up with W — rotate at 65 kt' : 'Good flying, pilot');
}

function readInput() {
  const has = (...codes) => codes.some((c) => keys.has(c));
  return {
    throttle: (has('KeyW') ? 1 : 0) - (has('KeyS') ? 1 : 0),
    pitch: (has('ArrowUp') ? 1 : 0) - (has('ArrowDown') ? 1 : 0),
    bank: (has('ArrowRight') ? 1 : 0) - (has('ArrowLeft') ? 1 : 0),
    rudder: (has('KeyD') ? 1 : 0) - (has('KeyA') ? 1 : 0),
    brake: has('Space'),
  };
}

function checkObjectives() {
  const p = game.plane;
  if (game.mission === 'rings' && game.nextRing < RINGS.length) {
    const ring = RINGS[game.nextRing];
    const dist = Math.hypot(p.x - ring.x, p.y - ring.y, p.z - ring.z);
    if (dist < ring.r) {
      game.nextRing += 1;
      game.score += 250;
      audio.chime(game.nextRing);
      say(game.nextRing === RINGS.length ? 'All rings threaded — bring her home' : `Ring ${game.nextRing} of 8 · +250`);
      game.objective = game.nextRing === RINGS.length
        ? 'Land on the lantern runway'
        : `Thread ring ${game.nextRing + 1} of 8`;
    }
  }
  if (game.mission === 'post' && game.nextStop < POST_STOPS.length) {
    const stop = POST_STOPS[game.nextStop];
    if (Math.hypot(p.x - stop.x, p.y - stop.y, p.z - stop.z) < 150) {
      game.score += 300;
      audio.chime(game.nextStop + 2);
      say(`Mail delivered to ${stop.name} · +300`);
      game.nextStop += 1;
      game.objective = game.nextStop === POST_STOPS.length
        ? 'Land on the lantern runway'
        : `Deliver to ${POST_STOPS[game.nextStop].name}`;
    }
  }
}

function finish(title, line, bonus) {
  if (game.finished) return;
  game.finished = true;
  game.score += bonus;
  game.banner = { title, line: `${line} · Score ${game.score} · R to fly again` };
}

function update(dt) {
  if (toastTimer > 0) {
    toastTimer -= dt;
    if (toastTimer <= 0) toast.classList.remove('show');
  }
  if (game.mode === 'title') {
    game.plane.heading += dt * 0.05;
    game.plane.x = Math.sin(game.seconds * 0.08) * 420;
    game.plane.z = 700 + Math.cos(game.seconds * 0.08) * 420;
    game.plane.y = 240 + Math.sin(game.seconds * 0.4) * 16;
    game.seconds += dt;
    return;
  }
  if (game.paused || game.finished) return;
  game.seconds += dt;
  const mm = Math.floor(game.seconds / 60);
  const ss = String(Math.floor(game.seconds % 60)).padStart(2, '0');
  game.clock = `${mm}:${ss}`;

  const event = stepFlight(game.plane, readInput(), dt);
  audio.update(game.plane);
  checkObjectives();

  if (event === 'takeoff') say('Airborne — climb gently, watch the stall');
  if (event === 'stall') say('STALL — nose down, add throttle');
  if (event === 'rough-landing') {
    audio.thud(false);
    say('Rough field landing — hull dented');
  }
  if (event === 'crashed') {
    audio.thud(true);
    finish('Down in the dusk', 'The lanterns will guide the rescue boat', 0);
  }
  if (event === 'landed' && game.seconds > 20) {
    audio.thud(false);
    const done = game.mission === 'free' ||
      (game.mission === 'rings' && game.nextRing === RINGS.length) ||
      (game.mission === 'post' && game.nextStop === POST_STOPS.length);
    if (done) {
      const fuelBonus = Math.round(game.plane.fuel * 4);
      finish('A lantern landing', `Mail safe, fuel bonus +${fuelBonus}`, 500 + fuelBonus);
    } else {
      say('Touchdown — throttle up to continue the sortie');
    }
  }
  if (game.plane.fuel <= 0 && game.plane.airborne) say('Tanks dry — glide for the runway');
}

function draw(time) {
  const cam = makeCamera(game.plane, game.mode === 'title' ? 'orbit' : game.camera, time);
  const horizon = drawSky(ctx, cam, time);
  drawSea(ctx, cam, horizon, time);
  drawIslands(ctx, cam);
  drawRunway(ctx, cam, time);
  drawTrees(ctx, cam);
  if (game.mission === 'rings' || game.mode === 'title') {
    drawRings(ctx, cam, game.mode === 'title' ? 0 : game.nextRing, time);
  }
  drawPlane(ctx, game.plane, cam, game.mode === 'title' ? 'orbit' : game.camera, time);
  if (game.mode !== 'title') drawHud(ctx, game.plane, game);
  if (game.banner) drawBanner(ctx, game.banner.title, game.banner.line);
  if (game.paused && !game.staged) drawBanner(ctx, 'Paused', 'P to resume · the dusk waits for no pilot');
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  draw(now / 1000);
  requestAnimationFrame(frame);
}

window.addEventListener('keydown', (event) => {
  keys.add(event.code);
  if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
  if (event.code === 'Digit1') startMission('rings');
  if (event.code === 'Digit2') startMission('post');
  if (event.code === 'Digit3') startMission('free');
  if (event.code === 'KeyC') {
    const order = ['chase', 'cockpit', 'orbit'];
    game.camera = order[(order.indexOf(game.camera) + 1) % order.length];
    say(`${game.camera} camera`);
  }
  if (event.code === 'KeyP') game.paused = !game.paused;
  if (event.code === 'KeyR' && game.mode !== 'title') startMission(game.mission);
  if (event.code === 'Enter' && game.mode === 'title') startMission('rings');
});
window.addEventListener('keyup', (event) => keys.delete(event.code));
document.querySelectorAll('[data-mission]').forEach((button) => {
  button.addEventListener('click', () => startMission(button.dataset.mission));
});
canvas.addEventListener('pointerdown', () => {
  if (game.mode === 'flying') audio.start();
});

// Screenshot staging: #shot=rings|landing|cockpit|title poses the plane so
// the cover images show real gameplay states, rendered by this same code.
function stageShot(name) {
  if (name === 'title') return;
  startMission('rings');
  const p = game.plane;
  if (name === 'rings') {
    Object.assign(p, { x: -180, y: 228, z: 760, heading: -0.86, pitch: 0.08, bank: -0.38, speed: 64, throttle: 0.78, airborne: true, fuel: 82 });
    game.nextRing = 1;
    game.score = 250;
    game.objective = 'Thread ring 2 of 8';
    game.clock = '1:24';
  }
  if (name === 'landing') {
    Object.assign(p, { x: 6, y: 96, z: -640, heading: 0.02, pitch: -0.06, bank: 0.05, speed: 42, throttle: 0.34, airborne: true, fuel: 46 });
    game.nextRing = 8;
    game.score = 2000;
    game.objective = 'Land on the lantern runway';
    game.clock = '6:41';
  }
  if (name === 'cockpit') {
    Object.assign(p, { x: 1180, y: 310, z: 980, heading: 0.5, pitch: 0.05, bank: 0.3, speed: 71, throttle: 0.84, airborne: true, fuel: 67 });
    game.camera = 'cockpit';
    game.nextRing = 5;
    game.score = 1250;
    game.objective = 'Thread ring 6 of 8';
    game.clock = '4:07';
  }
  game.paused = true;
  game.staged = true;
  toast.classList.remove('show');
}

const shot = new URLSearchParams(location.hash.slice(1)).get('shot');
if (shot) stageShot(shot);
requestAnimationFrame(frame);
