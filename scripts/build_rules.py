"""
Turn the source-checked research files (scripts/data/rules_*.json, species_lakes.json — every value carries
its official source URL, document date and a verbatim quote) into the compact app data file src/data/rulesCH.json.
Manual additions here are limited to: the lake ↔ VECTOR25 gkz mapping and a machine-readable form of the
legal-hours sentence that is quoted verbatim next to it.
"""
import json, re, glob, os
D = os.path.join(os.path.dirname(__file__), 'data')

# lake (+part) → app key, VECTOR25 gkz, optional position filter, machine-readable hours (verbatim text kept alongside)
W = lambda s, w: {'kind': 'window', 'summer': s, 'winter': w}            # allowed [from,to) local hours
BAN = lambda *p: {'kind': 'ban', 'periods': [{'from': a, 'to': b, 'ban': c} for a, b, c in p]}  # banned hours per date range
SUN = lambda before, after: {'kind': 'sun', 'before': before, 'after': after}  # minutes around sunrise/sunset
MAP = {
  ('Zürichsee', 'Kanton ZH'): ('zurichsee', 9050, None, W([4, 23], [5, 22])),
  ('Zürichsee', 'Obersee'): (None, None, None, None),  # same 2025 rules as ZH part → merged into zurichsee (see notes)
  ('Walensee', ''): ('walensee', 9267, None, W([4, 23], [5, 22])),
  ('Greifensee', ''): ('greifensee', 9040, None, None),
  ('Pfäffikersee', ''): ('pfaeffikersee', 9022, None, None),
  ('Türlersee', ''): ('tuerlersee', 9012, None, None),
  ('Zugersee', ''): ('zugersee', 9175, None, BAN(['03-01', '10-31', [23, 3]], ['11-01', '02-29', [20, 5]])),
  ('Ägerisee', ''): ('aegerisee', 9270, None, BAN(['03-01', '10-31', [23, 3]], ['11-01', '02-29', [20, 5]])),
  ('Vierwaldstättersee', ''): ('vierwaldstaettersee', 9179, None, BAN(['03-01', '10-31', [22, 4]], ['11-01', '02-29', [20, 6]])),
  ('Sempachersee', ''): ('sempachersee', 9163, None, SUN(60, 60)),
  ('Baldeggersee', ''): ('baldeggersee', 9157, None, None),
  ('Hallwilersee', ''): ('hallwilersee', 9172, None, None),
  ('Sarnersee', ''): ('sarnersee', 9239, None, BAN(['03-01', '10-31', [0, 4]], ['11-01', '02-29', [20, 6]])),
  ('Lauerzersee', ''): ('lauerzersee', 9226, None, W([4, 23], [4, 23])),
  ('Sihlsee', ''): ('sihlsee', 9216, None, None),
  ('Bodensee', 'Obersee'): ('bodensee-obersee', 9326, {'lngMin': 9.13}, SUN(60, 60)),
  ('Bodensee', 'Untersee'): ('bodensee-untersee', 9326, {'lngMax': 9.13}, SUN(0, 0)),
  ('Thunersee', ''): ('thunersee', 9073, None, W([5, 24], [6, 20])),
  ('Brienzersee', ''): ('brienzersee', 9089, None, W([5, 24], [6, 20])),
  ('Bielersee', ''): ('bielersee', 9148, None, W([5, 24], [6, 20])),
  ('Wohlensee', ''): ('wohlensee', 9059, None, W([5, 24], [6, 20])),
  ('Lac de Neuchâtel', ''): ('neuchatel', 9151, None, {'kind': 'any'}),
  ('Murtensee', ''): ('murtensee', 9294, None, W([4, 22], [6, 19])),
  ('Lac de la Gruyère', ''): ('gruyere', 9276, None, W([5, 24], [6, 20])),
  ('Schiffenensee', ''): ('schiffenensee', 9285, None, W([5, 24], [6, 20])),
  ('Lac Léman', ''): ('leman', 9757, None, SUN(30, 30)),
  ('Lac de Joux', ''): ('joux', [9751, 9752], None, W([5, 22], [7, 19])),
  ('Lago di Lugano (Ceresio)', ''): ('lugano', 9710, None, {'kind': 'any'}),
  ('Lago Maggiore (Verbano)', ''): ('maggiore', 9711, None, {'kind': 'any'}),
  ('Silsersee (Lej da Segl, inkl. Lej Giazöl)', ''): ('sils', 9510, None, BAN(['01-01', '12-31', [23, 5]])),
  ('Silvaplanersee (Lej da Silvaplauna)', ''): ('silvaplana', 9497, None, BAN(['01-01', '12-31', [23, 5]])),
  ('St. Moritzersee (Lej da San Murezzan)', ''): ('stmoritz', 9493, None, BAN(['01-01', '12-31', [23, 5]])),
  ('Davosersee', ''): ('davos', 9534, None, BAN(['01-01', '12-31', [23, 5]])),
  ('Lago di Poschiavo', ''): ('poschiavo', 9417, None, BAN(['01-01', '12-31', [23, 5]])),
  ('Klöntalersee', ''): ('kloental', 9249, None, W([4, 23], [6, 20])),
  ('Seealpsee', ''): ('seealpsee', 9333, None, W([6, 22], [6, 22])),
  ('Sämtisersee', ''): ('saemtisersee', 9334, None, W([6, 22], [6, 22])),
}
CANON = [('Egli', 'Egli'), ('Hecht', 'Hecht'), ('Zander', 'Zander'), ('Regenbogenforelle', 'Regenbogenforelle'), ('Kanadische', 'Kanadische Seeforelle'),
         ('Forelle', 'Forelle'), ('Seesaibling', 'Seesaibling'), ('Äsche', 'Äsche'), ('Felchen', 'Felchen'), ('Balchen', 'Felchen'), ('Blalig', 'Felchen'),
         ('Albeli', 'Felchen'), ('Edelfisch', 'Felchen'), ('Wels', 'Wels'), ('Karpfen', 'Karpfen'), ('Aal', 'Aal'), ('Nase', 'Nase'), ('Schleie', 'Schleie'), ('Kaulbarsch', 'Kaulbarsch')]
