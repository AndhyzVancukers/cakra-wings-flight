// Instruments the pilot flies by: altitude, speed and heading tapes, a
// compass ribbon, an attitude ball, a chart of the archipelago and the
// fuel, hull and throttle gauges that turn a sortie into decisions.
import { feet, headingDegrees, knots } from './flight.js';
import { ISLANDS, RINGS, RUNWAY } from './world.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(10,16,38,.68)';
  ctx.strokeStyle = 'rgba(255,217,138,.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();
}

function gauge(ctx, x, y, w, label, frac, colour) {
  ctx.fillStyle = '#d9e4ff';
  ctx.font = '800 13px Trebuchet MS, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 6);
  ctx.fillStyle = 'rgba(255,255,255,.16)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, 13, 6);
  ctx.fill();
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(4, w * Math.max(0, Math.min(1, frac))), 13, 6);
  ctx.fill();
}

export function drawHud(ctx, plane, game) {
  const hdg = headingDegrees(plane);
  ctx.textBaseline = 'alphabetic';

  // compass ribbon across the top
  panel(ctx, 390, 18, 500, 52);
  ctx.save();
  ctx.beginPath();
  ctx.rect(398, 24, 484, 40);
  ctx.clip();
  ctx.font = '800 19px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  for (let d = -90; d <= 90; d += 15) {
    const bearing = ((Math.round(hdg / 15) * 15 + d) % 360 + 360) % 360;
    const x = 640 + (d - (hdg % 15)) * 5.2;
    const label = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[bearing] ?? String(bearing).padStart(3, '0');
    ctx.fillStyle = label.length === 1 ? '#ffd166' : '#cfe0ff';
    ctx.fillText(label, x, 52);
    ctx.fillRect(x - 1, 56, 2, 8);
  }
  ctx.restore();
  ctx.fillStyle = '#ff8c5a';
  ctx.beginPath();
  ctx.moveTo(640, 66); ctx.lineTo(630, 80); ctx.lineTo(650, 80); ctx.closePath(); ctx.fill();

  // speed tape, left
  panel(ctx, 26, 210, 128, 300);
  ctx.fillStyle = '#ffe9b8';
  ctx.font = '900 34px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(knots(plane)), 90, 262);
  ctx.font = '800 14px Trebuchet MS, sans-serif';
  ctx.fillStyle = '#bcd3ff';
  ctx.fillText('SPD · KT', 90, 286);
  for (let i = 0; i <= 6; i++) {
    const y = 470 - i * 26;
    ctx.fillStyle = i === 0 ? '#ff8c5a' : 'rgba(207,224,255,.75)';
    ctx.fillRect(48, y, i % 2 ? 22 : 38, 3);
    ctx.fillStyle = '#d9e4ff';
    ctx.font = '700 13px Trebuchet MS, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(String(i * 40), 96, y + 5);
  }
  const speedY = 470 - Math.min(6, knots(plane) / 40) * 26;
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(40, speedY); ctx.lineTo(56, speedY - 8); ctx.lineTo(56, speedY + 8); ctx.closePath(); ctx.fill();

  // altitude tape, right
  panel(ctx, 1126, 210, 128, 300);
  ctx.fillStyle = '#ffe9b8';
  ctx.font = '900 32px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(feet(plane)), 1190, 262);
  ctx.font = '800 14px Trebuchet MS, sans-serif';
  ctx.fillStyle = '#bcd3ff';
  ctx.fillText('ALT · FT', 1190, 286);
  ctx.fillStyle = '#d9e4ff';
  ctx.font = '800 17px Trebuchet MS, sans-serif';
  ctx.fillText(`HDG ${String(Math.round(hdg)).padStart(3, '0')}°`, 1190, 330);
  ctx.font = '700 15px Trebuchet MS, sans-serif';
  ctx.fillText(plane.vy >= 0 ? `▲ ${Math.round(plane.vy * 197)} fpm` : `▼ ${Math.round(-plane.vy * 197)} fpm`, 1190, 362);
  gauge(ctx, 1146, 408, 88, 'FUEL', plane.fuel / 100, plane.fuel < 25 ? '#ff6b5a' : '#ffd166');
  gauge(ctx, 1146, 456, 88, 'HULL', plane.hull / 100, plane.hull < 40 ? '#ff6b5a' : '#8ce8a8');

  // throttle quadrant, bottom left
  panel(ctx, 26, 586, 210, 108);
  gauge(ctx, 46, 632, 170, 'THROTTLE', plane.throttle, '#ff9a4d');
  ctx.fillStyle = '#d9e4ff';
  ctx.font = '800 15px Trebuchet MS, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(game.camera.toUpperCase() + ' CAM · C', 46, 682);

  drawAttitude(ctx, plane);
  drawChart(ctx, plane, game);
  drawMissionCard(ctx, game);
}

