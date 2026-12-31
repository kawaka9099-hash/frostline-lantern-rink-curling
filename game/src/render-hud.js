// Scoreboard in the sport's spirit, shot controls and overlay panels.
import { TEAMS, SHOT_TYPES, weightLabel } from './config-sheet.js';
import { roundRect, label } from './render-ice.js';

export const BUTTONS = [
  { id: 'draw', x: 486, y: 592, w: 118, h: 44, text: 'DRAW' },
  { id: 'guard', x: 612, y: 592, w: 118, h: 44, text: 'GUARD' },
  { id: 'takeout', x: 738, y: 592, w: 138, h: 44, text: 'TAKE-OUT' },
  { id: 'curl', x: 884, y: 592, w: 150, h: 44, text: 'CURL' },
  { id: 'deliver', x: 1042, y: 584, w: 202, h: 60, text: 'DELIVER ▶' },
  { id: 'help', x: 1042, y: 512, w: 96, h: 40, text: 'HELP' },
  { id: 'pause', x: 1148, y: 512, w: 96, h: 40, text: 'PAUSE' },
];
export function drawTopBar(ctx, state) {
  roundRect(ctx, 14, 10, 1252, 62, 14, '#0d2b3d');
  label(ctx, '❄ FROSTLINE CURLING', 34, 42, '#ffffff', 30);
  const hammer = TEAMS[state.hammer];
  const right = `END ${state.end}/${state.totalEnds}  🔨 HAMMER: ${hammer.name}  EMBER ${state.totals[0]} — ${state.totals[1]} GLACIER`;
  label(ctx, right, 1246, 42, '#ffcf3f', 24, 'right');
}
export function drawBottomPanel(ctx, state) {
  roundRect(ctx, 14, 500, 1252, 206, 16, '#0d2b3d');
  drawScoreboard(ctx, state);
  drawShotControls(ctx, state);
  drawButtons(ctx, state);
}
function drawScoreboard(ctx, state) {
  label(ctx, 'SCOREBOARD', 36, 528, '#9fd8ef', 20);
  const cols = state.totalEnds, cw = Math.min(44, 300 / cols), x0 = 118, y0 = 548;
  label(ctx, 'END', 36, y0 + 16, '#ffffff', 17);
  for (let i = 0; i < cols; i++) {
    const x = x0 + i * cw;
    roundRect(ctx, x, y0, cw - 4, 32, 6, i + 1 === state.end ? '#ffcf3f' : '#17455e');
    label(ctx, String(i + 1), x + (cw - 4) / 2, y0 + 17, i + 1 === state.end ? '#332200' : '#ffffff', 19, 'center');
  }
  TEAMS.forEach((team, t) => {
    const y = y0 + 40 + t * 40;
    ctx.fillStyle = team.color; ctx.beginPath(); ctx.arc(48, y + 16, 13, 0, 7); ctx.fill();
    label(ctx, team.short + (state.hammer === t ? ' 🔨' : ''), 66, y + 17, '#ffffff', 17);
    for (let i = 0; i < cols; i++) {
      const x = x0 + i * cw, v = state.endScores[i] ? state.endScores[i][t] : null;
      roundRect(ctx, x, y, cw - 4, 32, 6, '#102f42');
      label(ctx, v === null || v === undefined ? '·' : String(v), x + (cw - 4) / 2, y + 17, '#ffffff', 20, 'center');
    }
    const tx = x0 + cols * cw + 8;
    roundRect(ctx, tx, y, 52, 32, 6, team.color);
    label(ctx, String(state.totals[t]), tx + 26, y + 17, '#ffffff', 24, 'center');
  });
  // Stones still in hand, as coloured dots.
  TEAMS.forEach((team, t) => {
    const y = 664 + t * 24;
    label(ctx, `${team.name} left:`, 36, y, team.light, 16);
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i < state.stonesLeft[t] ? team.color : '#2a4a5e';
      ctx.beginPath(); ctx.arc(150 + i * 18, y, 7, 0, 7); ctx.fill();
    }
  });
}
function drawShotControls(ctx, state) {
  const turnTeam = TEAMS[state.turn];
  label(ctx, state.message, 486, 528, '#ffffff', 21);
  label(ctx, `Turn: ${turnTeam.name}${state.turn === 0 ? ' (you)' : ' (AI)'} · Stone ${state.thrownThisEnd + 1} of 16`, 486, 556, turnTeam.light, 19);
  // Weight meter with named zones, so weight matches the shot called.
  label(ctx, `WEIGHT ${Math.round(state.weight * 100)}% — ${weightLabel(state.weight)}`, 486, 652, '#ffcf3f', 19);
  roundRect(ctx, 486, 664, 548, 20, 9, '#17455e');
  const grad = ctx.createLinearGradient(486, 0, 1034, 0);
  grad.addColorStop(0, '#3fa7c9'); grad.addColorStop(0.55, '#7ed957'); grad.addColorStop(1, '#e8452c');
  roundRect(ctx, 486, 664, 548 * state.weight, 20, 9, grad);
  for (const [at, text] of [[0.40, 'GUARD'], [0.52, 'DRAW'], [0.84, 'HIT']]) {
    const x = 486 + 548 * at;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, 660); ctx.lineTo(x, 688); ctx.stroke();
    label(ctx, text, x, 698, '#cfeaf5', 13, 'center');
  }
}
function drawButtons(ctx, state) {
  for (const b of BUTTONS) {
    let text = b.text, active = false;
    if (b.id === 'curl') text = state.spin > 0 ? 'CURL ↷ RIGHT' : 'CURL ↶ LEFT';
    if (SHOT_TYPES.some((s) => s.id === b.id)) active = state.shotType === b.id;
    const isDeliver = b.id === 'deliver';
    const enabled = state.phase === 'aim' && state.turn === 0 || b.id === 'help' || b.id === 'pause';
    roundRect(ctx, b.x, b.y, b.w, b.h, 11, isDeliver ? '#e8452c' : active ? '#ffcf3f' : '#17455e');
    label(ctx, text, b.x + b.w / 2, b.y + b.h / 2 + 1,
      isDeliver ? '#ffffff' : active ? '#332200' : enabled ? '#ffffff' : '#7d99a8',
      isDeliver ? 27 : 19, 'center');
  }
  label(ctx, 'Mouse aim · W/S · A/D', 1042, 664, '#9fd8ef', 15);
  label(ctx, 'SPACE: deliver + sweep', 1042, 690, '#9fd8ef', 15);
}
export function drawOverlayPanel(ctx, title, lines, footer) {
  ctx.fillStyle = 'rgba(4,18,28,0.72)'; ctx.fillRect(0, 0, 1280, 720);
  roundRect(ctx, 290, 96, 700, 528, 22, '#0d2b3d');
  ctx.strokeStyle = '#ffcf3f'; ctx.lineWidth = 4;
  ctx.strokeRect(296, 102, 688, 516);
  label(ctx, title, 640, 152, '#ffcf3f', 40, 'center');
  lines.forEach((line, i) => {
    const big = line.startsWith('## ');
    label(ctx, big ? line.slice(3) : line, 640, 198 + i * 34, big ? '#ffffff' : '#d9f1fa', big ? 27 : 22, 'center', big ? 800 : 600);
  });
  if (footer) label(ctx, footer, 640, 592, '#9fd8ef', 20, 'center');
}
