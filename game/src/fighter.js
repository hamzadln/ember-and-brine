// One fighter: where it stands, what it is doing, and how a hit lands on it.
//
// The state machine is deliberately small — idle, guard, attack, hit, down, ko — because a
// fighting game is only readable if the player can tell at a glance which of those it is in.

import { DECK_Y, GUARD_ABSORB, GUARD_BREAK_FRAMES, GUARD_COST, GUARD_MAX, HEALTH_MAX, INPUT_BUFFER_FRAMES, KNOCKDOWN_FRAMES } from './config.js';
import { FIGHTERS } from './moves.js';

/** What a fighter is doing right now. */
export const STATE = {
  IDLE: 'idle',
  GUARD: 'guard',
  ATTACK: 'attack',
  HIT: 'hit',
  DOWN: 'down',
  KO: 'ko',
};

export class Fighter {
  /** @param key 'ember' or 'brine' @param side -1 for the left of the screen, 1 for the right */
  constructor(key, side, startX) {
    this.key = key;
    this.data = FIGHTERS[key];
    this.side = side;
    this.startX = startX;
    this.x = startX;
    this.vx = 0;
    this.facing = side;
    this.hp = HEALTH_MAX;
    this.guard = GUARD_MAX;
    this.state = STATE.IDLE;
    this.stateFrame = 0;
    this.move = null;
    this.moveFrame = 0;
    this.stun = 0;
    this.buffer = [];
    this.hitThisSwing = false;
  }

  /** Put the fighter back on its corner for a new round. */
  reset() {
    this.x = this.startX;
    this.vx = 0;
    this.facing = this.side;
    this.hp = HEALTH_MAX;
    this.guard = GUARD_MAX;
    this.state = STATE.IDLE;
    this.stateFrame = 0;
    this.move = null;
    this.moveFrame = 0;
    this.stun = 0;
    this.buffer.length = 0;
    this.hitThisSwing = false;
  }

  get alive() {
    return this.hp > 0;
  }

  get halfWidth() {
    return this.data.build.shoulder / 2;
  }

  get top() {
    return DECK_Y - this.data.build.height;
  }

  /** The rectangle a hit lands on. */
  hurtbox() {
    const half = this.halfWidth + 3;
    return { x0: this.x - half, x1: this.x + half, y0: this.top, y1: DECK_Y - 4 };
  }

  /** The rectangle a swing covers while its active frames run, or null when it is not swinging. */
  hitbox() {
    if (!this.move || this.state !== STATE.ATTACK) return null;
    const frame = this.moveFrame;
    if (frame < this.move.startup || frame >= this.move.startup + this.move.active) return null;
    const front = this.x + this.facing * this.halfWidth;
    return {
      x0: this.facing > 0 ? front : front - this.move.reach,
      x1: this.facing > 0 ? front + this.move.reach : front,
      y0: DECK_Y - this.move.height,
      y1: DECK_Y - 14,
    };
  }

  /** Is the fighter guarding toward the given attacker? */
  guarding(attacker) {
    if (this.state !== STATE.GUARD) return false;
    return Math.sign(attacker.x - this.x) === this.facing;
  }

  /** Remember a move the player pressed, so it comes out the moment the fighter can move. */
  push(action) {
    this.buffer.push({ action, age: 0 });
  }

  /** The buffered action to play, if any, and forget it. */
  takeAction() {
    if (this.buffer.length === 0) return null;
    const entry = this.buffer.shift();
    return entry.action;
  }

  /** Age the input buffer and drop the actions that went stale. */
  ageBuffer() {
    for (const entry of this.buffer) entry.age += 1;
    while (this.buffer.length > 0 && this.buffer[0].age > INPUT_BUFFER_FRAMES) this.buffer.shift();
  }

