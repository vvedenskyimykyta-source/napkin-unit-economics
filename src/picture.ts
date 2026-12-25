import coins from './coins.webp';

/** Draws the answer as a 1200×630 picture, so it can go to a chat or a deck. */
export async function drawPicture(p: { short: string; cost: string; got: string; gotLabel: string; pay: number; get: number }): Promise<Blob> {
  const c = document.createElement('canvas');
  c.width = 1200; c.height = 630;
  const x = c.getContext('2d')!;
  await document.fonts.load('800 80px Geologica');
  const img = new Image();
  img.src = coins;
  await img.decode();

  const g = x.createLinearGradient(0, 0, 0, 630);
  g.addColorStop(0, '#2B3CFF'); g.addColorStop(1, '#4B6BFF');
  x.fillStyle = g; x.fillRect(0, 0, 1200, 630);
  const text = (s: string, px: number, left: number, top: number, color = '#fff', weight = 800) => {
    x.font = `${weight} ${px}px Geologica, sans-serif`;
    x.letterSpacing = weight === 800 ? `${-px * 0.04}px` : '0px';
    x.fillStyle = color; x.fillText(s, left, top);
  };
  text('When does a customer', 44, 64, 104);
  text('pay you back?', 44, 64, 154);
  text(p.short, p.short.length > 14 ? 78 : 92, 60, 330, '#FFC21A');
  text('calc.nickvvedenskyi.com', 26, 64, 572, '#fff', 500);

  const w = 150;
  const stack = (n: number, left: number) => {
    if (n <= 0) return;
    const h = Math.min(1233, 130 + (Math.min(n, 25) - 1) * 45.9);
    x.drawImage(img, 0, 0, 404, h, left, 500 - (h * w) / 404, w, (h * w) / 404);
  };
  stack(p.pay, 720); stack(p.get, 955);
  x.fillStyle = '#fff'; x.beginPath(); x.roundRect(670, 492, 480, 200, 32); x.fill();
  text(p.cost, 40, 718, 556, '#0B1033'); text('you pay', 22, 718, 592, '#4A5278', 500);
  text(p.got, 40, 924, 556, '#0B1033'); text(p.gotLabel, 22, 924, 592, '#4A5278', 500);
  return new Promise((done, fail) => c.toBlob((b) => (b ? done(b) : fail(new Error('No picture'))), 'image/png'));
}
