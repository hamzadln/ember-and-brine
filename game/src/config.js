// Every tuning number, colour and font in one place. The arena is a fixed 1280x720 logical area
// and the renderer scales it to the window, so no rule below depends on the screen size.

/** The logical arena. The renderer fits this into whatever window it is given. */
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The deck the two fighters stand on: the top of the catwalk over the foundry pit. */
export const DECK_Y = 452;

/** The catwalk's visible band, from the deck line down to the pit. */
export const DECK_BAND = 30;

/** Where the health bars, the timer and the move tables live, below the catwalk. */
export const HUD_TOP = 576;

/** The rules of a round and of a match. */
export const ROUND = {
  seconds: 60,
  roundsToWin: 2,
  /** Frames the winner's pose is held before the next round starts. */
  intermissionFrames: 96,
  /** Frames the "ROUND N" card is held before the fight is live. */
  introFrames: 72,
};

/** Health a fighter starts each round with, and the guard meter that holds a block. */
export const HEALTH_MAX = 100;
export const GUARD_MAX = 100;

/** A guard that takes this much of a hit's damage still stops the hit. */
export const GUARD_ABSORB = 0.15;

/** The cost of a blocked hit to the guard meter, light and heavy. */
export const GUARD_COST = { light: 34, heavy: 58 };

/** Frames of stagger after a guard breaks. */
export const GUARD_BREAK_FRAMES = 34;

/** Frames a knocked-down fighter lies on the floor before getting up. */
export const KNOCKDOWN_FRAMES = 46;

/** Frames a hit stops both fighters for. Heavy hits stop the action longer. */
export const HITSTOP = { light: 4, heavy: 8, guard: 3 };

/** How long an input stays in the buffer before it is dropped, in frames. */
export const INPUT_BUFFER_FRAMES = 14;

/** The camera shake a hit gives the screen, in pixels. */
export const SHAKE = { light: 3, heavy: 11, guard: 2 };

export const PALETTE = {
  wall: '#0d1117',
  wallLit: '#161d27',
  arch: '#1b2431',
  deck: '#232c3a',
  deckEdge: '#38455a',
  pit: '#0a0c11',
  molten: '#ff7a2f',
  moltenDeep: '#c23b12',
  ember: '#ffb347',
  emberCore: '#fff3d0',
  emberDark: '#c96a1c',
  brine: '#46d6cd',
  brineCore: '#d6fffb',
  brineDark: '#1b8a86',
  health: '#e8edf5',
  healthLow: '#ff6b5e',
  healthBack: '#2b3444',
  guard: '#dfe8ff',
  text: '#eef2f8',
  muted: '#8b97a8',
  panel: '#161c26',
  panelEdge: '#2a3545',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the last match's result is kept between visits (this browser only). */
export const BEST_KEY = 'ember-and-brine.last';