def canon(n):
    for k, v in CANON:
        if n.startswith(k): return v
    return None
md = lambda s: (s[3:5] + '-' + s[0:2]) if s and re.match(r'^\d\d\.\d\d$', s) else None

lakes = []
for f in sorted(glob.glob(os.path.join(D, 'rules_*.json'))):
    for L in json.load(open(f, encoding='utf-8'))['lakes']:
        key = next((v for (n, p), v in MAP.items() if L['lake'] == n and (not p or p in (L.get('part') or ''))), None)
        if not key or not key[0]:
            continue
        lid, gkz, pos, hours = key
        rows = []
        for s in L.get('species', []):
            if 'veraltet' in s['name']: continue  # superseded text, kept only in notes
            c = canon(s['name'])
            if c is None and not re.search(r'krebs', s['name'], re.I): c = s['name'].split(' ')[0]
            if c is None: continue
            cf, ct = md(s.get('closedFrom')), md(s.get('closedTo'))
            rows.append({'species': c, 'label': s['name'], 'minSizeCm': s.get('minSizeCm'), 'closed': {'from': cf, 'to': ct} if cf and ct else None,
                         'dailyLimit': s.get('dailyLimit'), 'protectedAllYear': s.get('protected') is True or (cf == '01-01' and ct == '12-31'),
                         'conflict': s.get('protected') is None, 'note': s.get('note') or None, 'quote': s.get('quote'), 'sourceUrl': s.get('sourceUrl'),
                         'sourceDate': s.get('sourceDate'), 'verified': True})
        lic = L.get('licence') or {}
        dates = [s.get('date') or '' for s in L.get('sources', [])]
        lakes.append({'id': lid, 'gkz': gkz if isinstance(gkz, list) else [gkz], 'pos': pos, 'name': L['lake'], 'part': L.get('part') or '', 'cantons': L.get('cantons', []),
                      'authority': L.get('authority'), 'hoursText': L.get('hours') or None, 'hours': hours,
                      'free': {'allowed': lic.get('freeShoreAngling'), 'detail': lic.get('freeShoreDetail')}, 'patent': lic.get('patent'), 'buyUrl': lic.get('buyUrl'),
                      'sana': lic.get('sana'), 'gear': lic.get('gear'), 'rules': rows, 'sources': L.get('sources', []), 'unverified': L.get('unverified', []),
                      'limitsStated': any(r['dailyLimit'] is not None for r in rows), 'stand': (dates[0] if dates else '')[:60]})

