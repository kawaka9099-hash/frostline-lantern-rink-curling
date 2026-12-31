// Frostline Lantern Rink Curling — match flow, input and the game loop.
// You skip EMBER against the GLACIER AI over 4, 6 or 8 ends, 8 stones each.
import { SHEET, TEAMS, DIFFICULTIES, SHOT_TYPES, mulberry32 } from './config-sheet.js';
import { launchStone, stepPhysics, anyMoving, simulateShot, cloneStones, restoreStones, stoneSpeed } from './physics-stones.js';
import { scoreEnd, nextHammer, hogLineViolation, protectedGuards, guardWasRemoved, matchWinner } from './scoring-ends.js';
import { chooseAiShot } from './ai-skip.js';
import { drawRink, drawSweepTrail, drawAimPreview, drawStone, drawBroom, fromPx } from './render-ice.js';
import { drawTopBar, drawBottomPanel, drawOverlayPanel, BUTTONS } from './render-hud.js';
import { ensureAudio, setSlideSound, stopSlideSound, clackSound, chimeSound, toggleMute, isMuted } from './audio-rink.js';
import { applyStagedScene, stagedSceneFromHash } from './staged-scenes.js';

const canvas = document.getElementById('rink');
const ctx = canvas.getContext('2d');
const random = mulberry32((Date.now() % 100000) + 7);

export function newMatchState() {
  return {
    phase: 'menu', stones: [], end: 1, totalEnds: 6, hammer: 0, turn: 1,
    totals: [0, 0], endScores: [], stonesLeft: [8, 8], thrownThisEnd: 0,
    aimY: 0, weight: 0.52, spin: 1, shotType: 'draw', sweeping: false,
    activeStone: null, trail: [], message: 'Welcome to the lantern rink!',
    difficulty: DIFFICULTIES[1], lastEnd: null, aiTimer: 0, snapshot: null,
    guardsBefore: [], paused: false, showHelp: false, frozen: false,
  };
}
let state = newMatchState();
const staged = stagedSceneFromHash();
if (staged) { applyStagedScene(state, staged); state.frozen = true; }

