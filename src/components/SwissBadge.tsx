import { useI18n } from '../i18n';

/** Swiss flag (square, cross arms 1/6 longer than wide) + "made for Swiss lakes". */
export function SwissFlag({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" role="img" aria-label="Schweiz" className="ch-flag">
      <rect width="32" height="32" rx="4" fill="#da291c" />
      <rect x="13" y="6" width="6" height="20" fill="#fff" />
      <rect x="6" y="13" width="20" height="6" fill="#fff" />
    </svg>
  );
}
export default function SwissBadge() {
  const { t } = useI18n();
  return <span className="ch-badge"><SwissFlag /> {t('ch.made')}</span>;
}