# Display version of the document date ("Stand"), plus a flag when the text is older than 2024 (shown in the UI).
STAND = {'zurichsee': ('gültig ab 01.01.2026', False), 'greifensee': ('gültig ab 01.01.2026', False), 'pfaeffikersee': ('gültig ab 01.01.2026', False), 'tuerlersee': ('gültig ab 01.01.2026', False),
  'walensee': ('Stand 01.01.2011', True), 'zugersee': ('Stand 01.11.2021', True), 'aegerisee': ('in Kraft seit 29.10.2022', True), 'vierwaldstaettersee': ('Stand 01.09.2023', True),
  'sempachersee': ('Stand 01.01.2021', True), 'baldeggersee': ('Stand 01.01.2021', True), 'hallwilersee': ('Stand 01.01.2022', True), 'sarnersee': ('Stand 01.01.2021 / 01.01.2026', True),
  'lauerzersee': ('gültig ab 01.01.2025', False), 'sihlsee': ('gültig ab 01.01.2025', False), 'bodensee-obersee': ('gültig 2026', False), 'bodensee-untersee': ('gültig 2026', False),
  'thunersee': ('Ausgabe 2026', False), 'brienzersee': ('Ausgabe 2026', False), 'bielersee': ('Ausgabe 2026', False), 'wohlensee': ('Ausgabe 2026', False),
  'neuchatel': ('en vigueur 01.01.2025', False), 'murtensee': ('en vigueur 01.01.2025', False), 'gruyere': ('en vigueur 01.01.2025', False), 'schiffenensee': ('en vigueur 01.01.2025', False),
  'leman': ('en vigueur 01.01.2026', False), 'joux': ('Édition 2026', False), 'lugano': ('stato 03.10.2025', False), 'maggiore': ('stato 03.10.2025', False),
  'sils': ('Stand 01.01.2026', False), 'silvaplana': ('Stand 01.01.2026', False), 'stmoritz': ('Stand 01.01.2026', False), 'davos': ('Stand 01.01.2026', False), 'poschiavo': ('Stand 01.01.2026', False),
  'kloental': ('Stand 15.01.2019', True), 'seealpsee': ('Stand 14.03.2023 (nicht 2026)', True), 'saemtisersee': ('Stand 14.03.2023 (nicht 2026)', True)}
for l in lakes:
    l['standRaw'] = l['stand']
    l['stand'], l['oldText'] = STAND.get(l['id'], (l['stand'], False))

# Zürichsee: the SZ/SG part follows the same Ausführungsbestimmungen (16.06.2025) — keep one entry, add the note
for l in lakes:
    if l['id'] == 'zurichsee':
        l['part'] = 'ganzer See inkl. Obersee (ZH/SZ/SG)'
        l['unverified'].append('Obersee/SZ/SG-Teil: gleiche Ausführungsbestimmungen vom 16.06.2025 (gelesen im ZH-Auszug); die SZ-Gesetzessammlung zeigt noch die Fassung 2017 (Äsche-Schonzeit 1.1.–30.4., Seesaibling 10/Tag) — die Werte 2025 gelten.')

