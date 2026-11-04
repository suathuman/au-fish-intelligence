"""
Fetch one high-quality, freely licensed photo per species from Wikimedia Commons:
the lead image of the German Wikipedia article. Only CC0 / Public domain / CC BY / CC BY-SA are accepted.
Writes public/fish/<id>.jpg (1000 px wide) and public/fish/credits.json (title, author, licence, source URL).
"""
import json, re, sys, time, urllib.request, urllib.parse, urllib.error, html
UA = {'User-Agent': 'au-fish-intelligence/1.0 (github.com/suathuman/au-fish-intelligence)'}
# (wiki, article) candidates in order; first one whose lead image is a freely licensed photo wins.
SPECIES = {
  'egli': [('en', 'European perch'), ('de', 'Flussbarsch')],
  'zander': [('en', 'Zander'), ('de', 'Zander')],
  'hecht': [('en', 'Northern pike'), ('de', 'Hecht')],
  'forelle': [('en', 'Brown trout'), ('de', 'Bachforelle')],
  'felchen': [('en', 'Coregonus lavaretus'), ('en', 'Common whitefish'), ('de', 'Große Maräne')],
  'seesaibling': [('en', 'Arctic char'), ('de', 'Seesaibling')],
  'aesche': [('en', 'Grayling (species)'), ('de', 'Äsche')],
  'truesche': [('en', 'Burbot'), ('de', 'Quappe')],
  'rotauge': [('en', 'Common roach'), ('de', 'Rotauge')],
  'rotfeder': [('en', 'Common rudd'), ('de', 'Rotfeder')],
  'brachsmen': [('en', 'Common bream'), ('de', 'Brachse')],
  'schleie': [('en', 'Tench'), ('de', 'Schleie')],
  'karpfen': [('en', 'Common carp'), ('de', 'Karpfen')],
  'alet': [('en', 'Common chub'), ('de', 'Döbel')],
  'hasel': [('en', 'Common dace'), ('de', 'Hasel (Fisch)')],
  'laube': [('en', 'Common bleak'), ('de', 'Ukelei')],
  'kaulbarsch': [('en', 'Eurasian ruffe'), ('de', 'Kaulbarsch')],
  'wels': [('en', 'Wels catfish'), ('de', 'Europäischer Wels')],
  'barbe': [('en', 'Barbel (fish)'), ('en', 'Barbus barbus'), ('de', 'Barbe (Art)')],
  'sonnenbarsch': [('en', 'Pumpkinseed'), ('de', 'Gemeiner Sonnenbarsch')],
}
# Species whose Wikipedia lead image is weak: prefer Commons "Quality images" / "Valued images" of living fish.
SEARCH = {}  # free-text search proved unreliable (returned other species); only curated names are used
PREFER = json.load(open('scripts/fish_overrides.json')) if __import__('os').path.exists('scripts/fish_overrides.json') else {}
OK = re.compile(r'^(CC0|Public domain|PD|CC BY(-SA)? [0-9.]+)', re.I)
def fetch(url, binary=False):
  for i in range(6):
    try:
      time.sleep(1.5)
      r = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read()
      return r if binary else json.loads(r)
    except urllib.error.HTTPError as e:
      if e.code == 429: time.sleep(10 * (i + 1)); continue
      raise
  raise RuntimeError('rate limited: ' + url)
get = fetch
def strip(s): return html.unescape(re.sub('<[^>]+>', '', s or '')).strip()
import os
out = json.load(open('public/fish/credits.json')) if os.path.exists('public/fish/credits.json') else {}
def commons(name):
  info = get('https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode({'action':'query','format':'json','titles':'File:'+name,'prop':'imageinfo','iiprop':'url|extmetadata|size','iiurlwidth':1000}))
  ip = next(iter(info['query']['pages'].values()))
  return ip['imageinfo'][0] if 'imageinfo' in ip else None
def search(q):
  res = []
  for cat in ['Quality_images', 'Valued_images_of_fish']:
    r = get('https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode({'action':'query','format':'json','list':'search','srnamespace':6,'srlimit':10,'srsearch':f'"{q}" incategory:{cat} filetype:bitmap'}))
    res += [x['title'][5:] for x in r.get('query', {}).get('search', []) if not re.search(r'dead|tot|market|markt|fillet|filet|cooked|dish|stamp|briefmarke', x['title'], re.I)]
  return res
for sid, cands in SPECIES.items():
  if sid in out and os.path.exists('public/fish/' + out[sid]['file']): continue
  names = [PREFER[sid]] if sid in PREFER else []
  if sid in SEARCH: names += search(SEARCH[sid])
  for wiki, article in cands:
    q = get(f'https://{wiki}.wikipedia.org/w/api.php?' + urllib.parse.urlencode({'action':'query','format':'json','titles':article,'prop':'pageimages','piprop':'name','redirects':1}))
    n = next(iter(q['query']['pages'].values())).get('pageimage')
    if n: names.append(n)
  done = False
  for name in names:
    ii = commons(name)
    if not ii: continue
    md = ii.get('extmetadata', {}); lic = strip(md.get('LicenseShortName', {}).get('value'))
    if not OK.match(lic) or not re.search(r'\.(jpe?g|png)$', name, re.I): print('skip', sid, name, lic, file=sys.stderr); continue
    thumb = ii.get('thumburl') or ii['url']
    data = get(thumb, True)
    ext = '.png' if thumb.lower().endswith('.png') else '.jpg'
    open(f'public/fish/{sid}{ext}', 'wb').write(data)
    out[sid] = {'file': f'{sid}{ext}', 'title': name, 'author': strip(md.get('Artist', {}).get('value'))[:200], 'licence': lic,
                'licenceUrl': strip(md.get('LicenseUrl', {}).get('value')), 'source': ii.get('descriptionurl')}
    print('ok', sid, name, lic, file=sys.stderr); done = True; break
  if not done: print('NONE', sid, file=sys.stderr)
json.dump(out, open('public/fish/credits.json', 'w'), ensure_ascii=False, indent=1)