function drawAttitude(ctx, plane) {
  const x = 640;
  const y = 628;
  const r = 52;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(x, y);
  ctx.rotate(-plane.bank);
  const pitchPx = plane.pitch * 90;
  ctx.fillStyle = '#5b7fc4';
  ctx.fillRect(-r - 20, -r - 20 + pitchPx, (r + 20) * 2, r + 20);
  ctx.fillStyle = '#8a5a3b';
  ctx.fillRect(-r - 20, pitchPx, (r + 20) * 2, r + 20);
  ctx.fillStyle = '#fff3d6';
  ctx.fillRect(-r, pitchPx - 1.5, r * 2, 3);
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,217,138,.8)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x - 44, y); ctx.lineTo(x - 14, y); ctx.lineTo(x, y + 9); ctx.lineTo(x + 14, y); ctx.lineTo(x + 44, y);
  ctx.stroke();
}

function drawChart(ctx, plane, game) {
  const x = 1074;
  const y = 18;
  const size = 180;
  panel(ctx, x, y, size, size);
  const map = (wx, wz) => [x + size / 2 + wx * 0.028, y + size / 2 - wz * 0.028];
  for (const isl of ISLANDS) {
    const [ix, iy] = map(isl.x, isl.z);
    ctx.beginPath();
    ctx.arc(ix, iy, Math.max(4, isl.r * 0.028), 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(110,190,110,.75)';
    ctx.fill();
  }
  const [rx, ry] = map(RUNWAY.x, RUNWAY.z);
  ctx.fillStyle = '#ffe9b8';
  ctx.fillRect(rx - 2, ry - 10, 4, 20);
  RINGS.forEach((ring, i) => {
    const [gx, gy] = map(ring.x, ring.z);
    ctx.beginPath();
    ctx.arc(gx, gy, i === game.nextRing ? 6 : 4, 0, Math.PI * 2);
    ctx.strokeStyle = i < game.nextRing ? '#8ce8a8' : '#ffd166';
    ctx.lineWidth = 2;
    ctx.stroke();
  });
  const [px, py] = map(plane.x, plane.z);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(plane.heading);
  ctx.fillStyle = '#fff3d6';
  ctx.beginPath();
  ctx.moveTo(0, -10); ctx.lineTo(7, 8); ctx.lineTo(0, 4); ctx.lineTo(-7, 8); ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#bcd3ff';
  ctx.font = '800 12px Trebuchet MS, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LANTERN CHART', x + 12, y + 20);
}

function drawMissionCard(ctx, game) {
  panel(ctx, 26, 24, 330, 104);
  ctx.fillStyle = '#ffd98a';
  ctx.font = '900 21px Trebuchet MS, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(game.missionName, 44, 58);
  ctx.fillStyle = '#e6efff';
  ctx.font = '700 16px Trebuchet MS, sans-serif';
  ctx.fillText(game.objective, 44, 86);
  ctx.fillStyle = '#bcd3ff';
  ctx.fillText(`Score ${game.score} · ${game.clock}`, 44, 112);
}

export function drawBanner(ctx, title, line) {
  ctx.fillStyle = 'rgba(10,14,34,.55)';
  ctx.fillRect(0, 252, 1280, 190);
  ctx.fillStyle = '#ffd98a';
  ctx.font = '900 58px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 640, 338);
  ctx.fillStyle = '#e6efff';
  ctx.font = '700 23px Trebuchet MS, sans-serif';
  ctx.fillText(line, 640, 388);
}
