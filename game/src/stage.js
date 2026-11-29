// The stage: a dead foundry, a catwalk over the pit, and the heat still glowing below.
//
// The stage is deliberately dark and low-contrast. It must read as a place without ever competing
// with the two fighters for the eye, so the fighters stay the brightest things on the screen.

import { DECK_BAND, DECK_Y, FIELD, PALETTE } from './config.js';
import { between, makeRandom } from './random.js';

/** The background pieces, built once so they never flicker between frames. */
export class Stage {
  constructor(seed = 7) {
    const next = makeRandom(seed);
    this.arches = [];
    for (let i = 0; i < 7; i += 1) {
      this.arches.push({ x: 40 + i * 182, width: 118 + Math.floor(between(next, 0, 40)), height: 250 + Math.floor(between(next, 0, 110)) });
    }
    this.chains = [
      { x: 196, length: 150, phase: 0.0 },
      { x: 612, length: 236, phase: 1.7 },
      { x: 1068, length: 118, phase: 3.1 },
    ];
    this.embers = [];
    for (let i = 0; i < 46; i += 1) {
      this.embers.push({
        x: between(next, 0, FIELD.width),
        y: between(next, DECK_Y + 20, FIELD.height),
        speed: between(next, 16, 58),
        drift: between(next, -14, 14),
        size: between(next, 1.1, 2.8),
        phase: between(next, 0, Math.PI * 2),
      });
    }
  }

  /** Draw the whole stage. `time` is the seconds since the match began. */
  draw(ctx, time) {
    this.drawWall(ctx);
    this.drawArches(ctx, time);
    this.drawGantry(ctx, time);
    this.drawChains(ctx, time);
    this.drawPit(ctx, time);
    this.drawDeck(ctx);
    this.drawEmbers(ctx, time);
  }

