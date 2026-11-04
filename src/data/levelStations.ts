/**
 * BAFU lake-level stations (MEASURED), read from LINDAS on 2026-11-04:
 * subjects https://environment.ld.admin.ch/foen/hydro/lake/observation/{id}, station name, waterbody and WKT point.
 */
export interface LevelStation { id: string; name: string; water: string; lng: number; lat: number }
export const LEVEL_STATIONS: LevelStation[] = ([
  ['2043', 'Berlingen', 'Bodensee, Untersee', 9.01757, 47.67547], ['2074', 'Brissago', 'Lago Maggiore', 8.7109, 46.11812],
  ['2025', 'Brunnen', 'Vierwaldstättersee', 8.60378, 46.99347], ['2026', 'Chillon', 'Lac Léman', 6.92775, 46.41461],
  ['2137', 'Gelfingen', 'Baldeggersee', 8.2664, 47.20986], ['2028', 'Genève, Sécheron', 'Lac Léman', 6.15236, 46.21864],
  ['2154', 'Grandson', 'Lac de Neuchâtel', 6.64237, 46.80578], ['2082', 'Greifensee', 'Greifensee', 8.67354, 47.36521],
  ['2484', 'Lauerz, Chlostermatt', 'Lauerzersee', 8.59664, 47.03096], ['2007', 'Le Pont', 'Lac de Joux', 6.32402, 46.66534],
  ['2057', 'Les Brenets', 'Lac des Brenets', 6.70858, 47.08261], ['2208', 'Ligerz, Klein Twann', 'Bielersee', 7.1531, 47.09168],
  ['2022', 'Locarno', 'Lago Maggiore', 8.80429, 46.16363], ['2207', 'Luzern', 'Vierwaldstättersee', 8.31982, 47.05488],
  ['2097', 'Meisterschwanden', 'Hallwilersee', 8.22033, 47.29577], ['2101', 'Melide, Ferrera', 'Lago di Lugano', 8.94889, 45.96629],
  ['2118', 'Murg', 'Walensee', 9.21002, 47.11338], ['2004', 'Murten', 'Murtensee', 7.11692, 46.93075],
  ['2642', 'Neuchâtel, Nid-du-Crô', 'Lac de Neuchâtel', 6.95104, 46.9965], ['2081', 'Pfäffikon', 'Pfäffikersee', 8.77863, 47.36404],
  ['2021', 'Ponte Tresa', 'Lago di Lugano', 8.86032, 45.96879], ['2023', 'Ringgenberg', 'Brienzersee', 7.97554, 46.72993],
  ['2032', 'Romanshorn', 'Bodensee, Obersee', 9.38099, 47.56479], ['2088', 'Sarnen', 'Sarnersee', 8.24242, 46.88772],
  ['2014', 'Schmerikon', 'Zürichsee', 8.94008, 47.22477], ['2168', 'Sempach', 'Sempachersee', 8.18917, 47.13429],
  ['2072', 'Sils Baselgia', 'Silsersee', 9.75322, 46.43435], ['2073', 'Silvaplana', 'Silvaplanersee', 9.80238, 46.46007],
  ['2093', 'Spiez', 'Thunersee', 7.66456, 46.69674], ['2027', 'St-Prex', 'Lac Léman', 6.46114, 46.4828],
  ['2066', 'St. Moritz', 'St. Moritzersee', 9.84806, 46.49753], ['2031', 'Unterägeri', 'Aegerisee', 8.59183, 47.13797],
  ['2017', 'Zug', 'Zugersee', 8.51432, 47.16787], ['2209', 'Zürich', 'Zürichsee', 8.55046, 47.35477],
] as const).map(([id, name, water, lng, lat]) => ({ id, name, water, lng, lat }));
