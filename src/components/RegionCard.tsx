import { useEffect, useState } from 'react';
import { useI18n } from '../i18n';
import type { Region } from '../region/region';
import { hasBathy } from '../services/bathy';
import { rulesForRegion } from '../fishing/lakes';

/**
 * What the app knows for a place — shown before saving a spot and on the spot's data page,
 * so nobody mistakes a missing source for a measured value.
 */
export function RegionFacts({ r, compact }: { r: Region; compact?: boolean }) {
  const { t } = useI18n();
  const [depth, setDepth] = useState<boolean | null>(null);
  // a grid's rectangle also covers land around the lake — only a point on or at a lake counts
  useEffect(() => { if (!r.lake) { setDepth(false); return; } hasBathy(r.lat, r.lng).then(setDepth).catch(() => setDepth(false)); }, [r.lat, r.lng, r.lake]);
  const rules = rulesForRegion(r, r.lat, r.lng);
  const rows: { ok: boolean | null; label: string; value: string }[] = [
    { ok: !!r.lake, label: t('rg.lake'), value: r.lake ? `${r.lake.name}${r.lake.km2 ? ` · ${r.lake.km2} km²` : ''}${r.lake.maxDepth ? ` · ${t('rg.max', { m: r.lake.maxDepth })}` : ''}` : t('rg.noLake') },
    { ok: true, label: t('rg.forecast'), value: t('rg.forecastV') },
    { ok: !!r.station, label: t('rg.wind'), value: r.station ? t('rg.windV', { name: r.station.name, km: r.station.distKm.toFixed(0) }) : t('rg.windNone') },
    { ok: !!r.waterModel, label: t('rg.water'), value: !r.waterModel ? t('rg.waterNone') : r.waterModel.kind === '3d' ? t('rg.water3d') : t('rg.water1d') },
    { ok: !!r.level, label: t('rg.level'), value: r.level ? t('rg.levelV', { name: r.level.name }) : r.lake?.alt ? t('rg.levelNominal', { m: r.lake.alt }) : t('rg.levelNone') },
    { ok: depth, label: t('rg.depth'), value: depth == null ? '…' : depth ? t('rg.depthYes') : t('rg.depthNo') },
    { ok: r.shore ? true : null, label: t('rg.shore'), value: r.shore?.shoreFacing != null ? t('rg.shoreV', { deg: Math.round(r.shore.shoreFacing) }) : '—' },
    { ok: !!rules, label: t('rg.rules'), value: rules ? t('rg.rulesYes', { stand: rules.stand }) : t('rg.rulesNo') },
  ];
  return (
    <ul className={`rg ${compact ? 'rg-c' : ''}`}>
      {rows.map((x) => (
        <li key={x.label} className={x.ok === true ? 'ok' : x.ok === false ? 'no' : 'na'}>
          <i aria-hidden="true" />
          <span>{x.label}</span>
          <b>{x.value}</b>
        </li>
      ))}
    </ul>
  );
}
