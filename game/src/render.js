// The fighters on screen: their silhouettes, their poses, their swings and their reach.
//
// Ember is drawn lean and hunched with a scarf that trails behind it; Brine is drawn broad and low
// with a pressure tank on its back and a visor slit. The two must never be confused at a glance,
// even in a screenshot shrunk to a third of its size.

import { DECK_Y, FIELD, PALETTE } from './config.js';
import { STATE } from './fighter.js';
import { MOVE_ORDER } from './moves.js';

/** Draw both fighters and the training overlay. */
export function drawFighters(ctx, match, time, overlay) {
  const fighters = match.fighters;
  for (const fighter of fighters) drawShadow(ctx, fighter);
  if (overlay) for (const fighter of fighters) drawReachOverlay(ctx, fighter);
  for (const fighter of fighters) drawFighter(ctx, fighter, time);
}

/** The pool of shadow a fighter stands in. */
function drawShadow(ctx, fighter) {
  ctx.save();
  ctx.globalAlpha = fighter.state === STATE.DOWN || fighter.state === STATE.KO ? 0.18 : 0.32;
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.ellipse(fighter.x, DECK_Y + 5, fighter.halfWidth + 16, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The reach of a fighter's moves, drawn on the deck when the overlay is on. */
function drawReachOverlay(ctx, fighter) {
  const moves = fighter.data.moves;
  const jab = moves.jab;
  const swing = moves.swing;
  ctx.save();
  ctx.translate(fighter.x, DECK_Y + 14);
  ctx.scale(fighter.facing, 1);

  ctx.globalAlpha = 0.16;
  ctx.fillStyle = fighter.data.colours.body;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, swing.reach, -0.42, 0.42);
  ctx.closePath();
  ctx.fill();

  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = fighter.data.colours.body;
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  for (const move of [jab, swing, moves.lunge]) {
    ctx.beginPath();
    ctx.arc(0, 0, move.reach, -0.42, 0.42);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  ctx.globalAlpha = 0.9;
  ctx.fillStyle = PALETTE.text;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${jab.reach} / ${swing.reach} / ${moves.lunge.reach} px`, swing.reach * 0.55, 4);
  ctx.restore();
}

/** One fighter, in the pose its state calls for. */
function drawFighter(ctx, fighter, time) {
  const data = fighter.data;
  const build = data.build;
  const pose = poseFor(fighter, time);

  ctx.save();
  ctx.translate(fighter.x, DECK_Y);
  ctx.scale(fighter.facing, 1);

  if (fighter.state === STATE.DOWN || fighter.state === STATE.KO) {
    ctx.rotate(pose.fallen);
    ctx.translate(0, -6);
  }

  const hip = -build.legLength;
  const shoulderY = hip - build.height * 0.34;
  const lean = build.lean * 26 * pose.lean;

  // The legs.
  ctx.strokeStyle = data.colours.trim;
  ctx.lineCap = 'round';
  ctx.lineWidth = data.key === 'brine' ? 19 : 13;
  drawLimb(ctx, pose.hipX, hip, pose.footAX, -2, pose.footAY);
  drawLimb(ctx, pose.hipX, hip, pose.footBX, -2, pose.footBY);

  // The body.
  ctx.save();
  ctx.translate(lean, 0);
  if (data.key === 'brine') drawTank(ctx, data, shoulderY, lean, build);
  ctx.fillStyle = data.colours.body;
  ctx.beginPath();
  const halfShoulder = build.shoulder / 2;
  ctx.moveTo(-halfShoulder * 0.85, shoulderY + 4);
  ctx.lineTo(halfShoulder * 0.85, shoulderY + 4);
  ctx.lineTo(halfShoulder * 0.62, hip + 2);
  ctx.lineTo(-halfShoulder * 0.62, hip + 2);
  ctx.closePath();
  ctx.fill();

  // The head.
  ctx.fillStyle = data.colours.body;
  ctx.beginPath();
  ctx.arc(lean * 1.4 + build.head * 0.2, shoulderY - build.head * 0.85, build.head * 0.62, 0, Math.PI * 2);
  ctx.fill();

  // The glowing core in the chest.
  const core = ctx.createRadialGradient(lean, shoulderY + 16, 1, lean, shoulderY + 16, 22);
  core.addColorStop(0, data.colours.core);
  core.addColorStop(0.4, data.colours.body);
  core.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(lean, shoulderY + 16, 22, 0, Math.PI * 2);
  ctx.fill();

  // The arms.
  ctx.strokeStyle = data.colours.body;
  ctx.lineWidth = data.key === 'brine' ? 17 : 11;
  drawLimb(ctx, lean, shoulderY + 8, pose.handX, pose.handY, pose.handX, pose.handY);
  drawLimb(ctx, lean * 0.6, shoulderY + 14, pose.backHandX, pose.backHandY, pose.backHandX, pose.backHandY);

  if (data.key === 'ember') drawScarf(ctx, data, shoulderY, lean, time, pose);

  ctx.restore();

  // The guard, when it is held.
  if (fighter.state === STATE.GUARD) {
    ctx.save();
    ctx.globalAlpha = 0.5 + 0.12 * Math.sin(time * 12);
    ctx.strokeStyle = PALETTE.guard;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, shoulderY + 16, build.shoulder * 0.95, -1.05, 1.05);
    ctx.stroke();
    ctx.restore();
  }

  // The swing, drawn at the reach it really covers.
  if (fighter.state === STATE.ATTACK && fighter.move) drawSwing(ctx, fighter, time, shoulderY);

  ctx.restore();
}

/** A limb from a shoulder or hip to a hand or foot, with a joint in the middle. */
function drawLimb(ctx, x0, y0, x1, y1, x2, y2) {
  const mx = x0 + (x1 - x0) * 0.55;
  const my = y0 + (y1 - y0) * 0.55;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(mx, my, x1, y1);
  ctx.stroke();
}

/** Ember's scarf: three segments that trail behind the movement. */
function drawScarf(ctx, data, shoulderY, lean, time, pose) {
  ctx.save();
  ctx.strokeStyle = data.colours.scarf;
  ctx.lineCap = 'round';
  let x = lean - 4;
  let y = shoulderY - 2;
  for (let i = 0; i < 5; i += 1) {
    const wave = Math.sin(time * 6 - i * 0.8) * (4 + i * 2.5);
    const nx = x - 8 - i * 2.5 - pose.back * 3;
    const ny = y + 7 + wave + i * 1.5;
    ctx.globalAlpha = 0.95 - i * 0.11;
    ctx.lineWidth = 9 - i * 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x - 7, y + 4 + wave * 0.6, nx, ny);
    ctx.stroke();
    x = nx;
    y = ny;
  }
  ctx.restore();
}

/** Brine's pressure tank and the gauge on it. */
function drawTank(ctx, data, shoulderY, lean, build) {
  ctx.save();
  ctx.fillStyle = data.colours.trim;
  ctx.beginPath();
  ctx.roundRect(lean - build.shoulder * 0.95, shoulderY - 6, build.shoulder * 0.7, 48, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.beginPath();
  ctx.roundRect(lean - build.shoulder * 0.8, shoulderY + 6, build.shoulder * 0.4, 10, 4);
  ctx.fill();
  ctx.fillStyle = data.colours.core;
  ctx.beginPath();
  ctx.arc(lean - build.shoulder * 0.6, shoulderY + 11, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The swing arc, its radius the reach of the move it belongs to. */
function drawSwing(ctx, fighter, time, shoulderY) {
  const chosen = fighter.move;
  const frame = fighter.moveFrame;
  const inActive = frame >= chosen.startup && frame < chosen.startup + chosen.active;
  const progress = Math.min(1, Math.max(0, (frame - chosen.startup * 0.4) / (chosen.startup * 0.6 + chosen.active)));
  const angle = -1.15 + progress * 2.1;
  const alpha = inActive ? 0.85 : 0.35 * Math.max(0, 1 - Math.abs(frame - chosen.startup) / chosen.startup);
  ctx.save();
  ctx.globalAlpha = alpha;
  const radius = chosen.reach * 0.94;
  const sweep = angle - 0.9;
  ctx.save();
  ctx.globalAlpha = alpha * 0.34;
  const wedge = ctx.createRadialGradient(0, shoulderY + 14, radius * 0.25, 0, shoulderY + 14, radius);
  wedge.addColorStop(0, 'rgba(255,255,255,0)');
  wedge.addColorStop(0.75, fighter.data.colours.body);
  wedge.addColorStop(1, fighter.data.colours.core);
  ctx.fillStyle = wedge;
  ctx.beginPath();
  ctx.arc(0, shoulderY + 14, radius, sweep, angle);
  ctx.arc(0, shoulderY + 14, radius * 0.42, angle, sweep, true);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = fighter.data.colours.core;
  ctx.lineWidth = chosen.knockdown ? 8 : 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, shoulderY + 14, radius * 0.97, sweep, angle);
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}

/** The pose a fighter is in: where its hands and feet are, and how far it leans. */
function poseFor(fighter, time) {
  const build = fighter.data.build;
  const bob = fighter.state === STATE.IDLE ? Math.sin(time * 3 + fighter.side) * 2 : 0;
  const walking = fighter.state === STATE.IDLE && Math.abs(fighter.vx) > 5;
  const stride = walking ? Math.sin(time * 11) * 12 : 0;
  const pose = {
    hipX: 0,
    footAX: -9 - stride * 0.5,
    footAY: 0,
    footBX: 9 + stride * 0.5,
    footBY: 0,
    handX: build.shoulder * 0.45,
    handY: -build.height * 0.42,
    backHandX: -build.shoulder * 0.2,
    backHandY: -build.height * 0.38,
    lean: 0,
    back: fighter.vx * 0.02,
    fallen: 0,
  };

  switch (fighter.state) {
    case STATE.GUARD:
      pose.handX = build.shoulder * 0.6;
      pose.handY = -build.height * 0.52;
      pose.backHandX = build.shoulder * 0.35;
      pose.backHandY = -build.height * 0.46;
      pose.lean = 0.4;
      break;
    case STATE.ATTACK: {
      const chosen = fighter.move;
      const frame = fighter.moveFrame;
      const wind = Math.min(1, frame / Math.max(1, chosen.startup));
      const strike = frame < chosen.startup ? 0 : Math.min(1, (frame - chosen.startup) / Math.max(1, chosen.active));
      pose.handX = build.shoulder * (0.3 + strike * 1.05);
      pose.handY = -build.height * (0.5 - strike * 0.18) + bob;
      pose.backHandX = -build.shoulder * (0.35 - strike * 0.7);
      pose.backHandY = -build.height * (0.45 + wind * 0.05);
      pose.lean = 0.5 + strike * 0.9;
      break;
    }
    case STATE.HIT:
      pose.handX = -build.shoulder * 0.1;
      pose.handY = -build.height * 0.3;
      pose.backHandX = -build.shoulder * 0.5;
      pose.backHandY = -build.height * 0.3;
      pose.lean = -0.8;
      break;
    case STATE.DOWN:
    case STATE.KO:
      pose.fallen = -Math.PI * 0.42;
      pose.handX = build.shoulder * 0.3;
      pose.handY = -build.height * 0.1;
      pose.backHandX = -build.shoulder * 0.1;
      pose.backHandY = -build.height * 0.12;
      pose.lean = 0;
      break;
    default:
      pose.handY += bob;
      pose.backHandY += bob;
      break;
  }
  return pose;
}

/** The round and match cards drawn over the fight. */
export function drawCards(ctx, match, time) {
  if (match.phase === 'intro') {
    const fade = Math.min(1, match.phaseFrame / 18) * Math.min(1, (ROUND_INTRO - match.phaseFrame) / 24 + 0.4);
    ctx.save();
    ctx.globalAlpha = Math.max(0, fade);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = '800 58px system-ui, sans-serif';
    ctx.fillText(`ROUND ${match.round}`, FIELD.width / 2, 210);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '600 24px system-ui, sans-serif';
    ctx.fillText(match.round === 1 ? 'EMBER  vs  BRINE' : `ROUND ${match.round} — first to ${2}`, FIELD.width / 2, 258);
    ctx.fillStyle = '#ffb347';
    ctx.font = '700 30px system-ui, sans-serif';
    ctx.fillText('FIGHT', FIELD.width / 2, 330);
    ctx.restore();
  }
}

const ROUND_INTRO = 72;
