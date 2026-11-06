import { useState } from 'react';
import { useI18n } from '../i18n';
import { IcShare } from './icons';
import { firstName, useProfile } from '../lib/profile';

const URL = 'https://au-fish-intelligence.pages.dev/';

/** Word of mouth: send the app to a fishing friend (native share sheet, copy as fallback). */
export default function ShareApp({ compact }: { compact?: boolean }) {
  const { t } = useI18n();
  const p = useProfile();
  const [done, setDone] = useState(false);
  const text = firstName(p) ? t('share.textName', { name: firstName(p) }) : t('share.text');
  const go = async () => {
    try {
      if (navigator.share) { await navigator.share({ title: 'Bisszyt', text, url: URL }); return; }
      await navigator.clipboard.writeText(`${text} ${URL}`); setDone(true); setTimeout(() => setDone(false), 2500);
    } catch { /* closed by the user */ }
  };
  return (
    <button className={compact ? 'btn-ghost share-btn' : 'btn share-btn'} onClick={go}>
      <IcShare size={16} /> {done ? t('share.copied') : t('share.cta')}
    </button>
  );
}
