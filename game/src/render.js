// Canvas renderer: a dusk sky, a glittering sea, low-poly islands and the
// little mail plane, drawn back to front from the pilot's point of view.
import { ISLANDS, LANTERNS, RINGS, RUNWAY, TREES, terrainHeight } from './world.js';

export const VIEW = { w: 1280, h: 720, focal: 620 };

export function makeCamera(plane, mode, time) {
  if (mode === 'cockpit') {
    return { x: plane.x, y: plane.y + 2.2, z: plane.z, heading: plane.heading, pitch: plane.pitch, bank: plane.bank };
  }
  if (mode === 'orbit') {
    const a = plane.heading + 2.45 + Math.sin(time * 0.11) * 0.35;
    return {
      x: plane.x - Math.sin(a) * 46, y: plane.y + 13, z: plane.z - Math.cos(a) * 46,
      heading: a, pitch: -0.1, bank: 0,
    };
  }
  const back = 34 + plane.speed * 0.14;
  return {
    x: plane.x - Math.sin(plane.heading) * back,
    y: plane.y + 6.2 - plane.pitch * 12,
    z: plane.z - Math.cos(plane.heading) * back,
    heading: plane.heading, pitch: plane.pitch * 0.72 - 0.045, bank: plane.bank * 0.55,
  };
}

export function project(cam, x, y, z) {
  const dx = x - cam.x;
  const dy = y - cam.y;
  const dz = z - cam.z;
  const sh = Math.sin(cam.heading);
  const ch = Math.cos(cam.heading);
  const rx = dx * ch - dz * sh;
  const rz = dx * sh + dz * ch;
  if (rz < 4) return null;
  const sp = Math.sin(-cam.pitch);
  const cp = Math.cos(-cam.pitch);
  const ry = dy * cp - rz * sp;
  const depth = dy * sp + rz * cp;
  if (depth < 4) return null;
  let sx = VIEW.w / 2 + (rx / depth) * VIEW.focal;
  let sy = VIEW.h / 2 - (ry / depth) * VIEW.focal;
  const roll = -cam.bank * 0.8;
  const cx = sx - VIEW.w / 2;
  const cy = sy - VIEW.h / 2;
  sx = VIEW.w / 2 + cx * Math.cos(roll) - cy * Math.sin(roll);
  sy = VIEW.h / 2 + cx * Math.sin(roll) + cy * Math.cos(roll);
  return { x: sx, y: sy, depth, scale: VIEW.focal / depth };
}

