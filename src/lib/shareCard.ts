/**
 * Instagram-story image (1080×1920) of one catch: photo, fish, size, the conditions and the Bisszyt hook with the
 * angler's invite link. Drawn on a canvas on the phone — no upload. The exact spot is NOT printed, only the lake
 * (anglers keep their spots to themselves).
 */
export interface CardData {
  photo?: Blob | null;
  species: string;
  lengthCm?: number | null;
  date: string;
  lake?: string | null;
  water?: number | null;
  air?: number | null;
  wind?: number | null;
  pressure?: number | null;
  bait?: string | null;
  angler?: string | null;
  link: string;
  labels: { water: string; air: string; wind: string; pressure: string; bait: string; by: string; join: string };
}

const W = 1080, H = 1920;
const loadImg = (src: string) => new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

export async function renderCard(d: CardData): Promise<Blob> {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  // background: the photo (cover) or a lake-blue gradient
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0d3b4f'); bg.addColorStop(1, '#06202b');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  if (d.photo) {
    const url = URL.createObjectURL(d.photo);
    try {
      const img = await loadImg(url);
      const k = Math.max(W / img.width, H / img.height);
      g.drawImage(img, (W - img.width * k) / 2, (H - img.height * k) / 2, img.width * k, img.height * k);
    } catch { /* keep gradient */ } finally { URL.revokeObjectURL(url); }
  }
  // readable text over any photo
  const shade = g.createLinearGradient(0, H * 0.45, 0, H);
  shade.addColorStop(0, 'rgba(0,0,0,0)'); shade.addColorStop(1, 'rgba(0,0,0,0.82)');
  g.fillStyle = shade; g.fillRect(0, 0, W, H);
  const top = g.createLinearGradient(0, 0, 0, 260);
  top.addColorStop(0, 'rgba(0,0,0,0.55)'); top.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = top; g.fillRect(0, 0, W, 260);

  g.fillStyle = '#fff';
  g.textBaseline = 'alphabetic';
  const font = (px: number, w = 700) => `${w} ${px}px -apple-system, "SF Pro Display", "Segoe UI", Roboto, sans-serif`;
  // brand row
  try { const ic = await loadImg('/icons/icon-192.png'); g.save(); g.beginPath(); g.roundRect(64, 72, 96, 96, 22); g.clip(); g.drawImage(ic, 64, 72, 96, 96); g.restore(); } catch { /* text only */ }
  g.font = font(54); g.fillText('Bisszyt', 184, 138);

  let y = H - 560;
  g.font = font(120, 800);
  g.fillText(d.species, 64, y);
  if (d.lengthCm) { const w = g.measureText(d.species).width; g.font = font(84, 600); g.fillText(`  ${d.lengthCm} cm`, 64 + w, y); }
  y += 74;
  g.font = font(42, 500); g.fillStyle = 'rgba(255,255,255,0.85)';
  g.fillText([d.date, d.lake].filter(Boolean).join(' · '), 64, y);

  // conditions chips
  const chips = [
    d.water != null ? `${d.labels.water} ${d.water.toFixed(1)}°` : null,
    d.air != null ? `${d.labels.air} ${d.air.toFixed(0)}°` : null,
    d.wind != null ? `${d.labels.wind} ${d.wind.toFixed(0)} km/h` : null,
    d.pressure != null ? `${d.pressure.toFixed(0)} hPa` : null,
  ].filter(Boolean) as string[];
  y += 60;
  let x = 64;
  g.font = font(38, 600);
  for (const ch of chips) {
    const w = g.measureText(ch).width + 48;
    if (x + w > W - 64) { x = 64; y += 84; }
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.roundRect(x, y, w, 68, 34); g.fill();
    g.fillStyle = '#fff'; g.fillText(ch, x + 24, y + 47);
    x += w + 16;
  }
  if (d.bait) { y += 112; g.font = font(40, 500); g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillText(`${d.labels.bait}: ${d.bait}`.slice(0, 48), 64, y); }

  // footer: who + link
  g.fillStyle = 'rgba(255,255,255,0.95)';
  g.font = font(38, 600);
  if (d.angler) g.fillText(`${d.labels.by} ${d.angler}`, 64, H - 150);
  g.font = font(34, 500); g.fillStyle = '#9fe3ff';
  g.fillText(`${d.labels.join} ${d.link.replace(/^https?:\/\//, '')}`, 64, H - 90);

  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('image'))), 'image/jpeg', 0.9));
}

/** Native share sheet with the image (iOS/Android), else download. */
export async function shareImage(blob: Blob, text: string): Promise<'shared' | 'saved'> {
  const file = blob instanceof File ? blob : new File([blob], blob.type === 'image/png' ? 'bisszyt.png' : 'bisszyt-fang.jpg', { type: blob.type || 'image/jpeg' });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.share && nav.canShare?.({ files: [file] })) { await nav.share({ files: [file], text }); return 'shared'; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return 'saved';
}
