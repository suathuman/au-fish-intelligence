/** Place / lake search via the official swisstopo GeoAdmin SearchServer (Swiss gazetteer, municipalities, postcodes). */
export interface Place { label: string; kind: string; lat: number; lng: number; bbox: [number, number, number, number] | null }

const DROP = /Ausfahrt|Einfahrt|Verzweigung|Anschluss|Gebaeude|Gebäude|Raststätte|Tunnel/i;
const KIND: Record<string, string> = { gg25: 'Gemeinde', zipcode: 'PLZ', gazetteer: 'Ort' };
const strip = (s: string) => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

export async function searchPlaces(q: string, signal?: AbortSignal): Promise<Place[]> {
  if (q.trim().length < 2) return [];
  const u = `https://api3.geo.admin.ch/rest/services/api/SearchServer?type=locations&origins=gazetteer,gg25,zipcode&sr=4326&limit=12&searchText=${encodeURIComponent(q.trim())}`;
  const r = await fetch(u, { signal });
  if (!r.ok) throw new Error(`search HTTP ${r.status}`);
  const j = (await r.json()) as { results: { attrs: { label: string; lat: number; lon: number; origin: string; geom_st_box2d?: string } }[] };
  const seen = new Set<string>();
  return j.results.map(({ attrs: a }) => {
    const m = a.geom_st_box2d?.match(/BOX\(([\d.]+) ([\d.]+),([\d.]+) ([\d.]+)\)/);
    const label = strip(a.label);
    const kind = (a.label.match(/<i>([^<]+)<\/i>/)?.[1] ?? a.origin).trim();
    return { label: label.replace(kind, '').trim(), kind, lat: a.lat, lng: a.lon, bbox: m ? [+m[2], +m[1], +m[4], +m[3]] as [number, number, number, number] : null };
  }).filter((p) => {
    if (DROP.test(p.kind)) return false; // motorway exits, junctions, single buildings — not useful for anglers
    const k = p.label; if (seen.has(k)) return false; seen.add(k); return Number.isFinite(p.lat);
  }).map((p) => ({ ...p, kind: KIND[p.kind] ?? p.kind }));
}
