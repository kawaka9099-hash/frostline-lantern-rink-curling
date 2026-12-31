// The AI skip: it calls a shot by simulating draws, guards and take-outs
// on cloned stones and keeping the line that leaves the best house.
import { SHEET } from './config-sheet.js';
import { simulateShot } from './physics-stones.js';
import { scoreEnd, distanceToButton, inHouse } from './scoring-ends.js';

function evaluateHouse(stones, team, stonesLeftForMe, stonesLeftForThem) {
  const result = scoreEnd(stones);
  let value = 0;
  if (result.team === team) value += result.points * 10;
  if (result.team === 1 - team) value -= result.points * 11;
  for (const s of stones) {
    if (s.removed) continue;
    const d = distanceToButton(s);
    if (inHouse(s)) value += (s.team === team ? 1 : -1) * Math.max(0, 7 - d) * 0.55;
    else if (s.x > SHEET.hogX && s.x < SHEET.guardZoneEnd && Math.abs(s.y) < 3.4) {
      value += s.team === team ? 1.5 : -1.2; // a centre guard is an asset
    }
  }
  // With the hammer and stones in hand, a blank or a deuce both beat a steal.
  if (stonesLeftForMe > stonesLeftForThem) value += 0.6;
  return value;
}
function aimAt(x, y, spin, weight) {
  // Allow for curl: start the line to the side the stone will bend away from.
  const bend = spin * (0.055 - Math.max(0, weight - 0.62) * 0.06);
  return Math.atan2(y, x - SHEET.hackX) - bend;
}
export function candidateShots(stones, team) {
  const shots = [];
  const targets = [
    { kind: 'draw', x: SHEET.teeX, y: 0, weight: 0.52 },
    { kind: 'draw', x: SHEET.teeX - 2.2, y: 1.8, weight: 0.49 },
    { kind: 'draw', x: SHEET.teeX + 2.4, y: -1.6, weight: 0.55 },
    { kind: 'draw', x: SHEET.teeX - 3.4, y: -2.6, weight: 0.47 },
    { kind: 'guard', x: 40, y: 0.4, weight: 0.40 },
    { kind: 'guard', x: 42.5, y: -2.2, weight: 0.42 },
  ];
  for (const t of targets) for (const spin of [1, -1]) {
    shots.push({ ...t, spin, angle: aimAt(t.x, t.y, spin, t.weight) });
  }
  for (const foe of stones.filter((s) => !s.removed && s.team !== team && s.x > SHEET.hogX)) {
    for (const spin of [1, -1]) {
      shots.push({ kind: 'takeout', x: foe.x, y: foe.y, weight: 0.84, spin, angle: aimAt(foe.x, foe.y, spin, 0.84) });
      shots.push({ kind: 'hit-and-roll', x: foe.x, y: foe.y, weight: 0.70, spin, angle: aimAt(foe.x, foe.y + spin * 0.7, spin, 0.70) });
    }
  }
  return shots;
}
export function chooseAiShot(state, random) {
  const team = 1;
  const mineLeft = state.stonesLeft[team], theirsLeft = state.stonesLeft[0];
  let best = null;
  for (const shot of candidateShots(state.stones, team)) {
    const sim = simulateShot(state.stones, team, shot.angle, shot.weight, shot.spin);
    let value = evaluateHouse(sim.stones, team, mineLeft, theirsLeft);
    if (shot.kind === 'guard' && state.thrownThisEnd < 4) value += 0.8;
    if (shot.kind === 'takeout') value += 0.4;
    value += (random() - 0.5) * 0.35;
    if (!best || value > best.value) best = { ...shot, value };
  }
  const err = state.difficulty.aiError;
  best.angle += (random() * 2 - 1) * err * 0.55;
  best.weight = Math.max(0.15, Math.min(0.98, best.weight + (random() * 2 - 1) * err));
  best.call = best.kind === 'takeout' ? 'Take-out called!' : best.kind === 'guard'
    ? 'Guard called — protect the house.' : best.kind === 'hit-and-roll'
      ? 'Hit and roll called!' : 'Draw to the button.';
  return best;
}
