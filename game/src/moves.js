// The two fighters and their moves. Every number that decides a fight lives here: how far a move
// reaches, how many frames it takes to start, how long it stays out, how long it costs to recover,
// what it does to health, and how hard it knocks back.
//
// The match-up is the point. Ember is quick and hits harder but its reach is short and its guard
// leaks; Brine owns the space with long, slow swings but pokes weakly and moves slowly. Ember wins
// by getting inside; Brine wins by keeping Ember out.

/**
 * A move, in frames and pixels.
 * - startup: frames before the move can hit.
 * - active: frames the hitbox is live.
 * - recovery: frames the fighter cannot act after the hitbox closes.
 * - reach: how far in front of the fighter the hitbox reaches.
 * - height: how high up the body the hitbox sits.
 * - damage: health taken on a clean hit.
 * - knockback: how hard the defender is pushed back.
 * - stun: frames the defender is staggered for.
 * - knockdown: the hit puts the defender on the floor.
 * - advance: how far the fighter steps forward while the move runs.
 * - crush: the move breaks a block.
 */
function move(id, name, startup, active, recovery, reach, height, damage, knockback, stun, extra = {}) {
  return {
    id, name, startup, active, recovery, reach, height, damage, knockback, stun,
    total: startup + active + recovery,
    knockdown: false,
    advance: 0,
    crush: false,
    ...extra,
  };
}

export const EMBER_MOVES = {
  jab: move('jab', 'Spark Jab', 5, 3, 8, 110, 92, 6, 120, 12),
  swing: move('swing', 'Ember Arc', 11, 4, 22, 154, 140, 14, 250, 26, { knockdown: true }),
  lunge: move('lunge', 'Cinder Lunge', 9, 4, 17, 120, 106, 9, 210, 18, { advance: 158 }),
};

export const BRINE_MOVES = {
  jab: move('jab', 'Brine Jab', 7, 3, 10, 110, 90, 5, 110, 13),
  swing: move('swing', 'Tide Sweep', 15, 5, 20, 180, 150, 11, 270, 28, { knockdown: true }),
  lunge: move('lunge', 'Pressure Lunge', 12, 5, 19, 146, 116, 8, 230, 20, { advance: 130 }),
};

/**
 * A fighter's identity: the name on the health bar, its colours, its size and how it walks.
 * `reach` and `recovery` differ enough that the two are worth learning separately.
 */
export const FIGHTERS = {
  ember: {
    key: 'ember',
    name: 'EMBER',
    title: 'the scavenger',
    moves: EMBER_MOVES,
    colours: {
      body: '#ffb347',
      core: '#fff3d0',
      trim: '#c96a1c',
      scarf: '#e2572a',
      spark: '#ff8a3d',
    },
    /** A lean, hunched silhouette: narrow shoulders, long legs, a trailing scarf. */
    build: { shoulder: 37, height: 182, legLength: 85, head: 27, lean: 0.16 },
    walkSpeed: 300,
    /** Ember's guard leaks: a blocked hit still costs it a sliver of health. */
    guardLeak: 1,
    blurb: 'quick, short, hits hard — closes the gap and punishes the recovery',
  },
  brine: {
    key: 'brine',
    name: 'BRINE',
    title: 'the tank',
    moves: BRINE_MOVES,
    colours: {
      body: '#46d6cd',
      core: '#d6fffb',
      trim: '#1b8a86',
      scarf: '#2b3a44',
      spark: '#7ff2ea',
    },
    /** A broad, low silhouette: wide shoulders, a pressure tank, stubby legs. */
    build: { shoulder: 57, height: 172, legLength: 72, head: 30, lean: 0.05 },
    walkSpeed: 238,
    /** Brine's guard holds completely: a blocked hit costs it nothing. */
    guardLeak: 0,
    blurb: 'slow, long, owns the space — walls Ember out and swings when it commits',
  },
};

/** The order the move tables are listed in the HUD, and the key that triggers each move. */
export const MOVE_ORDER = ['jab', 'swing', 'lunge'];
