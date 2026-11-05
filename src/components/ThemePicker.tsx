import { useState } from 'react';
import { useI18n } from '../i18n';
import type { TKey } from '../i18n/tr';
import { THEMES, applyTheme, initialTheme, type Theme } from '../lib/theme';
import { IcCheck } from './icons';

const SW: Record<Theme, [string, string, string]> = {
  alpine: ['#f2f6fb', '#4cb0fa', '#0a7cff'], lagoon: ['#05262c', '#2fe3c4', '#ffb35c'], sunset: ['#16112a', '#ff8a3d', '#ff4d8d'],
  glacier: ['#eaf4f1', '#19b49c', '#0b9a86'], classic: ['#081621', '#6fc3e8', '#5bd6a0'],
};

/** Colour theme swatches; the choice is stored on this device. */
export default function ThemePicker() {
  const { t } = useI18n();
  const [cur, setCur] = useState<Theme>(initialTheme);
  return (
    <div className="thp" role="radiogroup" aria-label={t('set.theme')}>
      <span className="thp-l">{t('set.theme')}</span>
      <div className="thp-row">
        {THEMES.map((th) => (
          <button key={th} role="radio" aria-checked={cur === th} className={cur === th ? 'on' : ''} onClick={() => { applyTheme(th, true); setCur(th); }}>
            <i style={{ background: `linear-gradient(135deg, ${SW[th][0]} 0 45%, ${SW[th][1]} 45% 75%, ${SW[th][2]} 75%)` }}>{cur === th && <IcCheck size={14} />}</i>
            <span>{t(`th.${th}` as TKey)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
