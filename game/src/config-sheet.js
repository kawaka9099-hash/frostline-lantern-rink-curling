// Frostline Lantern Rink — sheet geometry, teams and shot weights.
export const SHEET = {
  length: 64, halfWidth: 10, hackX: 4, hogX: 14, teeX: 50, backX: 58,
  houseRadius: 6.4, stoneRadius: 0.92, guardZoneEnd: 43.6,
};
export const TEAMS = [
  { id: 'ember', name: 'EMBER', short: 'EMB', color: '#e8452c', dark: '#8f1d10', light: '#ffb199', skip: 'You' },
  { id: 'glacier', name: 'GLACIER', short: 'GLA', color: '#1287a8', dark: '#084a63', light: '#a8e6f5', skip: 'Rink AI' },
];
export const DIFFICULTIES = [
  { id: 'club', name: 'Club', aiError: 0.052, label: 'Club — friendly AI' },
  { id: 'pro', name: 'Pro', aiError: 0.026, label: 'Pro — sharp AI' },
  { id: 'champion', name: 'Champion', aiError: 0.011, label: 'Champion — ruthless AI' },
];
export const SHOT_TYPES = [
  { id: 'draw', name: 'DRAW', weight: 0.52, hint: 'Slide into the house and stop near the button.' },
  { id: 'guard', name: 'GUARD', weight: 0.40, hint: 'Stop short of the house to protect a stone.' },
  { id: 'takeout', name: 'TAKE-OUT', weight: 0.82, hint: 'Hit weight: remove an opposing stone.' },
];
// Weight 0..1 maps to launch speed; draw weight is calibrated in physics tests.
export function launchSpeed(weight) { return 14 + weight * 27; }
export function weightLabel(weight) {
  if (weight < 0.34) return 'Guard weight';
  if (weight < 0.62) return 'Draw weight';
  if (weight < 0.78) return 'Firm draw';
  return 'Take-out weight';
}
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
