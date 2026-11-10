import { useMemo, useState } from 'react';
import { useI18n } from '../i18n';
import { addRod } from '../services/rods';

/**
 * Add a rod by tapping, no typing needed: brand → series → length → casting weight.
 * The brand/series list only offers names (well-known spinning rod lines); the angler confirms length and weight from
 * the label on his rod (printed near the handle), so nothing is guessed. Free text stays possible for anything else.
 */
const BRANDS: Record<string, string[]> = {
  Shimano: ['Catana', 'Zodias', 'Expride', 'Yasei', 'Poison Adrena', 'Forcemaster'],
  Daiwa: ['Legalis', 'Ninja', 'Crossfire', 'Tatula', 'Ballistic', 'Prorex', 'Fuego'],
  'Abu Garcia': ['Vendetta', 'Veritas', 'Beast'],
  'Savage Gear': ['SG2', 'SG4'],
  Westin: ['W2', 'W3', 'W4', 'W6'],
  Berkley: ['Lightning Shock'],
  Caperlan: ['WXM 500'],
};
const LENGTHS = [180, 210, 240, 270, 300];
const WEIGHTS: [number, number][] = [[1, 7], [3, 15], [5, 20], [7, 28], [10, 30], [15, 40], [20, 60], [40, 100]];
const m = (cm: number) => `${(cm / 100).toFixed(2)} m`;

export default function RodPicker({ onAdded }: { onAdded: () => void }) {
  const { t } = useI18n();
  const [brand, setBrand] = useState('');
  const [series, setSeries] = useState('');
  const [free, setFree] = useState('');
  const [len, setLen] = useState<number | null>(null);
  const [w, setW] = useState<[number, number] | null>(null);
  const base = brand === '*' ? free.trim() : [brand, series].filter(Boolean).join(' ');
  const name = useMemo(() => [base, len ? m(len) : '', w ? `${w[0]}–${w[1]} g` : ''].filter(Boolean).join(' '), [base, len, w]);
  const ready = !!base && (brand === '*' || !!series);
  const reset = () => { setBrand(''); setSeries(''); setFree(''); setLen(null); setW(null); };
  const save = () => { if (addRod(name, w?.[0], w?.[1], len ?? undefined)) { reset(); onAdded(); } };
  return (
    <div className="rp">
      <p className="rp-step">{t('rp.brand')}</p>
      <div className="chiprow">
        {Object.keys(BRANDS).map((b) => <button key={b} className={brand === b ? 'on' : ''} onClick={() => { setBrand(b); setSeries(''); }}>{b}</button>)}
        <button className={brand === '*' ? 'on' : ''} onClick={() => { setBrand('*'); setSeries(''); }}>{t('rp.other')}</button>
      </div>
      {brand === '*' && <input className="rp-free" value={free} onChange={(e) => setFree(e.target.value)} placeholder={t('rp.freePh')} maxLength={40} autoFocus />}
      {brand && brand !== '*' && (
        <>
          <p className="rp-step">{t('rp.series')}</p>
          <div className="chiprow">{BRANDS[brand]!.map((s) => <button key={s} className={series === s ? 'on' : ''} onClick={() => setSeries(s)}>{s}</button>)}</div>
        </>
      )}
      {ready && (
        <>
          <p className="rp-step">{t('rp.length')}</p>
          <div className="chiprow">{LENGTHS.map((l) => <button key={l} className={len === l ? 'on' : ''} onClick={() => setLen(len === l ? null : l)}>{m(l)}</button>)}</div>
          <p className="rp-step">{t('rp.weight')}</p>
          <div className="chiprow">{WEIGHTS.map((x) => <button key={x.join()} className={w?.join() === x.join() ? 'on' : ''} onClick={() => setW(w?.join() === x.join() ? null : x)}>{x[0]}–{x[1]} g</button>)}</div>
          <p className="pn-legend">{t('rp.label')}</p>
          <button className="btn rp-save" onClick={save}>{t('rp.add', { name })}</button>
        </>
      )}
    </div>
  );
}