  /** The foundry wall behind everything. */
  drawWall(ctx) {
    const gradient = ctx.createLinearGradient(0, 0, 0, DECK_Y);
    gradient.addColorStop(0, PALETTE.wall);
    gradient.addColorStop(0.62, PALETTE.wallLit);
    gradient.addColorStop(1, '#101722');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, DECK_Y + 2);
  }

  /** The furnace arches of the far wall. */
  drawArches(ctx, time) {
    ctx.save();
    for (const arch of this.arches) {
      const glow = 0.05 + 0.03 * Math.sin(time * 0.7 + arch.x);
      ctx.fillStyle = PALETTE.arch;
      ctx.beginPath();
      ctx.moveTo(arch.x, DECK_Y);
      ctx.lineTo(arch.x, DECK_Y - arch.height + arch.width / 2);
      ctx.arc(arch.x + arch.width / 2, DECK_Y - arch.height + arch.width / 2, arch.width / 2, Math.PI, 0);
      ctx.lineTo(arch.x + arch.width, DECK_Y);
      ctx.closePath();
      ctx.fill();
      const inner = ctx.createLinearGradient(0, DECK_Y - arch.height, 0, DECK_Y);
      inner.addColorStop(0, `rgba(255,122,47,${glow})`);
      inner.addColorStop(1, 'rgba(255,122,47,0)');
      ctx.fillStyle = inner;
      ctx.fillRect(arch.x + 10, DECK_Y - arch.height + arch.width / 2, arch.width - 20, arch.height - arch.width / 2);
    }
    ctx.restore();
  }

  /** The pipe across the roof of the foundry, and the two lamps that hang from it. */
  drawGantry(ctx, time) {
    const y = 118;
    ctx.save();
    ctx.fillStyle = '#141a24';
    ctx.fillRect(0, y, FIELD.width, 22);
    ctx.fillStyle = '#1d2531';
    ctx.fillRect(0, y, FIELD.width, 5);
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = '#2b3644';
    for (let x = 40; x < FIELD.width; x += 96) ctx.fillRect(x, y + 7, 10, 8);
    ctx.restore();

    for (const lamp of [230, 1010]) {
      ctx.save();
      ctx.strokeStyle = 'rgba(150,165,185,0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lamp, y + 22);
      ctx.lineTo(lamp, y + 56);
      ctx.stroke();
      ctx.fillStyle = '#2b3644';
      ctx.beginPath();
      ctx.moveTo(lamp - 26, y + 86);
      ctx.lineTo(lamp - 12, y + 56);
      ctx.lineTo(lamp + 12, y + 56);
      ctx.lineTo(lamp + 26, y + 86);
      ctx.closePath();
      ctx.fill();
      const flicker = 0.16 + 0.03 * Math.sin(time * 2.3 + lamp);
      const glow = ctx.createRadialGradient(lamp, y + 92, 4, lamp, y + 92, 190);
      glow.addColorStop(0, `rgba(255,196,120,${flicker + 0.12})`);
      glow.addColorStop(1, 'rgba(255,196,120,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lamp, y + 92, 190, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  /** The chains that hang from the roof and sway in the heat. */
  drawChains(ctx, time) {
    ctx.save();
    ctx.strokeStyle = 'rgba(120,138,160,0.22)';
    ctx.lineWidth = 2;
    for (const chain of this.chains) {
      const sway = Math.sin(time * 0.5 + chain.phase) * 9;
      ctx.beginPath();
      ctx.moveTo(chain.x, 0);
      ctx.quadraticCurveTo(chain.x + sway * 0.5, chain.length * 0.6, chain.x + sway, chain.length);
      ctx.stroke();
      ctx.fillStyle = 'rgba(120,138,160,0.24)';
      ctx.beginPath();
      ctx.arc(chain.x + sway, chain.length + 5, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /** The pit below the catwalk, and the heat coming out of it. */
  drawPit(ctx, time) {
    const gradient = ctx.createLinearGradient(0, DECK_Y + DECK_BAND, 0, FIELD.height);
    gradient.addColorStop(0, PALETTE.pit);
    gradient.addColorStop(1, '#05070a');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, DECK_Y + DECK_BAND - 2, FIELD.width, FIELD.height - DECK_Y);

    const pulse = 0.42 + 0.08 * Math.sin(time * 1.3);
    const glow = ctx.createRadialGradient(FIELD.width / 2, FIELD.height + 40, 20, FIELD.width / 2, FIELD.height + 40, 620);
    glow.addColorStop(0, `rgba(255,122,47,${pulse})`);
    glow.addColorStop(0.45, `rgba(194,59,18,${pulse * 0.45})`);
    glow.addColorStop(1, 'rgba(194,59,18,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, DECK_Y + DECK_BAND - 2, FIELD.width, FIELD.height - DECK_Y);

    ctx.save();
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = PALETTE.molten;
    for (let i = 0; i < 3; i += 1) {
      const y = DECK_Y + DECK_BAND + 26 + i * 24;
      const wobble = Math.sin(time * 0.9 + i) * 14;
      ctx.fillRect(0, y + wobble, FIELD.width, 2);
    }
    ctx.globalAlpha = 0.5;
    const heat = ctx.createLinearGradient(0, DECK_Y + DECK_BAND, 0, DECK_Y + DECK_BAND + 46);
    heat.addColorStop(0, 'rgba(255,150,70,0.55)');
    heat.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = heat;
    ctx.fillRect(0, DECK_Y + DECK_BAND, FIELD.width, 46);
    ctx.restore();
  }

  /** The catwalk the fighters stand on. */
  drawDeck(ctx) {
    ctx.fillStyle = PALETTE.deck;
    ctx.fillRect(0, DECK_Y, FIELD.width, DECK_BAND);
    ctx.fillStyle = PALETTE.deckEdge;
    ctx.fillRect(0, DECK_Y, FIELD.width, 3);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(0, DECK_Y + DECK_BAND - 4, FIELD.width, 4);
    ctx.save();
    ctx.globalAlpha = 0.12;
    ctx.strokeStyle = '#8fa4bd';
    ctx.lineWidth = 1;
    for (let x = 0; x < FIELD.width; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, DECK_Y + 4);
      ctx.lineTo(x + 22, DECK_Y + DECK_BAND - 5);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Embers drifting up out of the pit. */
  drawEmbers(ctx, time) {
    ctx.save();
    for (const ember of this.embers) {
      const span = FIELD.height - (DECK_Y + 20);
      const cycle = (time * ember.speed + ember.y) % span;
      const y = FIELD.height - cycle;
      const x = ember.x + Math.sin(time * 1.1 + ember.phase) * ember.drift;
      const alpha = Math.max(0, 0.5 - cycle / span) * 0.7;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = cycle > span * 0.6 ? PALETTE.molten : PALETTE.moltenDeep;
      ctx.beginPath();
      ctx.arc(x, y, ember.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