# St.Gallen shore of the Bodensee and SG patents for Walensee (sg.ch, read 06.11.2026) — paraphrased, labelled as such
SGW = 'https://webshop.efj.sg.ch/'
SG_SRC = [{'title': 'Kanton St.Gallen – Patentgewässer', 'url': 'https://www.sg.ch/umwelt-natur/jagd-fischerei/fischerei/fischereipatente/patentgewaesser-kanton-st-gallen.html', 'date': 'abgerufen 06.11.2026'},
          {'title': 'Kanton St.Gallen – Freiangelrecht', 'url': 'https://www.sg.ch/umwelt-natur/jagd-fischerei/fischerei/fischereipatente/freiangelrecht.html', 'date': 'abgerufen 06.11.2026'}]
for l in lakes:
    if l['id'] == 'bodensee-obersee':
        l['free']['detail'] = l['free']['detail'].replace(' (TG shore; SG shore not verified)', ' (TG)') + ' ' + 'SG (sinngemäss, sg.ch Freiangelrecht): Fischen vom Ufer und von Ufermauern aus «ohne Patent gestattet»; Rute bzw. Schnur mit Zapfen und ein natürlicher Köder, keine Köderfische.'
        l['patent'] = l['patent'] + ' ' + 'SG (sinngemäss, sg.ch Patentgewässer): St.Galler Uferpatent gilt für das st.gallische und thurgauische Ufer; Bootspatent für das ganze Schweizer Ufer, Halde und Hoher See. Bezug SG: webshop.efj.sg.ch oder Stadtverwaltung Rorschach; SaNa-Ausweis Voraussetzung; auswärtiger Wohnsitz: doppelte Taxe.'
        l['sources'] += SG_SRC
        l['buyLinks'] = [{'label': 'SG', 'url': SGW}, {'label': 'TG', 'url': l['buyUrl']}]
    if l['id'] == 'walensee':
        l['sources'] += SG_SRC[:1]
        l['buyLinks'] = [{'label': 'SG', 'url': SGW}]

sp = json.load(open(os.path.join(D, 'species_lakes.json'), encoding='utf-8'))
presence = {}
SPMAP = {'Zürichsee': 'zurichsee', 'Walensee': 'walensee', 'Zugersee': 'zugersee', 'Vierwaldstättersee': 'vierwaldstaettersee', 'Brienzersee': 'brienzersee', 'Sarnersee': 'sarnersee'}
for L in sp['lakes']:
    lid = next((v for k, v in SPMAP.items() if L['lake'].startswith(k)), None)
    if not lid or not L.get('species'): continue
    presence[lid] = {'source': L.get('source'), 'species': [{'de': s['de'], 'latin': s.get('latin'), 'survey': s.get('survey'), 'n': s.get('n_caught'), 'abundance': s.get('abundance')} for s in L['species']],
                     'notes': L.get('notes', []), 'unverified': L.get('unverified', [])}

CLEAN_TITLE = {'zurichsee': 'Projet Lac Zürichsee', 'walensee': 'Projet Lac Walensee', 'zugersee': 'Projet Lac Zugersee',
  'vierwaldstaettersee': 'Projet Lac Vierwaldstättersee', 'brienzersee': 'Projet Lac Brienzersee', 'sarnersee': 'Projet Lac Sarnersee'}
for k, v in presence.items():
    v['source'] = {**v['source'], 'titleRaw': v['source'].get('title'), 'title': CLEAN_TITLE.get(k, v['source'].get('title'))}

out = {'built': 'from scripts/data (research 2026-11-04)', 'lakes': lakes, 'presence': presence}
json.dump(out, open(os.path.join(os.path.dirname(__file__), '..', 'src', 'data', 'rulesCH.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print(len(lakes), 'lakes;', sum(len(l['rules']) for l in lakes), 'rules; presence for', list(presence))
