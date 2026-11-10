import { useI18n } from '../i18n';
import { PLANS } from '../lib/plans';
import { SETS, lineTotal } from '../data/gear';

/** What inviting friends is worth, computed from the real prices (15 % of each payment, rounded per payment). */
const REF = 0.15;
const perMonthly = Math.round(PLANS.monthly.chf * REF * 100) / 100; // 2.24 per monthly payment (14.90)
const perYearly = Math.round(PLANS.yearly.chf * REF * 100) / 100;   // 13.35 per yearly payment (89.–)
const dropshot = lineTotal(SETS.find((s) => s.tech === 'e-dropshot')!.items); // accessories set

export default function InviteMath() {
  const { t } = useI18n();
  const rows = [5, 10, 20, 50];
  const f = (v: number) => `CHF ${new Intl.NumberFormat("de-CH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v)}`;
  return (
    <section className="im">
      <b>{t('im.title')}</b>
      <table className="im-t">
        <thead><tr><th>{t('im.friends')}</th><th>{t('im.monthlyPlan')}</th><th>{t('im.yearlyPlan')}</th></tr></thead>
        <tbody>{rows.map((n) => (
          <tr key={n}><td>{n}</td>
            <td>{f(n * perMonthly)}<small> / {t('pro.month')}</small><br /><small className="muted">{f(n * perMonthly * 12)} / {t('pro.year')}</small></td>
            <td>{f(n * perYearly)}<small> / {t('pro.year')}</small></td></tr>
        ))}</tbody>
      </table>
      <p className="small">{t('im.sets', { n: Math.floor((10 * perMonthly * 12) / dropshot), set: f(dropshot) })}</p>
      <p className="pn-legend">{t('im.note', { m: f(perMonthly), y: f(perYearly) })}</p>
    </section>
  );
}