export function startMatch(totalEnds, difficulty) {
  state = newMatchState();
  state.totalEnds = totalEnds; state.difficulty = difficulty;
  beginEnd(1, 0);
}
function beginEnd(end, hammer) {
  state.end = end; state.hammer = hammer; state.stones = [];
  state.stonesLeft = [8, 8]; state.thrownThisEnd = 0; state.trail = [];
  state.turn = 1 - hammer; // hammer team throws last
  state.phase = 'aim'; state.activeStone = null;
  state.message = hammer === 0 ? `End ${end}: you hold the hammer 🔨` : `End ${end}: GLACIER holds the hammer`;
  maybeAiTurn();
}
function aimAngle() {
  const bend = state.spin * (0.055 - Math.max(0, state.weight - 0.62) * 0.06);
  return Math.atan2(state.aimY, SHEET.teeX - SHEET.hackX) - bend;
}
export function deliverStone(team, angle, weight, spin) {
  state.snapshot = cloneStones(state.stones);
  state.guardsBefore = protectedGuards(state.stones, team, state.thrownThisEnd)
    .map((g) => ({ id: g.id, x: g.x, y: g.y }));
  const stone = launchStone(team, angle, weight, spin);
  state.stones.push(stone);
  state.activeStone = stone;
  state.stonesLeft[team]--; state.thrownThisEnd++;
  state.phase = 'sliding'; state.trail = [{ x: stone.x, y: stone.y }];
  state.message = team === 0 ? 'Stone away — hold SPACE to SWEEP!' : 'GLACIER stone sliding…';
}
function maybeAiTurn() {
  if (state.phase === 'aim' && state.turn === 1 && !state.frozen) state.aiTimer = 1.1;
}
function finishShot() {
  stopSlideSound(); state.sweeping = false;
  const stone = state.activeStone;
  // Free-guard rule: restore the end and remove the delivered stone.
  if (state.guardsBefore.length && guardWasRemoved(state.guardsBefore, state.stones)) {
    const team = stone.team;
    restoreStones(state.stones, state.snapshot);
    state.message = 'Free-guard rule! Guard restored, stone removed.';
    state.activeStone = null;
    return advanceTurn(team);
  }
  if (stone && hogLineViolation(stone)) {
    stone.removed = true;
    state.message = 'Hogged! The stone never crossed the hog line.';
  } else if (stone && stone.removed) {
    state.message = 'Through the house and out the back.';
  } else {
    const now = scoreEnd(state.stones);
    state.message = now.team === -1 ? 'Blank house so far — first counter wins the end.'
      : `${TEAMS[now.team].name} counting ${now.points} right now.`;
  }
  state.activeStone = null;
  advanceTurn(state.turn);
}
function advanceTurn(justThrew) {
  if (state.thrownThisEnd >= 16) return finishEnd();
  state.turn = 1 - justThrew;
  state.phase = 'aim';
  if (state.turn === 0) state.message += ' Your shot.';
  maybeAiTurn();
}
function finishEnd() {
  const result = scoreEnd(state.stones);
  state.lastEnd = result;
  const row = [0, 0];
  if (result.team >= 0) { row[result.team] = result.points; state.totals[result.team] += result.points; }
  state.endScores[state.end - 1] = row;
  state.phase = state.end >= state.totalEnds ? 'match-over' : 'end-summary';
  chimeSound(result.team === 0);
}
function update(dt) {
  if (state.paused || state.showHelp || state.frozen) return;
  if (state.phase === 'aim' && state.turn === 1 && state.aiTimer > 0) {
    state.aiTimer -= dt;
    if (state.aiTimer <= 0) {
      const shot = chooseAiShot(state, random);
      state.message = `GLACIER skip: ${shot.call}`;
      deliverStone(1, shot.angle, shot.weight, shot.spin);
    }
  }
  if (state.phase === 'sliding') {
    const events = [];
    const steps = Math.max(1, Math.round(dt / (1 / 240)));
    for (let i = 0; i < steps; i++) stepPhysics(state.stones, dt / steps, state.sweeping, events);
    for (const e of events) if (e.type === 'clack') clackSound(e.power);
    const active = state.activeStone;
    if (active && !active.removed) {
      state.trail.push({ x: active.x, y: active.y });
      if (state.trail.length > 90) state.trail.shift();
      setSlideSound(stoneSpeed(active), state.sweeping);
    }
    if (!anyMoving(state.stones)) finishShot();
  }
}
function draw(time) {
  drawRink(ctx, state, time);
  drawSweepTrail(ctx, state.trail);
  if (state.phase === 'aim' && state.turn === 0) {
    const sim = simulateShot(state.stones, 0, aimAngle(), state.weight, state.spin);
    drawAimPreview(ctx, sim.path, sim.shot.removed ? null : sim.shot);
    const ghost = launchStone(0, aimAngle(), state.weight, state.spin);
    drawStone(ctx, ghost, true);
  }
  const counting = new Set(scoreEnd(state.stones).counting.map((s) => s.id));
  for (const s of state.stones) drawStone(ctx, s, counting.has(s.id));
  if (state.phase === 'sliding' && state.sweeping) drawBroom(ctx, state.activeStone, time);
  drawTopBar(ctx, state);
  drawBottomPanel(ctx, state);
  if (state.phase === 'menu') drawMenu();
  if (state.showHelp) drawHelp();
  if (state.paused) drawOverlayPanel(ctx, 'PAUSED', ['## Take a breath by the lanterns.', 'The ice will keep.'], 'Press P or click PAUSE to resume');
  if (state.phase === 'end-summary') drawEndSummary(false);
  if (state.phase === 'match-over') drawEndSummary(true);
}
function drawMenu() {
  drawOverlayPanel(ctx, '❄ FROSTLINE CURLING', [
    '## EMBER (you) vs GLACIER (AI skip)',
    'Draw to the button, guard your counters,',
    'or call the take-out and clear the house.',
    'Sweeping bends the line and adds length.',
    'The hammer — last stone — is gold.',
    '',
    '## Click a match:  [4 ENDS]  [6 ENDS]  [8 ENDS]',
    'Difficulty keys: 1 Club · 2 Pro · 3 Champion',
    `Now: ${state.difficulty.label}`,
  ], 'Mouse aim · W/S weight · A/D curl · SPACE deliver + sweep · H help');
}
function drawHelp() {
  drawOverlayPanel(ctx, 'HOW TO PLAY', [
    '## Aim, weight, curl — then sweep!',
    'Mouse moves the aim; the dotted line shows curl.',
    'W/S or wheel: weight. A/D: curl left or right.',
    'DRAW / GUARD / TAKE-OUT set a starting weight.',
    'SPACE or DELIVER throws. Hold SPACE while sliding',
    'to sweep: the stone runs farther and straighter.',
    'Stones must cross the hog line or they are removed.',
    'Free-guard rule: before stone 5, guards in front of',
    'the house cannot be removed — the end is restored.',
    'Closest stone scores; hammer passes to the team',
    'that did not score. Blank end keeps the hammer.',
  ], 'Press H to close · P pause · M sound · R restart');
}
function drawEndSummary(matchOver) {
  const r = state.lastEnd || { team: -1, points: 0 };
  const headline = r.team === -1 ? 'Blank end — no score'
    : `${TEAMS[r.team].name} scores ${r.points}!`;
  const lines = [`## ${headline}`, `EMBER ${state.totals[0]} — ${state.totals[1]} GLACIER`, ''];
  state.endScores.forEach((row, i) => lines.push(`End ${i + 1}:   EMBER ${row[0]}   ·   GLACIER ${row[1]}`));
  if (matchOver) {
    const w = matchWinner(state.totals);
    lines.push('', w === -1 ? '## A tied match — honours even!' : `## ${TEAMS[w].name} wins the match! 🏆`);
  } else {
    lines.push('', `Hammer next end: ${TEAMS[nextHammer(r, state.hammer)].name} 🔨`);
  }
  drawOverlayPanel(ctx, matchOver ? 'MATCH SUMMARY' : `END ${state.end} SUMMARY`, lines,
    matchOver ? 'Click or press R for a new match' : 'Click or press SPACE for the next end');
}
// ---- input ----
function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return { x: (event.clientX - rect.left) * (1280 / rect.width), y: (event.clientY - rect.top) * (720 / rect.height) };
}
canvas.addEventListener('mousemove', (event) => {
  const p = canvasPoint(event), logical = fromPx(p.x, p.y);
  if (state.phase === 'aim' && state.turn === 0) state.aimY = Math.max(-8.5, Math.min(8.5, logical.y));
});
canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  state.weight = Math.max(0.05, Math.min(1, state.weight - Math.sign(event.deltaY) * 0.02));
}, { passive: false });
canvas.addEventListener('mousedown', (event) => {
  ensureAudio();
  const p = canvasPoint(event);
  if (state.phase === 'sliding') { state.sweeping = true; return; }
  if (state.phase === 'menu') {
    if (p.y > 430 && p.y < 490) {
      const ends = p.x < 520 ? 4 : p.x < 760 ? 6 : 8;
      startMatch(ends, state.difficulty);
    }
    return;
  }
  if (state.phase === 'end-summary') { beginEnd(state.end + 1, nextHammer(state.lastEnd, state.hammer)); return; }
  if (state.phase === 'match-over') { state = newMatchState(); return; }
  for (const b of BUTTONS) {
    if (p.x < b.x || p.x > b.x + b.w || p.y < b.y || p.y > b.y + b.h) continue;
    if (b.id === 'help') state.showHelp = !state.showHelp;
    else if (b.id === 'pause') state.paused = !state.paused;
    else if (b.id === 'curl') state.spin *= -1;
    else if (b.id === 'deliver') { if (state.phase === 'aim' && state.turn === 0) deliverStone(0, aimAngle(), state.weight, state.spin); }
    else {
      const shot = SHOT_TYPES.find((s) => s.id === b.id);
      if (shot) { state.shotType = shot.id; state.weight = shot.weight; state.message = shot.hint; }
    }
  }
});
window.addEventListener('mouseup', () => { if (state.phase === 'sliding') state.sweeping = false; });
window.addEventListener('keydown', (event) => {
  ensureAudio();
  const key = event.key.toLowerCase();
  if (key === 'h') state.showHelp = !state.showHelp;
  if (key === 'p') state.paused = !state.paused;
  if (key === 'm') state.message = toggleMute() ? 'Sound off.' : 'Sound on.';
  if (key === 'r') { const d = state.difficulty; state = newMatchState(); state.difficulty = d; }
  if (state.phase === 'menu' && ['1', '2', '3'].includes(key)) state.difficulty = DIFFICULTIES[Number(key) - 1];
  if (key === 'w' || key === 'arrowup') state.weight = Math.min(1, state.weight + 0.02);
  if (key === 's' || key === 'arrowdown') state.weight = Math.max(0.05, state.weight - 0.02);
  if (key === 'a' || key === 'arrowleft') { state.spin = -1; state.aimY -= 0.15; }
  if (key === 'd' || key === 'arrowright') { state.spin = 1; state.aimY += 0.15; }
  if (key === ' ') {
    event.preventDefault();
    if (state.phase === 'aim' && state.turn === 0) deliverStone(0, aimAngle(), state.weight, state.spin);
    else if (state.phase === 'sliding') state.sweeping = true;
    else if (state.phase === 'end-summary') beginEnd(state.end + 1, nextHammer(state.lastEnd, state.hammer));
  }
});
window.addEventListener('keyup', (event) => { if (event.key === ' ') state.sweeping = false; });
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  update(dt); draw(now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__frostline = { get state() { return state; }, startMatch, deliverStone };
