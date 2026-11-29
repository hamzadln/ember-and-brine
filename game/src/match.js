// The match: two fighters, a round clock, the rounds of a best-of-three, and the hit detection
// that decides what lands on whom.
//
// Every step returns the events it produced, so the renderer can throw sparks and the screenshot
// harness can wait for the exact frame it wants.

import { DECK_Y, HITSTOP, HEALTH_MAX, ROUND, STEP } from './config.js';
import { Fighter, STATE } from './fighter.js';

/** What happened during a step. */
export const EVENT = {
  HIT: 'hit',
  BLOCK: 'block',
  GUARD_BREAK: 'guardBreak',
  KO: 'ko',
  ROUND_END: 'roundEnd',
  MATCH_END: 'matchEnd',
  START: 'start',
};

/** The phase the match is in. */
export const PHASE = {
  INTRO: 'intro',
  FIGHT: 'fight',
  ROUND_END: 'roundEnd',
  MATCH_END: 'matchEnd',
};

export class Match {
  constructor() {
    this.ember = new Fighter('ember', -1, 430);
    this.brine = new Fighter('brine', 1, 850);
    this.phase = PHASE.INTRO;
    this.phaseFrame = 0;
    this.round = 1;
    this.wins = { ember: 0, brine: 0 };
    this.lastRoundWinner = null;
    this.matchWinner = null;
    this.clock = ROUND.seconds;
    this.hitstop = 0;
    this.shake = 0;
    this.events = [];
  }

  /** The fighters, in left-to-right order. */
  get fighters() {
    return [this.ember, this.brine];
  }

  /** Seconds left in the round. */
  get timeLeft() {
    return Math.max(0, this.clock);
  }

  /** The fighter the match is over for, or null. */
  get winner() {
    return this.matchWinner;
  }

  /** Start the match from the beginning. */
  begin() {
    this.ember.reset();
    this.brine.reset();
    this.wins = { ember: 0, brine: 0 };
    this.round = 1;
    this.matchWinner = null;
    this.lastRoundWinner = null;
    this.clock = ROUND.seconds;
    this.hitstop = 0;
    this.shake = 0;
    this.setPhase(PHASE.INTRO);
  }

  setPhase(phase) {
    this.phase = phase;
    this.phaseFrame = 0;
  }

  /**
   * One simulation step. `inputs` gives each fighter's input for this frame.
   * Returns the events that happened.
   */
  step(inputs) {
    this.events = [];
    this.phaseFrame += 1;

    // A hit stops the action for a few frames. The fighters do not move; the sparks keep flying.
    if (this.hitstop > 0) {
      this.hitstop -= 1;
      this.shake = Math.max(0, this.shake - 1);
      return this.events;
    }

    switch (this.phase) {
      case PHASE.INTRO:
        if (this.phaseFrame >= ROUND.introFrames) {
          this.setPhase(PHASE.FIGHT);
          this.events.push({ type: EVENT.START, round: this.round });
        }
        break;
      case PHASE.FIGHT:
        this.fight(inputs);
        break;
      case PHASE.ROUND_END:
        if (this.phaseFrame >= ROUND.intermissionFrames) this.nextRound();
        break;
      case PHASE.MATCH_END:
        break;
      default:
        break;
    }
    return this.events;
  }

  /** The live part of a round: both fighters act, then the swings are checked. */
  fight(inputs) {
    this.ember.update(inputs.ember, this.brine);
    this.brine.update(inputs.brine, this.ember);

    for (const attacker of this.fighters) {
      const defender = attacker === this.ember ? this.brine : this.ember;
      const box = attacker.hitbox();
      if (!box || attacker.hitThisSwing) continue;
      if (!overlaps(box, defender.hurtbox())) continue;
      attacker.hitThisSwing = true;
      this.resolveHit(attacker, defender);
    }

    if (!this.ember.alive || !this.brine.alive) {
      this.finishRound(this.ember.alive ? this.ember : this.brine, 'ko');
      return;
    }

    this.clock -= STEP;
    if (this.clock <= 0) {
      this.clock = 0;
      const a = this.ember.hp;
      const b = this.brine.hp;
      const winner = a === b ? null : a > b ? this.ember : this.brine;
      this.finishRound(winner, 'time');
    }
  }

  /** Apply a landed swing: health, stagger, sparks, the stop of the action and the shake. */
  resolveHit(attacker, defender) {
    const chosen = attacker.move;
    const outcome = defender.takeHit(attacker, chosen);
    const contact = {
      x: (attacker.x + defender.x) / 2 + attacker.facing * defender.halfWidth,
      y: DECK_Y - Math.min(chosen.height, defender.data.build.height) + 22,
    };
    if (outcome.blocked) {
      this.hitstop = HITSTOP.guard;
      this.shake = Math.max(this.shake, 2);
      this.events.push({ type: EVENT.BLOCK, attacker, defender, contact, outcome, move: chosen });
      if (outcome.broken) this.events.push({ type: EVENT.GUARD_BREAK, attacker, defender, contact });
      return;
    }
    this.hitstop = chosen.knockdown ? HITSTOP.heavy : HITSTOP.light;
    this.shake = Math.max(this.shake, chosen.knockdown ? 11 : 3);
    this.events.push({ type: EVENT.HIT, attacker, defender, contact, outcome, move: chosen });
    if (outcome.ko) this.events.push({ type: EVENT.KO, attacker, defender, contact });
  }

  /** End the round: a knockout, or the clock running out with more health on one side. */
  finishRound(winner, reason) {
    if (winner) this.wins[winner.key] += 1;
    this.lastRoundWinner = winner;
    this.setPhase(PHASE.ROUND_END);
    this.events.push({ type: EVENT.ROUND_END, winner, reason, round: this.round });
    if (winner && this.wins[winner.key] >= ROUND.roundsToWin) {
      this.matchWinner = winner;
      this.setPhase(PHASE.MATCH_END);
      this.events.push({ type: EVENT.MATCH_END, winner });
    }
  }

  /** Reset the fighters and start the next round. */
  nextRound() {
    this.round += 1;
    this.clock = ROUND.seconds;
    this.hitstop = 0;
    this.shake = 0;
    this.ember.reset();
    this.brine.reset();
    this.setPhase(PHASE.INTRO);
  }

  /** The health of both fighters, for the HUD. */
  health() {
    return { ember: this.ember.hp, brine: this.brine.hp };
  }
}

/** Do two rectangles overlap? */
function overlaps(a, b) {
  return a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
}

export { HEALTH_MAX };
