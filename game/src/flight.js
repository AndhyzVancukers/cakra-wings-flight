// Flight model for the little Cakra mail plane: throttle discipline,
// banked turns, a forgiving stall, ground effect and honest landings.
import { RUNWAY, terrainHeight } from './world.js';

export function freshPlane() {
  return {
    x: 0, y: RUNWAY.elev + 3, z: RUNWAY.z - 300,
    heading: 0, pitch: 0, bank: 0,
    speed: 0, throttle: 0, vy: 0,
    fuel: 100, hull: 100, airborne: false, crashed: false, landed: false,
  };
}

export function airbornePlane() {
  const p = freshPlane();
  p.y = 215; p.z = 60; p.speed = 58; p.throttle = 0.72; p.airborne = true;
  return p;
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function stepFlight(p, input, dt) {
  if (p.crashed) return 'crashed';
  p.throttle = clamp(p.throttle + input.throttle * dt * 0.55, 0, 1);
  if (p.fuel <= 0) p.throttle = 0;
  p.fuel = Math.max(0, p.fuel - p.throttle * dt * 0.55);

  const targetBank = input.bank * 0.95;
  p.bank += (targetBank - p.bank) * Math.min(1, dt * 3.4);
  const targetPitch = input.pitch * 0.42;
  p.pitch += (targetPitch - p.pitch) * Math.min(1, dt * 2.6);

  const thrust = p.throttle * 26;
  const drag = 0.0038 * p.speed * p.speed + (input.brake ? 9 : 0);
  const climbCost = Math.sin(p.pitch) * 9.8;
  p.speed = clamp(p.speed + (thrust - drag - climbCost) * dt, 0, 118);

  const turnRate = (Math.tan(p.bank) * 9.8) / Math.max(24, p.speed) + input.rudder * 0.16;
  if (p.airborne) p.heading += turnRate * dt;

  const liftSpeed = 26;
  const stalled = p.airborne && p.speed < liftSpeed;
  let targetVy = Math.sin(p.pitch) * p.speed * 0.82;
  if (stalled) targetVy -= (liftSpeed - p.speed) * 0.85;
  if (!p.airborne) targetVy = 0;
  p.vy += (targetVy - p.vy) * Math.min(1, dt * 2.2);

  const ground = Math.max(terrainHeight(p.x, p.z), onRunway(p) ? RUNWAY.elev : 0);
  const groundEffect = p.airborne && p.y - ground < 18 && p.vy < 0 ? 0.55 : 1;

  p.x += Math.sin(p.heading) * p.speed * Math.cos(p.pitch) * dt;
  p.z += Math.cos(p.heading) * p.speed * Math.cos(p.pitch) * dt;
  p.y += p.vy * groundEffect * dt;

  if (!p.airborne && p.speed > 34 && p.pitch > 0.06) {
    p.airborne = true;
    p.landed = false;
    return 'takeoff';
  }
  if (p.airborne && p.y <= ground + 2.6) {
    p.y = ground + 2.6;
    const gentle = p.vy > -6.5 && Math.abs(p.bank) < 0.34;
    if (onRunway(p) && gentle && p.speed < 72) {
      p.airborne = false;
      p.landed = true;
      p.vy = 0;
      p.pitch *= 0.4;
      return 'landed';
    }
    if (gentle && ground > 8 && p.speed < 46) {
      p.airborne = false;
      p.landed = true;
      p.hull = Math.max(0, p.hull - 14);
      return 'rough-landing';
    }
    p.crashed = true;
    p.hull = 0;
    return 'crashed';
  }
  if (!p.airborne) {
    p.y = ground + 2.6;
    p.bank *= 0.8;
    if (input.brake) p.speed = Math.max(0, p.speed - 16 * dt);
  }
  p.y = Math.min(p.y, 900);
  return stalled ? 'stall' : 'flying';
}

export function onRunway(p) {
  return Math.abs(p.x - RUNWAY.x) < RUNWAY.width / 2 + 8 &&
    Math.abs(p.z - RUNWAY.z) < RUNWAY.length / 2 + 30;
}

export function headingDegrees(p) {
  return ((p.heading * 180) / Math.PI % 360 + 360) % 360;
}

export function knots(p) {
  return Math.round(p.speed * 1.94);
}

export function feet(p) {
  return Math.round(p.y * 3.28);
}
