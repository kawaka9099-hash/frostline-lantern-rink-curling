// End scoring, hammer passing and the free-guard rule.
import { SHEET } from './config-sheet.js';

export function distanceToButton(s) { return Math.hypot(s.x - SHEET.teeX, s.y); }
export function inHouse(s) { return !s.removed && distanceToButton(s) <= SHEET.houseRadius + SHEET.stoneRadius; }
export function inFreeGuardZone(s) {
  return !s.removed && s.x > SHEET.hogX && s.x < SHEET.guardZoneEnd && Math.abs(s.y) < SHEET.houseRadius;
}
// Only the team with the closest stone scores: one point per stone that
// beats every opposing stone. A blank end (nobody in the house) scores 0.
export function scoreEnd(stones) {
  const counting = stones.filter(inHouse).sort((a, b) => distanceToButton(a) - distanceToButton(b));
  if (!counting.length) return { team: -1, points: 0, counting: [] };
  const winner = counting[0].team;
  const bestOther = counting.find((s) => s.team !== winner);
  const limit = bestOther ? distanceToButton(bestOther) : Infinity;
  const scorers = counting.filter((s) => s.team === winner && distanceToButton(s) < limit);
  return { team: winner, points: scorers.length, counting: scorers };
}
// The team that scores gives up the hammer; a blank end keeps it where it is.
export function nextHammer(result, hammer) {
  if (result.team === -1) return hammer;
  return 1 - result.team;
}
export function hogLineViolation(stone) {
  return !stone.removed && stone.x <= SHEET.hogX + SHEET.stoneRadius;
}
// Free-guard rule, simplified and stated in Help: before the fifth stone of
// an end, a guard in the zone may not be removed by the opponent. If it is,
// the end is restored and the delivered stone is taken off.
export function protectedGuards(stones, deliveredTeam, stonesThrownThisEnd) {
  if (stonesThrownThisEnd >= 4) return [];
  return stones.filter((s) => s.team !== deliveredTeam && inFreeGuardZone(s));
}
export function guardWasRemoved(before, afterStones) {
  return before.some((g) => {
    const now = afterStones.find((s) => s.id === g.id);
    return !now || now.removed || Math.hypot(now.x - g.x, now.y - g.y) > 0.05;
  });
}
export function matchWinner(totals) {
  if (totals[0] === totals[1]) return -1;
  return totals[0] > totals[1] ? 0 : 1;
}