function poly(ctx, points, fill) {
  if (points.some((p) => !p)) return;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (const p of points.slice(1)) ctx.lineTo(p.x, p.y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

export function drawSky(ctx, cam, time) {
  const horizon = VIEW.h / 2 + Math.tan(cam.pitch) * VIEW.focal + 46;
  const sky = ctx.createLinearGradient(0, 0, 0, Math.max(80, horizon));
  sky.addColorStop(0, '#26356e');
  sky.addColorStop(0.45, '#6a4a86');
  sky.addColorStop(0.78, '#d97b5f');
  sky.addColorStop(1, '#ffb36b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  const sun = project(cam, cam.x + Math.sin(0.7) * 6000, 520, cam.z + Math.cos(0.7) * 6000);
  if (sun) {
    const glow = ctx.createRadialGradient(sun.x, sun.y, 8, sun.x, sun.y, 240);
    glow.addColorStop(0, 'rgba(255,224,150,.95)');
    glow.addColorStop(0.18, 'rgba(255,176,96,.55)');
    glow.addColorStop(1, 'rgba(255,150,80,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sun.x - 260, sun.y - 260, 520, 520);
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, 44, 0, Math.PI * 2);
    ctx.fillStyle = '#ffe3a1';
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(255,240,214,.8)';
  for (let i = 0; i < 90; i++) {
    const a = (i * 2.399) % (Math.PI * 2);
    const star = project(cam, cam.x + Math.sin(a) * 7000, 1500 + (i % 17) * 130, cam.z + Math.cos(a) * 7000);
    if (star && star.y < horizon - 130) ctx.fillRect(star.x, star.y, 2, 2);
  }

  for (let i = 0; i < 26; i++) {
    const a = i * 0.83 + 0.4;
    const dist = 2600 + (i % 5) * 650;
    const cloud = project(cam, cam.x + Math.sin(a) * dist, 560 + (i % 7) * 75, cam.z + Math.cos(a) * dist);
    if (!cloud) continue;
    const w = 190 * cloud.scale * 2.6;
    ctx.fillStyle = i % 3 ? 'rgba(255,190,150,.34)' : 'rgba(120,90,150,.4)';
    for (const [ox, oy, r] of [[0, 0, 0.32], [-0.34, 0.08, 0.24], [0.36, 0.06, 0.26]]) {
      ctx.beginPath();
      ctx.ellipse(cloud.x + ox * w, cloud.y + oy * w * 0.4, w * r, w * r * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return horizon;
}

export function drawSea(ctx, cam, horizon, time) {
  const sea = ctx.createLinearGradient(0, horizon, 0, VIEW.h);
  sea.addColorStop(0, '#e08a5e');
  sea.addColorStop(0.16, '#7c5a86');
  sea.addColorStop(0.45, '#2c4a7d');
  sea.addColorStop(1, '#16294f');
  ctx.fillStyle = sea;
  ctx.fillRect(0, Math.max(0, horizon), VIEW.w, VIEW.h);

  ctx.strokeStyle = 'rgba(255,205,140,.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 70; i++) {
    const a = 0.7 + Math.sin(i * 12.9898) * 0.24;
    const dist = 420 + ((i * 173 + Math.floor(time * 26)) % 2600);
    const p = project(cam, cam.x + Math.sin(a) * dist, 0, cam.z + Math.cos(a) * dist);
    if (!p || p.y < horizon) continue;
    const len = 14 + p.scale * 46;
    ctx.beginPath();
    ctx.moveTo(p.x - len / 2, p.y);
    ctx.lineTo(p.x + len / 2, p.y);
    ctx.stroke();
  }
}

function islandMesh(isl) {
  const rings = [];
  for (const frac of [1, 0.78, 0.55, 0.32, 0.12]) {
    const ring = [];
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2;
      const wobble = 1 + 0.1 * Math.sin(a * 3 + isl.hue);
      const x = isl.x + Math.cos(a) * isl.r * frac * wobble;
      const z = isl.z + Math.sin(a) * isl.r * frac * wobble;
      ring.push({ x, y: Math.max(1.5, terrainHeight(x, z)), z });
    }
    rings.push(ring);
  }
  return rings;
}

const MESHES = ISLANDS.map(islandMesh);

export function drawIslands(ctx, cam) {
  const order = ISLANDS.map((isl, i) => ({ isl, i, d: Math.hypot(isl.x - cam.x, isl.z - cam.z) }))
    .sort((a, b) => b.d - a.d);
  for (const { isl, i } of order) {
    const rings = MESHES[i].map((ring) => ring.map((p) => project(cam, p.x, p.y, p.z)));
    const shades = ['#d9b878', '#7fae5e', '#4e8a52', '#356b46', '#2a5a3c'];
    for (let r = 0; r < rings.length - 1; r++) {
      for (let s = 0; s < 22; s++) {
        const next = (s + 1) % 22;
        poly(ctx, [rings[r][s], rings[r][next], rings[r + 1][next], rings[r + 1][s]],
          r === 0 ? shades[0] : shades[Math.min(4, r + (s % 2))]);
      }
    }
    const peak = project(cam, isl.x, isl.h + 4, isl.z);
    if (peak && isl.h > 110) {
      ctx.beginPath();
      ctx.moveTo(peak.x - 15 * peak.scale * 2.2, peak.y + 12 * peak.scale * 2.2);
      ctx.lineTo(peak.x, peak.y - 8 * peak.scale * 2.2);
      ctx.lineTo(peak.x + 15 * peak.scale * 2.2, peak.y + 12 * peak.scale * 2.2);
      ctx.fillStyle = 'rgba(246,238,255,.9)';
      ctx.fill();
    }
  }
}

export function drawTrees(ctx, cam) {
  const near = TREES
    .map((t) => ({ t, p: project(cam, t.x, t.y, t.z) }))
    .filter((e) => e.p && e.p.depth < 1700)
    .sort((a, b) => b.p.depth - a.p.depth);
  for (const { t, p } of near) {
    const h = 17 * t.s * p.scale;
    if (h < 2.2) continue;
    ctx.strokeStyle = '#5d4230';
    ctx.lineWidth = Math.max(1, 1.7 * p.scale);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.quadraticCurveTo(p.x + t.lean * h, p.y - h * 0.6, p.x + t.lean * h * 1.7, p.y - h);
    ctx.stroke();
    ctx.fillStyle = '#2f7a4a';
    for (let f = 0; f < 5; f++) {
      const a = (f / 5) * Math.PI * 2 + t.lean * 4;
      ctx.beginPath();
      ctx.ellipse(p.x + t.lean * h * 1.7 + Math.cos(a) * h * 0.34, p.y - h + Math.sin(a) * h * 0.1,
        h * 0.36, h * 0.1, a * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawRunway(ctx, cam, time) {
  const hw = RUNWAY.width / 2;
  const hl = RUNWAY.length / 2;
  const corners = [
    project(cam, RUNWAY.x - hw, RUNWAY.elev + 0.4, RUNWAY.z - hl),
    project(cam, RUNWAY.x + hw, RUNWAY.elev + 0.4, RUNWAY.z - hl),
    project(cam, RUNWAY.x + hw, RUNWAY.elev + 0.4, RUNWAY.z + hl),
    project(cam, RUNWAY.x - hw, RUNWAY.elev + 0.4, RUNWAY.z + hl),
  ];
  poly(ctx, corners, '#3c4258');
  for (let i = 0; i < 12; i++) {
    const z = RUNWAY.z - hl + 34 + i * 58;
    poly(ctx, [
      project(cam, RUNWAY.x - 1.7, RUNWAY.elev + 0.7, z),
      project(cam, RUNWAY.x + 1.7, RUNWAY.elev + 0.7, z),
      project(cam, RUNWAY.x + 1.7, RUNWAY.elev + 0.7, z + 26),
      project(cam, RUNWAY.x - 1.7, RUNWAY.elev + 0.7, z + 26),
    ], '#f6ead0');
  }
  for (const post of LANTERNS) {
    const p = project(cam, post.x, post.y + 7, post.z);
    if (!p) continue;
    const r = Math.max(2, 3.4 * p.scale);
    const flicker = 0.82 + 0.18 * Math.sin(time * 7 + post.z * 0.2);
    const glow = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, r * 6);
    glow.addColorStop(0, `rgba(255,196,92,${0.75 * flicker})`);
    glow.addColorStop(1, 'rgba(255,160,60,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(p.x - r * 6, p.y - r * 6, r * 12, r * 12);
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd98a';
    ctx.fill();
  }
}

export function drawRings(ctx, cam, nextIndex, time) {
  RINGS.forEach((ring, i) => {
    const centre = project(cam, ring.x, ring.y, ring.z);
    if (!centre) return;
    const r = ring.r * centre.scale;
    const active = i === nextIndex;
    const done = i < nextIndex;
    ctx.beginPath();
    ctx.arc(centre.x, centre.y, Math.max(3, r), 0, Math.PI * 2);
    ctx.strokeStyle = done ? 'rgba(140,255,190,.35)' : active ? '#ffd166' : 'rgba(255,209,102,.45)';
    ctx.lineWidth = active ? 7 + Math.sin(time * 5) * 1.6 : 4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(centre.x, centre.y, Math.max(2, r * 0.9), 0, Math.PI * 2);
    ctx.strokeStyle = active ? 'rgba(255,243,200,.9)' : 'rgba(255,243,200,.28)';
    ctx.lineWidth = 2;
    ctx.stroke();
    if (active) {
      ctx.fillStyle = '#fff3c8';
      ctx.font = '800 17px Trebuchet MS, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`RING ${i + 1}`, centre.x, centre.y - r - 12);
    }
  });
}

export function drawPlane(ctx, plane, cam, mode, time) {
  if (mode === 'cockpit') return drawCockpit(ctx, plane, time);
  const p = project(cam, plane.x, plane.y, plane.z);
  if (!p) return;
  const s = Math.max(0.3, p.scale * 0.062);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(-plane.bank * 0.82);
  ctx.scale(s, s);
  ctx.fillStyle = 'rgba(20,16,40,.28)';
  ctx.beginPath();
  ctx.ellipse(4, 30, 58, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  // wings
  const wing = ctx.createLinearGradient(-95, 0, 95, 0);
  wing.addColorStop(0, '#b8432f');
  wing.addColorStop(0.5, '#e86a3c');
  wing.addColorStop(1, '#b8432f');
  ctx.fillStyle = wing;
  ctx.beginPath();
  ctx.moveTo(-96, 10); ctx.lineTo(-18, -3); ctx.lineTo(18, -3); ctx.lineTo(96, 10);
  ctx.lineTo(88, 20); ctx.lineTo(-88, 20); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(-96, 10, 15, 9);
  ctx.fillRect(81, 10, 15, 9);
  // tail
  ctx.fillStyle = '#c94f33';
  ctx.beginPath();
  ctx.moveTo(-34, 24); ctx.lineTo(0, 12); ctx.lineTo(34, 24); ctx.lineTo(28, 31); ctx.lineTo(-28, 31);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-4, 24); ctx.lineTo(0, -2); ctx.lineTo(7, 24); ctx.closePath();
  ctx.fillStyle = '#e86a3c'; ctx.fill();
  // fuselage
  const body = ctx.createLinearGradient(0, -26, 0, 30);
  body.addColorStop(0, '#fff1d6');
  body.addColorStop(0.55, '#f2c078');
  body.addColorStop(1, '#c97b43');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, 4, 15, 31, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#274b73';
  ctx.beginPath();
  ctx.ellipse(0, -9, 10.5, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(190,230,255,.85)';
  ctx.beginPath();
  ctx.ellipse(-3.4, -15, 3.6, 7, -0.3, 0, Math.PI * 2);
  ctx.fill();
  // propeller blur + spinner
  ctx.fillStyle = 'rgba(240,240,255,.3)';
  ctx.beginPath();
  ctx.ellipse(0, -29, 30, 5.5, Math.sin(time * 42) * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8c2f22';
  ctx.beginPath();
  ctx.arc(0, -29, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCockpit(ctx, plane, time) {
  ctx.save();
  ctx.translate(VIEW.w / 2, VIEW.h);
  ctx.rotate(-plane.bank * 0.35);
  const dash = ctx.createLinearGradient(0, -210, 0, 0);
  dash.addColorStop(0, '#4a2f3a');
  dash.addColorStop(1, '#201626');
  ctx.fillStyle = dash;
  ctx.beginPath();
  ctx.moveTo(-560, 0); ctx.quadraticCurveTo(0, -300, 560, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,.65)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-560, 0); ctx.quadraticCurveTo(0, -300, 560, 0); ctx.stroke();
  const dial = (x, y, r, frac, label) => {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = '#141c33'; ctx.fill();
    ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 3; ctx.stroke();
    const a = Math.PI * 0.75 + frac * Math.PI * 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78);
    ctx.strokeStyle = '#ff8c5a'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#ffe9b8';
    ctx.font = '800 15px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x, y + r + 20);
  };
  dial(-270, -105, 58, Math.min(1, plane.speed / 110), 'SPEED');
  dial(0, -138, 68, ((plane.heading % (Math.PI * 2)) + Math.PI * 2) / (Math.PI * 2), 'HEADING');
  dial(270, -105, 58, Math.min(1, plane.y / 700), 'ALTITUDE');
  ctx.fillStyle = 'rgba(240,240,255,.22)';
  ctx.beginPath();
  ctx.ellipse(0, -252, 210, 20, Math.sin(time * 42) * 0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
