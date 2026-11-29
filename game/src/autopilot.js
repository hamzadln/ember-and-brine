// The two bots that fight each other.
//
// The bots are not decoration: the screenshots are taken from a scripted match, so they have to
// play like players — walk into range, trade, block what is too fast to beat, and punish what is
// too slow. Every decision comes from a seeded generator, so the same seed always gives the same
// fight and the same frames.

import { makeRandom } from './random.js';
import { STATE } from './fighter.js';

/** One bot: a personality and a seeded generator. */
export class Bot {
  constructor(seed, aggression = 0.6) {
    this.next = makeRandom(seed);
    this.aggression = aggression;
    this.previous = { left: false, right: false, jab: false, swing: false, lunge: false, guard: false };
  }

  /**
   * What this bot wants to do this frame.
   * `fighter` is the bot's body, `opponent` is the other one.
   */
  decide(fighter, opponent) {
    const decision = { left: false, right: false, jab: false, swing: false, lunge: false, guard: false };
    const moves = fighter.data.moves;
    const distance = Math.abs(opponent.x - fighter.x);
    const towards = opponent.x > fighter.x ? 'right' : 'left';
    const away = towards === 'right' ? 'left' : 'right';
    const roll = this.next();

    // A move of the opponent's that will reach us.
    const threat = opponent.state === STATE.ATTACK && opponent.move && distance < opponent.move.reach + 26;
    if (threat) {
      const theirMove = opponent.move;
      const myJab = moves.jab;
      // If our jab starts sooner than their swing lands, answer it instead of blocking it.
      const framesLeft = Math.max(0, theirMove.startup + theirMove.active - opponent.moveFrame);
      if (myJab.startup + 2 < framesLeft && roll < 0.55 + this.aggression * 0.3) {
        decision.jab = true;
        decision[towards] = true;
        return decision;
      }
      decision.guard = roll < 0.45 + this.aggression * 0.4;
      if (!decision.guard) decision[towards] = true;
      return decision;
    }

    // Outranged: the opponent's jab reaches further than ours, so step out of its range
    // instead of walking into it.
    const theirReach = opponent.data.moves.jab.reach;
    if (theirReach - moves.jab.reach > 12 && distance <= theirReach - 4 && distance > moves.jab.reach - 8) {
      if (roll < 0.3) decision[away] = true;
      else if (roll < 0.5) decision.guard = true;
      else decision[towards] = true;
      return decision;
    }

    // Close enough for the light move.
    if (distance <= moves.jab.reach + 12) {
      if (roll < this.aggression) decision.jab = true;
      else if (roll < this.aggression + 0.18) decision.swing = true;
      else decision.guard = true;
      return decision;
    }

    // Close enough for the heavy one.
    if (distance <= moves.swing.reach - 30) {
      if (roll < this.aggression * 0.9) decision.swing = true;
      else if (roll < this.aggression * 0.9 + 0.2) decision.lunge = true;
      else decision[towards] = true;
      return decision;
    }

    // Against a wall: walk back towards the middle, so the fight is never fought in a corner.
    if (fighter.x < 240 || fighter.x > 1040) {
      decision[fighter.x < 240 ? 'right' : 'left'] = true;
      return decision;
    }

    // Far away: close the gap, sometimes with the lunge.
    if (distance > 210 && roll < 0.22) decision.lunge = true;
    decision[towards] = true;
    return decision;
  }

  /** The input a fighter reads, with the presses worked out against the last frame. */
  read(fighter, opponent) {
    const decision = this.decide(fighter, opponent);
    const previous = this.previous;
    this.previous = decision;
    return {
      held: (action) => Boolean(decision[action]),
      pressed: (action) => Boolean(decision[action]) && !previous[action],
    };
  }
}
