// Fish silhouettes, drawn from each species' shape and colours so a sprat,
// a ray and an eel read differently underwater and on the catch card.
// `wag` is the tail-beat phase; the body bends with it.
const SHAPES = {
  slim: { length: 54, height: 15, tail: 16 },
  deep: { length: 48, height: 30, tail: 15 },
  stout: { length: 58, height: 24, tail: 15 },
  eel: { length: 74, height: 11, tail: 10 },
  ray: { length: 66, height: 34, tail: 30 },
};

export function drawFish(ctx, fish, x, y, scale = 1) {
  const s = fish.species;
  const shape = SHAPES[s.shape] || SHAPES.slim;
  const wag = Math.sin(fish.phase) * 0.16;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(fish.dir * scale * (fish.size || 1), scale * (fish.size || 1));
  ctx.rotate(wag * 0.35);
  const L = shape.length;
  const H = shape.height;

  // Tail fin, beating opposite the body bend.
  ctx.fillStyle = s.fin;
  ctx.beginPath();
  ctx.moveTo(-L / 2 + 4, 0);
  ctx.lineTo(-L / 2 - shape.tail, -H * 0.62 + wag * 22);
  ctx.lineTo(-L / 2 - shape.tail * 0.55, wag * 10);
  ctx.lineTo(-L / 2 - shape.tail, H * 0.62 + wag * 22);
  ctx.closePath();
  ctx.fill();

  // Body: a pointed ellipse, belly lighter than the back.
  const grad = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
  grad.addColorStop(0, s.body);
  grad.addColorStop(0.62, s.body);
  grad.addColorStop(1, s.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(L / 2, 0);
  ctx.quadraticCurveTo(L * 0.18, -H / 2, -L / 2, -H * 0.12);
  ctx.quadraticCurveTo(-L * 0.2, H / 2, L / 2, 0);
  ctx.fill();

  if (s.shape === 'ray') {
    // Wing flare and a whip tail with a pale moon spot.
    ctx.fillStyle = s.body;
    ctx.beginPath();
    ctx.moveTo(6, -2);
    ctx.quadraticCurveTo(-16, -H * 0.95, -L / 2 - 6, -H * 0.3);
    ctx.quadraticCurveTo(-8, H * 0.1, 6, 2);
    ctx.fill();
    ctx.strokeStyle = s.fin;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-L / 2, 2);
    ctx.quadraticCurveTo(-L / 2 - 26, 10 + wag * 18, -L / 2 - 44, 4 + wag * 26);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,250,220,0.9)';
    ctx.beginPath();
    ctx.arc(-4, -H * 0.22, 4.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dorsal fin and side stripes for the patterned species.
  ctx.fillStyle = s.fin;
  ctx.beginPath();
  ctx.moveTo(2, -H / 2 + 2);
  ctx.quadraticCurveTo(-8, -H / 2 - H * 0.34, -20, -H / 2 + 3);
  ctx.closePath();
  ctx.fill();
  if (s.id === 'mackerel' || s.id === 'perch' || s.id === 'trout') {
    ctx.strokeStyle = 'rgba(20,30,40,0.35)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i += 1) {
      const sx = L * 0.22 - i * 11;
      ctx.beginPath();
      ctx.moveTo(sx, -H * 0.34);
      ctx.quadraticCurveTo(sx - 4, 0, sx, H * 0.3);
      ctx.stroke();
    }
  }
  if (s.id === 'comet' || s.id === 'koi') {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(4, -H * 0.1, 10, H * 0.24, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Gill curve and eye.
  ctx.strokeStyle = 'rgba(20,30,40,0.4)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(L * 0.3, 0, H * 0.34, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = '#14202a';
  ctx.beginPath();
  ctx.arc(L * 0.36, -H * 0.12, Math.max(2, H * 0.09), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(L * 0.36 + 1, -H * 0.12 - 1, 1.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
