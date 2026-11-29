// The screenshot scenes.
//
// Each scene plays a real match forward — the bots fight under the same rules a human plays —
// and stops on the frame that shows what the picture is meant to show. Because everything is
// seeded, the same seed always produces the same frame.

import { EVENT, PHASE } from './match.js';

/** What each scene waits for before it settles on its frame. */
const SCENES = {
  duel: { bothBelow: 74, onAHit: true, maxSeconds: 30 },
  ranges: { bothBelow: 58, onAHit: true, maxSeconds: 45, overlay: true },
  impact: { heavy: true, maxSeconds: 60 },
  winner: { matchOver: true, maxSeconds: 240 },
};

/**
 * Drive the game to the frame the named scene wants.
 * 'duel' — the fight in progress, both fighters hurt, the last blow still sparking.
 * 'ranges' — the same fight with the training overlay showing every move's reach.
 * 'impact' — the exact frame a heavy swing lands, with the sparks in the air.
 * 'winner' — the end of the match, with the winner named.
 */
export function runShot(game, name) {
  const scene = SCENES[name] ?? SCENES.duel;
  let hitThisStep = false;
  let heavyThisStep = false;

  for (let step = 0; step < 18000; step += 1) {
    const events = game.simulate();
    hitThisStep = events.some((event) => event.type === EVENT.HIT);
    heavyThisStep = events.some((event) => event.type === EVENT.HIT && event.move.knockdown);

    const centred = game.match.ember.x > 300 && game.match.ember.x < 980 && game.match.brine.x > 300 && game.match.brine.x < 980;
    if (scene.heavy && heavyThisStep && centred) {
      // The action is frozen by the hitstop, so the sparks are still in the air.
      for (let i = 0; i < 5; i += 1) game.simulate();
      return;
    }
    if (scene.matchOver && game.match.phase === PHASE.MATCH_END) {
      for (let i = 0; i < 30; i += 1) game.simulate();
      return;
    }
    if (game.match.phase === PHASE.MATCH_END) return;

    if (scene.bothBelow) {
      const { ember, brine } = game.match.health();
      const worn = ember <= scene.bothBelow && brine <= scene.bothBelow;
      if (worn && (!scene.onAHit || hitThisStep)) {
        if (scene.overlay) game.overlay = true;
        return;
      }
    }
    if (game.time > scene.maxSeconds) {
      if (scene.overlay) game.overlay = true;
      return;
    }
  }
}
