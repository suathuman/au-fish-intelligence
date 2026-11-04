"""
Fetch one high-quality, freely licensed photo per species from Wikimedia Commons:
the lead image of the German Wikipedia article. Only CC0 / Public domain / CC BY / CC BY-SA are accepted.
Writes public/fish/<id>.jpg (1000 px wide) and public/fish/credits.json (title, author, licence, source URL).
"""
import json, re, sys, urllib.request, urllib.parse, html
UA = {'User-Agent': 'au-fish-intelligence/1.0 (github.com/suathuman/au-fish-intelligence)'}
SPECIES = {
  'egli': 'Flussbarsch', 'zander': 'Zander', 'hecht': 'Hecht', 'forelle': 'Seeforelle',
  'felchen': 'Felchen', 'seesaibling': 'Seesaibling', 'aesche': 'Äsche',
  'rotauge': 'Rotauge', 'brachsmen': 'Brachse', 'wels': 'Europäischer Wels', 'karpfen': 'Karpfen', 'schleie': 'Schleie',
}
OK = re.compile(r'^(CC0|Public domain|PD|CC BY(-SA)? [0-9.]+)', re.I)
def get(url):
  return json.load(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30))
def strip(s): return html.unescape(re.sub('<[^>]+>', '', s or '')).strip()
out = {}
for sid, article in SPECIES.items():
  q = get('https://de.wikipedia.org/w/api.php?' + urllib.parse.urlencode({'action':'query','format':'json','titles':article,'prop':'pageimages','piprop':'name','redirects':1}))
  page = next(iter(q['query']['pages'].values()))
  name = page.get('pageimage')
  if not name: print('no image', sid, file=sys.stderr); continue
  info = get('https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode({'action':'query','format':'json','titles':'File:'+name,'prop':'imageinfo','iiprop':'url|extmetadata|size','iiurlwidth':1000}))
  ip = next(iter(info['query']['pages'].values()))
  if 'imageinfo' not in ip: print('not on commons', sid, name, file=sys.stderr); continue
  ii = ip['imageinfo'][0]; md = ii.get('extmetadata', {})
  lic = strip(md.get('LicenseShortName', {}).get('value'))
  if not OK.match(lic): print('licence rejected', sid, lic, file=sys.stderr); continue
  thumb = ii.get('thumburl') or ii['url']
  data = urllib.request.urlopen(urllib.request.Request(thumb, headers=UA), timeout=60).read()
  ext = '.png' if thumb.lower().endswith('.png') else '.jpg'
  open(f'public/fish/{sid}{ext}', 'wb').write(data)
  out[sid] = {'file': f'{sid}{ext}', 'title': name, 'author': strip(md.get('Artist', {}).get('value'))[:200], 'licence': lic,
              'licenceUrl': strip(md.get('LicenseUrl', {}).get('value')), 'source': ii.get('descriptionurl'), 'article': f'https://de.wikipedia.org/wiki/{urllib.parse.quote(article)}'}
  print('ok', sid, name, lic, file=sys.stderr)
json.dump(out, open('public/fish/credits.json', 'w'), ensure_ascii=False, indent=1)
