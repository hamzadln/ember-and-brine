// The sparks, the dust and the flashes that sell a hit.
//
// The particles are the part of the game the screenshots are judged on: a hit has to land on
// screen, at the exact point the two fighters touched, in the colour of the fighter who was hit.

export class Effects {
  constructor() {
    this.particles = [];
    this.flashes = [];
    this.rings = [];
  }

  /** Clear everything, for a new round. */
  clear() {
    this.particles.length = 0;
    this.flashes.length = 0;
    this.rings.length = 0;
  }

  /** A landed hit: a burst of sparks, a shock ring and a flash. */
  hit(contact, colour, heavy) {
    const count = heavy ? 22 : 13;
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + (heavy ? 0.2 : 0);
      const speed = (heavy ? 340 : 230) * (0.55 + ((i * 37) % 11) / 18);
      this.particles.push({
        x: contact.x,
        y: contact.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        life: 0,
        maxLife: 0.28 + ((i * 53) % 9) / 40,
        size: heavy ? 3.4 : 2.6,
        colour,
        gravity: 900,
        streak: true,
      });
    }
    this.rings.push({ x: contact.x, y: contact.y, life: 0, maxLife: 0.26, colour, heavy });
    this.flashes.push({ x: contact.x, y: contact.y, life: 0, maxLife: 0.14, colour, radius: heavy ? 44 : 30 });
  }

  /** A block: a flat, bright disc of sparks in front of the defender. */
  block(contact, colour) {
    for (let i = 0; i < 9; i += 1) {
      const angle = -Math.PI / 2 + (i / 9) * Math.PI * 1.2 - 0.6;
      this.particles.push({
        x: contact.x,
        y: contact.y,
        vx: Math.cos(angle) * 190,
        vy: Math.sin(angle) * 190,
        life: 0,
        maxLife: 0.2,
        size: 2.2,
        colour,
        gravity: 500,
        streak: true,
      });
    }
    this.flashes.push({ x: contact.x, y: contact.y, life: 0, maxLife: 0.12, colour, radius: 26 });
  }

  /** Dust kicked up by a step or a lunge. */
  dust(x, y, colour) {
    for (let i = 0; i < 5; i += 1) {
      this.particles.push({
        x: x + ((i * 29) % 13) - 6,
        y,
        vx: ((i % 2 === 0) ? 1 : -1) * (40 + (i * 17) % 40),
        vy: -20 - ((i * 13) % 30),
        life: 0,
        maxLife: 0.5,
        size: 3,
        colour,
        gravity: 120,
        streak: false,
      });
    }
  }

  /** Move every particle on. */
  update() {
    for (const p of this.particles) {
      p.life += 1 / 60;
      p.x += p.vx / 60;
      p.y += p.vy / 60;
      p.vy += p.gravity / 60;
      p.vx *= 0.97;
    }
    while (this.particles.length > 0 && this.particles[0].life > this.particles[0].maxLife) this.particles.shift();
    for (const f of this.flashes) f.life += 1 / 60;
    while (this.flashes.length > 0 && this.flashes[0].life > this.flashes[0].maxLife) this.flashes.shift();
    for (const r of this.rings) r.life += 1 / 60;
    while (this.rings.length > 0 && this.rings[0].life > this.rings[0].maxLife) this.rings.shift();
  }

  /** Draw the particles, the rings and the flashes. */
  draw(ctx) {
    for (const r of this.rings) {
      const t = r.life / r.maxLife;
      ctx.save();
      ctx.globalAlpha = (1 - t) * 0.85;
      ctx.strokeStyle = r.colour;
      ctx.lineWidth = (r.heavy ? 5 : 3) * (1 - t);
      ctx.beginPath();
      ctx.arc(r.x, r.y, 8 + t * (r.heavy ? 62 : 42), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    for (const f of this.flashes) {
      const t = f.life / f.maxLife;
      const gradient = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.radius * (0.6 + t));
      gradient.addColorStop(0, `rgba(255,255,255,${(1 - t) * 0.9})`);
      gradient.addColorStop(0.5, `${f.colour}66`);
      gradient.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.save();
      ctx.globalAlpha = 1 - t;
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.radius * (0.6 + t), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    for (const p of this.particles) {
      const t = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = t;
      ctx.fillStyle = p.colour;
      if (p.streak) {
        ctx.strokeStyle = p.colour;
        ctx.lineWidth = p.size;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx / 55, p.y - p.vy / 55);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * t + 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}
