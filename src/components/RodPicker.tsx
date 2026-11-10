import { useState } from 'react';
import { useI18n } from '../i18n';
import type { TKey } from '../i18n/tr';
import { addRod, type Rod } from '../services/rods';
import { TECHNIQUES } from '../fishing/tackle';
import { RIGS, type RigId } from '../fishing/species';
import { RigDrawing } from './Rigs';
import { rodFits } from './RigGuide';

/**
 * Add a rod with the three numbers that decide what it can do, read from the label near the handle:
 * brand · casting weight (g) · length (m). The model is optional. From these the app knows which methods fit.
 */
const BRANDS = ['Shimano', 'Daiwa', 'Abu Garcia', 'Savage Gear', 'Westin', 'Berkley', 'Caperlan', 'Penn', 'Fox Rage', 'Okuma'];
const WEIGHTS: [number, number][] = [[1, 7], [3, 15], [5, 21], [7, 28], [10, 30], [15, 40], [20, 60], [40, 100], [60, 180]];
const LENGTHS = [180, 198, 210, 240, 270, 300, 330];
const m = (cm: number) => `${(cm / 100).toFixed(2)} m`;
const num = (s: string) => { const n = Number(s.replace(',', '.')); return Number.isFinite(n) && s.trim() ? n : null; };

/** The rigs a rod can cast (casting weight overlaps the method's weight), most fitting first. */
export function rigsFor(r: Rod): RigId[] {
  const ok = TECHNIQUES.filter((x) => rodFits(r, x.weightG)).map((x) => x.rig);
  return RIGS.filter((rg) => ok.includes(rg));
}

export default function RodPicker({ onAdded }: { onAdded: () => void }) {
  const { t } = useI18n();
  const [brand, setBrand] = useState('');
  const [other, setOther] = useState(false);
  const [model, setModel] = useState('');
  const [lo, setLo] = useState(''); const [hi, setHi] = useState('');
  const [len, setLen] = useState('');
  const wLo = num(lo), wHi = num(hi), lCm = num(len) != null ? Math.round(num(len)! < 10 ? num(len)! * 100 : num(len)!) : null;
  // plausible values only (casting weight 0.5–300 g, rod 1.2–4.5 m)
  const wOk = wLo != null && wHi != null && wLo >= 0.5 && wHi <= 300 && wLo < wHi;
  const lOk = lCm != null && lCm >= 120 && lCm <= 450;
  const ready = !!brand.trim() && wOk && lOk;
  const name = [brand.trim(), model.trim(), lOk ? m(lCm!) : '', wOk ? `${wLo}–${wHi} g` : ''].filter(Boolean).join(' ');
  const preview: Rod | null = ready ? { id: 'x', name, castMinG: wLo!, castMaxG: wHi!, lengthCm: lCm! } : null;
  const save = () => { if (ready && addRod(name, wLo!, wHi!, lCm!)) { setBrand(''); setModel(''); setLo(''); setHi(''); setLen(''); setOther(false); onAdded(); } };
  return (
    <div className="rp">
      <p className="rp-step"><span>1</span>{t('rp.brand')}</p>
      <div className="chiprow">
        {BRANDS.map((b) => <button key={b} className={brand === b && !other ? 'on' : ''} onClick={() => { setBrand(b); setOther(false); }}>{b}</button>)}
        <button className={other ? 'on' : ''} onClick={() => { setOther(true); setBrand(''); }}>{t('rp.other')}</button>
      </div>
      {other && <input className="rp-free" value={brand} onChange={(e) => setBrand(e.target.value)} placeholder={t('rp.freePh')} maxLength={30} autoFocus />}
      <input className="rp-free" value={model} onChange={(e) => setModel(e.target.value)} placeholder={t('rp.modelPh')} maxLength={30} />

      <p className="rp-step"><span>2</span>{t('rp.weight')}</p>
      <div className="chiprow">{WEIGHTS.map((x) => <button key={x.join()} className={wLo === x[0] && wHi === x[1] ? 'on' : ''} onClick={() => { setLo(String(x[0])); setHi(String(x[1])); }}>{x[0]}–{x[1]} g</button>)}</div>
      <div className="rp-nums"><input inputMode="decimal" value={lo} onChange={(e) => setLo(e.target.value)} placeholder={t('rp.from')} aria-label={t('rp.from')} /><span>–</span><input inputMode="decimal" value={hi} onChange={(e) => setHi(e.target.value)} placeholder={t('rp.to')} aria-label={t('rp.to')} /><span>g</span></div>
      {(lo || hi) && !wOk && <p className="small rp-bad">{t('rp.badW')}</p>}

      <p className="rp-step"><span>3</span>{t('rp.length')}</p>
      <div className="chiprow">{LENGTHS.map((l) => <button key={l} className={lCm === l ? 'on' : ''} onClick={() => setLen((l / 100).toFixed(2))}>{m(l)}</button>)}</div>
      <div className="rp-nums"><input inputMode="decimal" value={len} onChange={(e) => setLen(e.target.value)} placeholder="2.40" aria-label={t('rp.length')} /><span>m</span></div>
      {len && !lOk && <p className="small rp-bad">{t('rp.badL')}</p>}

      <p className="pn-legend">{t('rp.label')}</p>
      {preview && (
        <div className="rp-prev">
          <b>{t('rp.fits')}</b>
          <RodFits rod={preview} />
        </div>
      )}
      <button className="btn rp-save" onClick={save} disabled={!ready}>{ready ? t('rp.add', { name }) : t('rp.need')}</button>
    </div>
  );
}

/** Picture row of the rigs this rod can cast. */
export function RodFits({ rod }: { rod: Rod }) {
  const { t } = useI18n();
  const rigs = rigsFor(rod);
  if (rod.castMinG == null || rod.castMaxG == null) return <p className="small muted">{t('rp.noWeight')}</p>;
  if (!rigs.length) return <p className="small muted">{t('rp.none')}</p>;
  return (
    <div className="rp-fits">
      {rigs.map((rg) => <span key={rg}><RigDrawing id={rg} /><small>{t(`rig.${rg}.name` as TKey)}</small></span>)}
    </div>
  );
}
