// Deterministic staged states for screenshots: #cover #aim #sweep #summary.
// Each is a real position the game itself renders; nothing is composited.
import { makeStone } from './physics-stones.js';

function stone(team, x, y, spin = 1) { const s = makeStone(team, x, y, 0, 0, spin); s.id = team * 100 + x * 3 + y; return s; }
export function houseBattleStones() {
  return [
    stone(0, 49.2, 0.7), stone(1, 50.9, -1.1, -1), stone(0, 51.8, 2.3),
    stone(1, 47.6, 2.9, -1), stone(0, 48.1, -3.1), stone(1, 53.4, 0.9, -1),
    stone(0, 45.2, -0.6), stone(1, 43.8, 1.7, -1), stone(0, 40.5, 0.3),
    stone(1, 38.2, -1.4, -1),
  ];
}
export function applyStagedScene(state, name) {
  state.end = 4; state.totalEnds = 6; state.hammer = 0;
  state.totals = [4, 3]; state.endScores = [[2, 0], [0, 2], [2, 1]];
  state.stonesLeft = [3, 3]; state.thrownThisEnd = 10; state.turn = 0;
  state.stones = houseBattleStones();
  state.phase = 'aim'; state.shotType = 'draw'; state.weight = 0.52; state.spin = 1;
  state.aimY = 0.4; state.message = 'Your shot — draw around the guard!';
  if (name === 'cover' || name === 'sweep') {
    const sliding = stone(0, 33.5, -1.9);
    sliding.vx = 13; sliding.vy = 1.2; sliding.moving = true; sliding.delivered = true;
    state.stones.push(sliding);
    state.activeStone = sliding; state.phase = 'sliding'; state.sweeping = true;
    state.trail = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      state.trail.push({ x: 16 + t * 17.5, y: -3.4 + Math.sin(t * 2.2) * 0.9 + t * 1.5 });
    }
    state.message = 'SWEEP! Hold SPACE to straighten it';
    state.stonesLeft = [2, 3];
  }
  if (name === 'sweep') {
    state.activeStone.x = 44.2; state.activeStone.y = -2.7;
    state.trail = [];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      state.trail.push({ x: 18 + t * 26.2, y: -4.6 + Math.sin(t * 2.4) * 0.8 + t * 1.9 });
    }
    state.message = 'Sweeping into the house — hold SPACE!';
  }
  if (name === 'aim') {
    state.stones = state.stones.filter((s) => s.x > 44);
    state.aimY = 0.4;
    state.message = 'Aim: dotted line shows the curl path';
  }
  if (name === 'summary') {
    state.phase = 'match-over';
    state.endScores = [[2, 0], [0, 2], [1, 1], [0, 1], [1, 0], [1, 0]];
    state.totals = [5, 4]; state.end = 6; state.hammer = 1;
    state.lastEnd = { team: 0, points: 1 };
    state.message = 'End 6 complete';
  }
  return state;
}
export function stagedSceneFromHash() {
  const name = (location.hash || '').replace('#', '');
  return ['cover', 'aim', 'sweep', 'summary'].includes(name) ? name : null;
}
