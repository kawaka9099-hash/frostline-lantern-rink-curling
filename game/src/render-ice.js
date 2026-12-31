// Drawing the lantern rink: pebbled ice, painted house, shaded stones,
// broom and sweep trail. Pure canvas, no images.
import { SHEET, TEAMS, mulberry32 } from './config-sheet.js';

export const VIEW = { x: 28, y: 92, w: 1224, h: 392 };
export function toPx(x, y) {
  return { x: VIEW.x + (x / SHEET.length) * VIEW.w, y: VIEW.y + ((y + SHEET.halfWidth) / (SHEET.halfWidth * 2)) * VIEW.h };
}
export function fromPx(px, py) {
  return { x: ((px - VIEW.x) / VIEW.w) * SHEET.length, y: ((py - VIEW.y) / VIEW.h) * SHEET.halfWidth * 2 - SHEET.halfWidth };
}
const pebbles = (() => {
  const rand = mulberry32(20261231), dots = [];
  for (let i = 0; i < 2600; i++) dots.push({ x: rand(), y: rand(), r: 0.6 + rand() * 1.5, a: 0.05 + rand() * 0.13 });
  return dots;
})();
export function drawRink(ctx, state, time) {
  // Hall backdrop and wooden boards.
  const bg = ctx.createLinearGradient(0, 0, 0, 720);
  bg.addColorStop(0, '#10222e'); bg.addColorStop(1, '#07131c');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 1280, 720);
  roundRect(ctx, VIEW.x - 14, VIEW.y - 14, VIEW.w + 28, VIEW.h + 28, 18, '#5a3a22');
  roundRect(ctx, VIEW.x - 8, VIEW.y - 8, VIEW.w + 16, VIEW.h + 16, 14, '#7a5230');
  // Ice sheet with a cold centre glow.
  const ice = ctx.createLinearGradient(VIEW.x, VIEW.y, VIEW.x + VIEW.w, VIEW.y + VIEW.h);
  ice.addColorStop(0, '#dceef5'); ice.addColorStop(0.55, '#f4fbfe'); ice.addColorStop(1, '#cfe6f2');
  roundRect(ctx, VIEW.x, VIEW.y, VIEW.w, VIEW.h, 10, ice);
  ctx.save(); roundRectPath(ctx, VIEW.x, VIEW.y, VIEW.w, VIEW.h, 10); ctx.clip();
  for (const p of pebbles) {
    ctx.fillStyle = `rgba(90,140,170,${p.a})`;
    ctx.beginPath(); ctx.arc(VIEW.x + p.x * VIEW.w, VIEW.y + p.y * VIEW.h, p.r, 0, 7); ctx.fill();
  }
  // Skate-scuff arcs for character.
  ctx.strokeStyle = 'rgba(120,170,200,0.16)'; ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    ctx.beginPath();
    ctx.arc(VIEW.x + 90 + i * 82, VIEW.y + 60 + (i % 5) * 68, 34 + (i % 3) * 16, 0.4, 2.4); ctx.stroke();
  }
  drawSheetLines(ctx);
  drawHouse(ctx);
  ctx.restore();
  drawLanterns(ctx, time);
}
function drawSheetLines(ctx) {
  const line = (x, color, width, dash = []) => {
    const p = toPx(x, 0); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash);
    ctx.beginPath(); ctx.moveTo(p.x, VIEW.y + 6); ctx.lineTo(p.x, VIEW.y + VIEW.h - 6); ctx.stroke(); ctx.setLineDash([]);
  };
  line(SHEET.hogX, '#d63a2a', 7);                 // hog line
  line(SHEET.backX, '#33566b', 4);                // back line
  line(SHEET.teeX, 'rgba(51,86,107,0.55)', 3);    // tee line
  const c = toPx(0, 0);
  ctx.strokeStyle = 'rgba(51,86,107,0.4)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(VIEW.x + 8, c.y); ctx.lineTo(VIEW.x + VIEW.w - 8, c.y); ctx.stroke();
  // Hack: two rubber footholds.
  const hack = toPx(SHEET.hackX, 0);
  ctx.fillStyle = '#22303a';
  roundRect(ctx, hack.x - 16, hack.y - 34, 12, 24, 4, '#22303a');
  roundRect(ctx, hack.x - 16, hack.y + 10, 12, 24, 4, '#22303a');
  label(ctx, 'HOG LINE', toPx(SHEET.hogX, 0).x, VIEW.y + 24, '#b02a1c', 17, 'center');
  label(ctx, 'HACK', hack.x, VIEW.y + VIEW.h - 16, '#33566b', 16, 'center');
  label(ctx, 'BACK LINE', toPx(SHEET.backX, 0).x, VIEW.y + 24, '#33566b', 16, 'center');
}
function drawHouse(ctx) {
  const c = toPx(SHEET.teeX, 0);
  const scale = VIEW.w / SHEET.length;
  const rings = [
    [SHEET.houseRadius, '#1d6fb8'], [SHEET.houseRadius * 0.66, '#ffffff'],
    [SHEET.houseRadius * 0.40, '#d63a2a'], [SHEET.houseRadius * 0.16, '#ffffff'],
  ];
  for (const [r, color] of rings) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(c.x, c.y, r * scale, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(20,50,70,0.35)'; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.fillStyle = '#123a52'; ctx.beginPath(); ctx.arc(c.x, c.y, 5, 0, 7); ctx.fill();
  label(ctx, 'THE HOUSE', c.x, c.y - SHEET.houseRadius * scale - 12, '#17557f', 19, 'center');
}
export function drawSweepTrail(ctx, trail) {
  if (!trail || trail.length < 2) return;
  const pts = trail.map((p) => toPx(p.x, p.y));
  const strokePath = (dy, width, style) => {
    ctx.strokeStyle = style; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y + dy);
    for (const p of pts.slice(1)) ctx.lineTo(p.x, p.y + dy);
    ctx.stroke();
  };
  strokePath(0, 34, 'rgba(80,165,205,0.28)');   // polished ice ribbon
  strokePath(0, 24, 'rgba(255,255,255,0.75)');  // bright swept centre
  strokePath(-11, 4, 'rgba(70,150,190,0.35)'); // broom edge marks
  strokePath(11, 4, 'rgba(70,150,190,0.35)');
}
export function drawAimPreview(ctx, path, endpoint) {
  if (!path || path.length < 2) return;
  ctx.fillStyle = 'rgba(230,90,40,0.9)';
  for (let i = 2; i < path.length; i += 2) {
    const p = toPx(path[i].x, path[i].y);
    ctx.beginPath(); ctx.arc(p.x, p.y, 4.2, 0, 7); ctx.fill();
  }
  if (endpoint) {
    const p = toPx(endpoint.x, endpoint.y);
    ctx.strokeStyle = '#e65a28'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(p.x, p.y, 21, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(p.x - 28, p.y); ctx.lineTo(p.x + 28, p.y);
    ctx.moveTo(p.x, p.y - 28); ctx.lineTo(p.x, p.y + 28); ctx.stroke();
  }
}
export function drawStone(ctx, stone, highlight) {
  if (stone.removed) return;
  const p = toPx(stone.x, stone.y);
  const r = SHEET.stoneRadius * (VIEW.w / SHEET.length);
  const team = TEAMS[stone.team];
  ctx.fillStyle = 'rgba(20,45,65,0.30)';
  ctx.beginPath(); ctx.ellipse(p.x + 4, p.y + 7, r, r * 0.82, 0, 0, 7); ctx.fill();
  const granite = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.4, r * 0.15, p.x, p.y, r);
  granite.addColorStop(0, '#fdfdfd'); granite.addColorStop(0.55, '#c9d2d8'); granite.addColorStop(1, '#7e8b94');
  ctx.fillStyle = granite; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill();
  ctx.strokeStyle = '#54636d'; ctx.lineWidth = 2; ctx.stroke();
  // Coloured running band and gooseneck handle, turned by the spin.
  ctx.strokeStyle = team.color; ctx.lineWidth = r * 0.34;
  ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.68, 0, 7); ctx.stroke();
  const a = stone.spin > 0 ? -0.6 : 0.6;
  ctx.strokeStyle = team.dark; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(p.x - Math.cos(a) * r * 0.45, p.y - Math.sin(a) * r * 0.45);
  ctx.quadraticCurveTo(p.x, p.y - r * 0.55, p.x + Math.cos(a) * r * 0.55, p.y + Math.sin(a) * r * 0.55); ctx.stroke();
  ctx.fillStyle = team.color; ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.20, 0, 7); ctx.fill();
  if (highlight) {
    ctx.strokeStyle = '#ffcf3f'; ctx.lineWidth = 4; ctx.setLineDash([7, 6]);
    ctx.beginPath(); ctx.arc(p.x, p.y, r + 7, 0, 7); ctx.stroke(); ctx.setLineDash([]);
  }
}
export function drawBroom(ctx, stone, time) {
  if (!stone || stone.removed) return;
  const p = toPx(stone.x, stone.y);
  const wiggle = Math.sin(time * 22) * 9;
  const bx = p.x + 34, by = p.y + wiggle;
  ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(bx + 58, by - 62); ctx.lineTo(bx, by); ctx.stroke();
  ctx.save(); ctx.translate(bx, by); ctx.rotate(0.5);
  roundRect(ctx, -30, -11, 60, 22, 7, '#f2b134');
  ctx.strokeStyle = '#b97e14'; ctx.lineWidth = 3;
  for (let i = -24; i <= 24; i += 8) { ctx.beginPath(); ctx.moveTo(i, 8); ctx.lineTo(i - 4, 20); ctx.stroke(); }
  ctx.restore();
  label(ctx, 'SWEEP!', bx + 8, by - 44, '#b02a1c', 26, 'center');
}
function drawLanterns(ctx, time) {
  for (let i = 0; i < 9; i++) {
    const x = 90 + i * 138, glow = 0.75 + Math.sin(time * 2 + i) * 0.15;
    for (const y of [VIEW.y - 7, VIEW.y + VIEW.h + 7]) {
      const g = ctx.createRadialGradient(x, y, 2, x, y, 30);
      g.addColorStop(0, `rgba(255,190,80,${0.75 * glow})`); g.addColorStop(1, 'rgba(255,190,80,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 30, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffb84d'; roundRect(ctx, x - 8, y - 10, 16, 20, 6, '#ffb84d');
      ctx.fillStyle = '#7a3b12'; ctx.fillRect(x - 9, y - 13, 18, 4); ctx.fillRect(x - 9, y + 9, 18, 4);
    }
  }
}
export function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
export function roundRect(ctx, x, y, w, h, r, fill) { roundRectPath(ctx, x, y, w, h, r); ctx.fillStyle = fill; ctx.fill(); }
export function label(ctx, text, x, y, color, size, align = 'left', weight = 800) {
  ctx.fillStyle = color; ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y);
}
