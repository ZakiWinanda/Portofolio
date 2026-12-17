/**
 * Generates cached procedural studio textures for Layer 2 material cycling:
 * 1. Soap foam & iridescent bubbles ("busa")
 * 2. Festive metallic decorative balloons & ornaments ("balon hiasan")
 */

function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function createFoamTextureCanvas(width = 960, height = 540) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const rand = seededRandom(4217);

  // Soft pearl-white creamy foam base
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#eef4f8');
  bg.addColorStop(0.5, '#ffffff');
  bg.addColorStop(1, '#dfe8ef');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Soft cloudy foam depth patches
  for (let i = 0; i < 90; i++) {
    const x = rand() * width;
    const y = rand() * height;
    const r = 28 + rand() * 72;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
    g.addColorStop(0.65, 'rgba(218, 232, 242, 0.55)');
    g.addColorStop(1, 'rgba(185, 205, 220, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Packed 3D soap bubbles with iridescent thin-film rims and specular crescents
  const iridescence = [
    'rgba(120, 230, 255, 0.55)',
    'rgba(255, 160, 235, 0.50)',
    'rgba(190, 255, 160, 0.50)',
    'rgba(255, 220, 140, 0.45)',
  ];

  for (let i = 0; i < 240; i++) {
    const x = rand() * width;
    const y = rand() * height;
    const r = 7 + Math.pow(rand(), 1.8) * 34;

    // Subtle shadow underneath bubble
    ctx.fillStyle = 'rgba(130, 155, 175, 0.22)';
    ctx.beginPath();
    ctx.arc(x + r * 0.08, y + r * 0.12, r * 1.02, 0, Math.PI * 2);
    ctx.fill();

    // Bubble sphere fill with soft translucent center
    const rimTint = iridescence[Math.floor(rand() * iridescence.length)];
    const sphere = ctx.createRadialGradient(
      x - r * 0.3,
      y - r * 0.3,
      r * 0.08,
      x,
      y,
      r
    );
    sphere.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
    sphere.addColorStop(0.55, 'rgba(240, 248, 255, 0.65)');
    sphere.addColorStop(0.84, rimTint);
    sphere.addColorStop(1, 'rgba(255, 255, 255, 0.92)');

    ctx.fillStyle = sphere;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    // Crisp studio highlight dot
    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.34, y - r * 0.34, r * 0.24, r * 0.13, -Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();
  }

  return canvas;
}

export function createOrnamentTextureCanvas(width = 960, height = 540) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const rand = seededRandom(8931);

  ctx.fillStyle = '#0e0b14';
  ctx.fillRect(0, 0, width, height);

  const palettes = [
    ['#fff3b0', '#f5b700', '#7a4b00'], // Metallic gold
    ['#ffe0ee', '#e84393', '#5c0e35'], // Rose foil
    ['#d7fff1', '#00cec9', '#054f52'], // Electric teal foil
    ['#eef5ff', '#6c5ce7', '#251a6b'], // Iridescent violet
    ['#f5ffd1', '#c8ff00', '#3d5200'], // Acid lime foil
    ['#fff2ec', '#ff6b4a', '#6b1808'], // Coral chrome
  ];

  // Dense overlapping glossy ornament balloons
  for (let i = 0; i < 115; i++) {
    const x = rand() * width;
    const y = rand() * height;
    const r = 18 + rand() * 44;
    const [hi, mid, dark] = palettes[Math.floor(rand() * palettes.length)];

    // Ambient shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.arc(x + r * 0.1, y + r * 0.14, r * 1.04, 0, Math.PI * 2);
    ctx.fill();

    const grad = ctx.createRadialGradient(
      x - r * 0.35,
      y - r * 0.35,
      r * 0.06,
      x,
      y,
      r
    );
    grad.addColorStop(0, hi);
    grad.addColorStop(0.42, mid);
    grad.addColorStop(0.88, dark);
    grad.addColorStop(1, '#120f18');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    // Glossy studio window reflection
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.35, y - r * 0.35, r * 0.25, r * 0.12, -Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Festive 4-point metallic star glints & confetti ribbons
  for (let i = 0; i < 42; i++) {
    const x = rand() * width;
    const y = rand() * height;
    const size = 4 + rand() * 8;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255, 245, 190, 0.9)' : 'rgba(255, 255, 255, 0.9)';
    ctx.beginPath();
    for (let p = 0; p < 8; p++) {
      const ang = (p * Math.PI) / 4;
      const rad = p % 2 === 0 ? size : size * 0.28;
      if (p === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  return canvas;
}
