import { useState } from 'react';
import QRCode from 'qrcode';
import { useI18n } from '../i18n';
import { shareImage } from '../lib/shareCard';

/**
 * A4 sheet (300 dpi) with 8 stickers: QR code to the angler's own invite link, so a friend who scans it is linked to him.
 * Printed at home on sticker paper or normal paper — for the tackle box, the car, the club notice board.
 */
const A4W = 2480, A4H = 3508, COLS = 2, ROWS = 4, M = 120;

export async function stickerSheet(link: string, l: { head: string; sub: string; scan: string; code: string }): Promise<Blob> {
  const c = document.createElement('canvas');
  c.width = A4W; c.height = A4H;
  const g = c.getContext('2d')!;
  g.fillStyle = '#fff'; g.fillRect(0, 0, A4W, A4H);
  const qr = document.createElement('canvas');
  await QRCode.toCanvas(qr, link, { width: 560, margin: 1, errorCorrectionLevel: 'M', color: { dark: '#06202b', light: '#ffffff' } });
  const icon = await new Promise<HTMLImageElement | null>((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = '/icons/icon-192.png'; });
  const cw = (A4W - M * 2) / COLS, ch = (A4H - M * 2) / ROWS;
  const font = (px: number, w = 700) => `${w} ${px}px -apple-system, "Segoe UI", Roboto, sans-serif`;
  for (let r = 0; r < ROWS; r++) for (let k = 0; k < COLS; k++) {
    const x = M + k * cw + 30, y = M + r * ch + 30, w = cw - 60, h = ch - 60;
    g.fillStyle = '#0d3b4f'; g.beginPath(); g.roundRect(x, y, w, h, 48); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x + 40, y + 120, 560, 560, 24); g.fill();
    g.drawImage(qr, x + 40, y + 120, 560, 560);
    if (icon) { g.save(); g.beginPath(); g.roundRect(x + 40, y + 30, 72, 72, 16); g.clip(); g.drawImage(icon, x + 40, y + 30, 72, 72); g.restore(); }
    g.fillStyle = '#fff'; g.font = font(56); g.fillText('Bisszyt', x + 130, y + 86);
    const tx = x + 640, tw = w - 680;
    const wrap = (s: string, px: number, wgt: number, top: number, color: string) => {
      g.font = font(px, wgt); g.fillStyle = color;
      const words = s.split(' '); let line = '', yy = top;
      for (const wd of words) { const tst = line ? `${line} ${wd}` : wd; if (g.measureText(tst).width > tw && line) { g.fillText(line, tx, yy); line = wd; yy += px * 1.25; } else line = tst; }
      if (line) g.fillText(line, tx, yy);
      return yy + px * 1.25;
    };
    let yy = wrap(l.head, 60, 800, y + 190, '#ffffff');
    yy = wrap(l.sub, 36, 500, yy + 10, 'rgba(255,255,255,0.85)');
    yy = wrap(l.scan, 36, 700, yy + 18, '#9fe3ff');
    wrap(l.code, 32, 500, Math.min(yy + 12, y + h - 36), 'rgba(255,255,255,0.75)');
  }
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('image'))), 'image/png'));
}

export default function Stickers({ link, code }: { link: string; code: string }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const go = async () => {
    setBusy(true); setMsg('');
    try {
      const b = await stickerSheet(link, { head: t('st.head'), sub: t('st.sub'), scan: t('st.scan'), code: t('st.code', { code }) });
      const r = await shareImage(new File([b], 'bisszyt-aufkleber.png', { type: 'image/png' }), t('st.share'));
      setMsg(r === 'saved' ? t('st.saved') : '');
    } catch (e) { if (!(e instanceof DOMException && e.name === 'AbortError')) setMsg(t('sc.fail')); }
    setBusy(false);
  };
  return (
    <div className="st-box">
      <button className="btn-ghost" disabled={busy} onClick={() => void go()}>{busy ? t('sc.busy') : t('st.cta')}</button>
      <p className="pn-legend">{t('st.hint')}</p>
      {msg && <p className="small muted">{msg}</p>}
    </div>
  );
}
