// The game itself: the loop, the wiring, and the two ways it can be played.
//
// Played by a human, the two players share one keyboard and the mouse starts the match. Opened
// with ?shot=<name>&seed=<n>, the two bots fight instead and the simulation is driven to the
// exact frame the screenshot wants, so the pictures are always the same.

import { Bot } from './autopilot.js';
import { Controls } from './input.js';
import { Effects } from './effects.js';
import { FIELD, FONT, PALETTE, STEP } from './config.js';
import { Match, PHASE } from './match.js';
import { Sound } from './audio.js';
import { Stage } from './stage.js';
import { drawCards, drawFighters } from './render.js';
import { drawHud } from './hud.js';
import { runShot } from './shots.js';

const ACTIONS = ['jab', 'swing', 'lunge'];

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.params = new URLSearchParams(location.search);
    this.seed = Number(this.params.get('seed') ?? 1) || 1;
    this.shot = this.params.get('shot');

    this.stage = new Stage(this.seed * 31 + 7);
    this.match = new Match();
    this.effects = new Effects();
    this.sound = new Sound();
    this.controls = new Controls(window);
    this.controls.bindCanvas(canvas);
    this.botsPlay = Boolean(this.shot);
    this.bots = {
      ember: new Bot(this.seed * 977 + 13, 0.70),
      brine: new Bot(this.seed * 613 + 29, 0.52),
    };

    this.overlay = false;
    this.time = 0;
    this.paused = false;
    this.accumulator = 0;
    this.last = 0;
    this.title = true;

    this.resize();
    window.addEventListener('resize', () => this.resize());

    if (this.shot) {
      this.title = false;
      this.paused = true;
      this.match.begin();
      runShot(this, this.shot);
      this.render();
    } else {
      this.requestAnimationFrame((t) => this.frame(t));
    }
  }

  /** Fit the logical arena into the window without distorting it. */
  resize() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    const width = Math.round(FIELD.width * scale);
    const height = Math.round(FIELD.height * scale);
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    this.canvas.style.left = `${Math.round((window.innerWidth - width) / 2)}px`;
    this.canvas.style.top = `${Math.round((window.innerHeight - height) / 2)}px`;
  }

  /** The animation frame: a fixed-step simulation and a redraw. */
  frame(now) {
    const delta = Math.min(0.25, this.last === 0 ? STEP : (now - this.last) / 1000);
    this.last = now;
    this.accumulator += delta;
    while (this.accumulator >= STEP) {
      this.accumulator -= STEP;
      this.simulate(STEP);
    }
    this.render();
    this.requestAnimationFrame((t) => this.frame(t));
  }

  /** One simulation step, with the human controls or with the bots. */
  simulate() {
    this.time += STEP;
    if (this.title) {
      const started = this.controls.mouse.clicked || this.controls.anyKeyPressed;
      this.controls.endFrame();
      if (started) {
        this.sound.start();
        this.sound.bell();
        this.match.begin();
        this.title = false;
      }
      return [];
    }
    if (this.match.phase === PHASE.MATCH_END) {
      const again = this.controls.mouse.clicked || this.controls.anyKeyPressed;
      this.controls.endFrame();
      if (again) {
        this.match.begin();
        this.title = false;
      }
      return [];
    }

    const inputs = {
      ember: this.readInput('ember', this.match.ember, this.match.brine),
      brine: this.readInput('brine', this.match.brine, this.match.ember),
    };
    const events = this.match.step(inputs);
    this.reactTo(events);
    this.effects.update();
    this.controls.endFrame();
    return events;
  }

  /** Read a player's keys, or the bot's mind, and press the moves into the fighter's buffer. */
  readInput(which, fighter, opponent) {
    const input = this.botsPlay ? this.bots[which].read(fighter, opponent) : this.controls.read(which);
    if (this.controls.mouse.overlay) this.overlay = true;
    for (const action of ACTIONS) {
      if (input.pressed(action)) fighter.push(action);
    }
    return input;
  }

  /** Turn the events of a step into sparks, sounds and the shake. */
  reactTo(events) {
    for (const event of events) {
      if (event.type === 'hit') {
        this.effects.hit(event.contact, event.defender.data.colours.spark, event.move.knockdown);
        this.sound.hit(event.move.knockdown);
      } else if (event.type === 'block') {
        this.effects.block(event.contact, event.defender.data.colours.core);
        this.sound.block();
      } else if (event.type === 'guardBreak') {
        this.sound.guardBreak();
      } else if (event.type === 'ko') {
        this.sound.ko();
      } else if (event.type === 'start') {
        this.sound.bell();
      }
    }
  }

  /** Draw everything. */
  render() {
    const ctx = this.ctx;
    ctx.save();
    const shake = this.match.shake;
    if (shake > 0) {
      const wobble = Math.sin(this.time * 90) * shake;
      ctx.translate(wobble, Math.cos(this.time * 77) * shake * 0.5);
    }
    this.stage.draw(ctx, this.time);
    drawFighters(ctx, this.match, this.time, this.overlay);
    this.effects.draw(ctx);
    drawCards(ctx, this.match, this.time);
    ctx.restore();
    drawHud(ctx, this.match, this.time);
    if (this.title) this.drawTitle(ctx);
  }

  /** The title card. */
  drawTitle(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(6,9,13,0.78)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffb347';
    ctx.font = `800 84px ${FONT}`;
    ctx.fillText('EMBER & BRINE', FIELD.width / 2, 250);
    ctx.fillStyle = '#46d6cd';
    ctx.font = `600 26px ${FONT}`;
    ctx.fillText('a duel on the foundry catwalk', FIELD.width / 2, 292);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `500 18px ${FONT}`;
    ctx.fillText('EMBER: fast, short, hits hard    ·    BRINE: slow, long, owns the space', FIELD.width / 2, 344);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `500 16px ${FONT}`;
    ctx.fillText('EMBER — A D move · W jab · S swing · E lunge · SHIFT guard', FIELD.width / 2, 386);
    ctx.fillText('BRINE — arrows move · ↑ jab · ↓ swing · NUMPAD 3 lunge · NUMPAD 0 guard', FIELD.width / 2, 412);
    ctx.globalAlpha = 0.65 + 0.35 * Math.sin(this.time * 3);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 22px ${FONT}`;
    ctx.fillText('click or press any key to fight', FIELD.width / 2, 470);
    ctx.restore();
  }
}

const canvas = document.getElementById('game');
const game = new Game(canvas);
window.emberAndBrine = game;