  /** One simulation step for this fighter. */
  update(input, opponent) {
    this.ageBuffer();
    this.stateFrame += 1;

    switch (this.state) {
      case STATE.IDLE:
        this.walk(input, opponent);
        this.consider(input, opponent);
        break;
      case STATE.GUARD:
        this.consider(input, opponent);
        if (!input.held('guard') && this.state === STATE.GUARD) this.setState(STATE.IDLE);
        break;
      case STATE.ATTACK:
        this.runMove(input);
        break;
      case STATE.HIT:
        this.stun -= 1;
        if (this.stun <= 0) this.setState(STATE.IDLE);
        break;
      case STATE.DOWN:
        this.stun -= 1;
        if (this.stun <= 0) this.setState(STATE.IDLE);
        break;
      case STATE.KO:
        this.vx *= 0.86;
        this.x += this.vx;
        break;
      default:
        break;
    }
    this.x = Math.max(70, Math.min(1210, this.x));
  }

  /** Walking: the fighter accelerates towards the direction it is held, and faces its opponent. */
  walk(input, opponent) {
    const held = (input.held('left') ? -1 : 0) + (input.held('right') ? 1 : 0);
    if (held !== 0) {
      this.vx = held * this.data.walkSpeed;
      this.x += this.vx;
    } else {
      this.vx *= 0.7;
      if (Math.abs(this.vx) < 1) this.vx = 0;
      this.x += this.vx;
    }
    this.facing = Math.sign(opponent.x - this.x) || this.facing;
  }

  /** Start a move, or hold the guard, or play the buffered action. */
  consider(input, opponent) {
    const action = this.buffer.length > 0 ? this.buffer[0].action : null;
    if (action && this.data.moves[action]) {
      this.takeAction();
      this.startMove(action);
      return;
    }
    if (input.held('guard')) {
      this.setState(STATE.GUARD);
      this.facing = Math.sign(opponent.x - this.x) || this.facing;
      this.vx *= 0.5;
    }
  }

  /** Begin a move by name and put the fighter into the attack state. */
  startMove(id) {
    const chosen = this.data.moves[id];
    this.move = chosen;
    this.moveFrame = 0;
    this.hitThisSwing = false;
    this.setState(STATE.ATTACK);
  }

  /** Advance a running move: the fighter steps into its swing and the hitbox opens and closes. */
  runMove(input) {
    const chosen = this.move;
    this.moveFrame += 1;
    const stepping = this.moveFrame <= chosen.startup + chosen.active;
    if (stepping && chosen.advance > 0) {
      const share = chosen.advance / (chosen.startup + chosen.active);
      this.x += this.facing * share;
    }
    if (this.moveFrame >= chosen.total) {
      this.move = null;
      this.moveFrame = 0;
      this.setState(STATE.IDLE);
    }
  }

  /** Put the fighter into a new state and reset the state clock. */
  setState(state) {
    this.state = state;
    this.stateFrame = 0;
  }

  /**
   * Take a hit. Returns what happened, so the match can stop the action, throw sparks and say
   * whether it was a block or a clean hit.
   */
  takeHit(attacker, chosen) {
    const blocked = this.guarding(attacker);
    if (blocked) {
      const cost = chosen.knockdown ? GUARD_COST.heavy : GUARD_COST.light;
      this.guard = Math.max(0, this.guard - cost);
      const leak = chosen.damage * GUARD_ABSORB * this.data.guardLeak;
      this.hp = Math.max(0, this.hp - leak);
      this.vx = attacker.facing * chosen.knockback * 0.35;
      this.x += this.vx;
      if (this.guard <= 0) {
        this.guard = GUARD_MAX;
        this.setState(STATE.HIT);
        this.stun = GUARD_BREAK_FRAMES;
        return { blocked: true, broken: true, damage: leak, knockdown: false };
      }
      return { blocked: true, broken: false, damage: leak, knockdown: false };
    }
    this.hp = Math.max(0, this.hp - chosen.damage);
    this.vx = attacker.facing * chosen.knockback;
    this.x += this.vx;
    if (this.hp <= 0) {
      this.setState(STATE.KO);
      return { blocked: false, broken: false, damage: chosen.damage, knockdown: true, ko: true };
    }
    if (chosen.knockdown) {
      this.setState(STATE.DOWN);
      this.stun = KNOCKDOWN_FRAMES;
      return { blocked: false, broken: false, damage: chosen.damage, knockdown: true };
    }
    this.setState(STATE.HIT);
    this.stun = chosen.stun;
    return { blocked: false, broken: false, damage: chosen.damage, knockdown: false };
  }
}
