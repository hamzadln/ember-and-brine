// The heads-up display: the health bars, the guard meters, the round clock, the round pips, the
// move tables with the reach and the recovery of every move, and the cards that announce a round
// or a winner.

import { FIELD, FONT, GUARD_MAX, HEALTH_MAX, HUD_TOP, PALETTE } from './config.js';
import { MOVE_ORDER } from './moves.js';
import { PHASE } from './match.js';

/** Draw the whole HUD. */
export function drawHud(ctx, match, time) {
  drawHealthBars(ctx, match);
  drawClock(ctx, match);
  drawMoveTables(ctx, match);
  if (match.phase === PHASE.ROUND_END) drawRoundCard(ctx, match);
  if (match.phase === PHASE.MATCH_END) drawWinnerCard(ctx, match, time);
}

/** The two health bars, each with its guard meter under it. */
function drawHealthBars(ctx, match) {
  for (const [index, fighter] of match.fighters.entries()) {
    const right = index === 1;
    const width = 470;
    const x = right ? FIELD.width - 28 - width : 28;
    const y = 30;
    const ratio = Math.max(0, fighter.hp / HEALTH_MAX);
    const guardRatio = Math.max(0, fighter.guard / GUARD_MAX);

    ctx.save();
    ctx.textAlign = right ? 'right' : 'left';
    ctx.fillStyle = fighter.data.colours.body;
    ctx.font = `800 26px ${FONT}`;
    ctx.fillText(fighter.data.name, right ? x + width : x, 22);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `500 13px ${FONT}`;
    ctx.fillText(fighter.data.title, right ? x + width : x, 40);
    ctx.restore();

    ctx.fillStyle = PALETTE.healthBack;
    ctx.beginPath();
    ctx.roundRect(x, y + 26, width, 20, 5);
    ctx.fill();

    const fillWidth = width * ratio;
    const gradient = ctx.createLinearGradient(x, 0, x + width, 0);
    const low = ratio < 0.3;
    gradient.addColorStop(0, low ? PALETTE.healthLow : fighter.data.colours.body);
    gradient.addColorStop(1, low ? '#ff9a6b' : fighter.data.colours.core);
    ctx.fillStyle = gradient;
    ctx.beginPath();
    if (right) ctx.roundRect(x + width - fillWidth, y + 26, fillWidth, 20, 5);
    else ctx.roundRect(x, y + 26, fillWidth, 20, 5);
    ctx.fill();

    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath();
    ctx.roundRect(x, y + 50, width, 6, 3);
    ctx.fill();
    ctx.fillStyle = PALETTE.guard;
    ctx.beginPath();
    if (right) ctx.roundRect(x + width - width * guardRatio, y + 50, width * guardRatio, 6, 3);
    else ctx.roundRect(x, y + 50, width * guardRatio, 6, 3);
    ctx.fill();

    ctx.save();
    ctx.textAlign = right ? 'right' : 'left';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 12px ${FONT}`;
    ctx.fillText(`${Math.round(fighter.hp)} / ${HEALTH_MAX}`, right ? x + width : x, y + 72);
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`GUARD ${Math.round(fighter.guard)}`, right ? x + width - 74 : x + 74, y + 72);
    ctx.restore();
  }
}

/** The round clock and the round pips in the middle. */
function drawClock(ctx, match) {
  const centre = FIELD.width / 2;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.panel;
  ctx.beginPath();
  ctx.roundRect(centre - 74, 8, 148, 86, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1;
  ctx.stroke();

  const seconds = Math.ceil(match.timeLeft);
  const urgent = seconds <= 10 && match.phase === PHASE.FIGHT;
  ctx.fillStyle = urgent ? PALETTE.healthLow : PALETTE.text;
  ctx.font = `800 ${urgent ? 52 : 46}px ${FONT}`;
  ctx.fillText(String(seconds), centre, 58);

  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 11px ${FONT}`;
  ctx.fillText('SECONDS', centre, 74);

  for (const fighter of match.fighters) {
    const wins = match.wins[fighter.key];
    for (let i = 0; i < 2; i += 1) {
      const pipX = centre - 14 + i * 16;
      ctx.fillStyle = i < wins ? fighter.data.colours.body : 'rgba(255,255,255,0.16)';
      ctx.beginPath();
      ctx.arc(pipX, 88, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** The move table of each fighter: every move, how far it reaches, and what it costs. */
function drawMoveTables(ctx, match) {
  const panelWidth = 596;
  const panelHeight = 140;
  for (const [index, fighter] of match.fighters.entries()) {
    const right = index === 1;
    const x = right ? FIELD.width - 28 - panelWidth : 28;
    ctx.save();
    ctx.fillStyle = PALETTE.panel;
    ctx.beginPath();
    ctx.roundRect(x, HUD_TOP, panelWidth, panelHeight, 8);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    ctx.stroke();

    const inner = right ? x + panelWidth - 16 : x + 16;
    ctx.textAlign = right ? 'right' : 'left';
    ctx.fillStyle = fighter.data.colours.body;
    ctx.font = `800 15px ${FONT}`;
    ctx.fillText(`${fighter.data.name}'S MOVES`, inner, HUD_TOP + 21);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `500 12px ${FONT}`;
    ctx.fillText(fighter.data.blurb, inner, HUD_TOP + 39);

    let y = HUD_TOP + 56;
    for (const id of MOVE_ORDER) {
      const chosen = fighter.data.moves[id];
      const nameX = right ? inner : x + 16;
      const barX = x + 16;

      ctx.textAlign = right ? 'right' : 'left';
      ctx.fillStyle = PALETTE.text;
      ctx.font = `600 13px ${FONT}`;
      ctx.fillText(chosen.name, nameX, y);
      ctx.textAlign = 'left';

      // The reach of the move, drawn as a bar the length of the longest swing.
      const barWidth = 96;
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath();
      ctx.roundRect(barX, y + 5, barWidth, 8, 4);
      ctx.fill();
      const share = Math.min(1, chosen.reach / 190);
      ctx.fillStyle = fighter.data.colours.body;
      ctx.beginPath();
      ctx.roundRect(barX, y + 5, barWidth * share, 8, 4);
      ctx.fill();

      ctx.textAlign = right ? 'right' : 'left';
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `500 11px ${FONT}`;
      const numbers = `${chosen.reach}px reach  \u00b7  ${chosen.startup}f start  \u00b7  ${chosen.recovery}f recover  \u00b7  ${chosen.damage} dmg`;
      ctx.fillText(numbers, right ? x + panelWidth - 16 : x + 124, y + 14);
      y += 26;
    }

    ctx.textAlign = right ? 'right' : 'left';
    ctx.fillStyle = 'rgba(139,151,168,0.78)';
    ctx.font = `500 11px ${FONT}`;
    const keys = right
      ? 'BRINE  \u2190 \u2192 move \u00b7 \u2191 jab \u00b7 \u2193 swing \u00b7 NUMPAD 3 lunge \u00b7 NUMPAD 0 guard'
      : 'EMBER  A D move \u00b7 W jab \u00b7 S swing \u00b7 E lunge \u00b7 SHIFT guard';
    ctx.fillText(keys, inner, HUD_TOP + 132);
    ctx.restore();
  }
}

/** The card that names the fighter who took the round. */
function drawRoundCard(ctx, match) {
  const winner = match.lastRoundWinner;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(8,11,16,0.55)';
  ctx.fillRect(0, 180, FIELD.width, 190);
  ctx.fillStyle = winner ? winner.data.colours.body : PALETTE.text;
  ctx.font = `800 46px ${FONT}`;
  ctx.fillText(winner ? `${winner.data.name} TAKES ROUND ${match.round}` : 'DRAW', FIELD.width / 2, 258);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 18px ${FONT}`;
  ctx.fillText(winner ? 'next round' : 'the round is replayed', FIELD.width / 2, 296);
  ctx.restore();
}

/** The card at the end of the match: the winner, the score, and how to play again. */
function drawWinnerCard(ctx, match, time) {
  const winner = match.winner;
  ctx.save();
  ctx.fillStyle = 'rgba(6,9,13,0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = winner ? winner.data.colours.body : PALETTE.text;
  ctx.font = `800 76px ${FONT}`;
  ctx.fillText(winner ? `${winner.data.name} WINS` : 'A DRAW', FIELD.width / 2, 250);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 30px ${FONT}`;
  ctx.fillText(`${match.wins.ember} — ${match.wins.brine}`, FIELD.width / 2, 300);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `500 18px ${FONT}`;
  ctx.fillText(winner ? winner.data.blurb : '', FIELD.width / 2, 336);
  ctx.globalAlpha = 0.6 + 0.4 * Math.sin(time * 3);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `600 20px ${FONT}`;
  ctx.fillText('click or press ENTER for a rematch', FIELD.width / 2, 410);
  ctx.restore();
}
