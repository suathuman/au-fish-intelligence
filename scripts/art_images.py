"""Download the Bisszyt illustrations (generated with Artlist AI, see scripts/art_urls.json) and store them as webp.

Fish: field-guide style paintings, all facing left (hecht is mirrored). Baits and gear: product-style pictures of the item type, without brands (gear pictures are shown as 'Symbolbild').
Writes public/art/{fish,bait}/<id>.webp and public/art/index.json (which ids exist, plus the credit line).
"""
import io, json, os, sys, time, urllib.request
from PIL import Image, ImageChops

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URLS = json.load(open(os.path.join(ROOT, 'scripts', 'art_urls.json')))
FLIP = {'hecht'}  # generated facing right
MAX_W = 640


def trim(img: Image.Image, pad: int = 18) -> Image.Image:
    """Cut the white margin around the subject, keep a small even border."""
    rgb = img.convert('RGB')
    bg = Image.new('RGB', rgb.size, (255, 255, 255))
    diff = ImageChops.difference(rgb, bg).convert('L').point(lambda v: 255 if v > 18 else 0)
    box = diff.getbbox()
    if not box:
        return rgb
    l, t, r, b = box
    w, h = rgb.size
    return rgb.crop((max(0, l - pad), max(0, t - pad), min(w, r + pad), min(h, b + pad)))


def main() -> int:
    out = {'fish': [], 'bait': [], 'gear': [], 'rig': [], 'credit': 'Illustrationen: KI-generiert mit Artlist (Bisszyt)'}
    fails = []
    for group, items in URLS.items():
        d = os.path.join(ROOT, 'public', 'art', group)
        os.makedirs(d, exist_ok=True)
        for k, url in items.items():
            try:
                req = urllib.request.Request(url, headers={'User-Agent': 'bisszyt-art/1.0'})
                data = urllib.request.urlopen(req, timeout=30).read()
                img = Image.open(io.BytesIO(data)).convert('RGB')
                if group != 'rig':  # rig scenes fill the frame, no white margin to cut
                    img = trim(img)
                if k in FLIP:
                    img = img.transpose(Image.FLIP_LEFT_RIGHT)
                if img.width > MAX_W:
                    img = img.resize((MAX_W, round(img.height * MAX_W / img.width)), Image.LANCZOS)
                img.save(os.path.join(d, f'{k}.webp'), 'WEBP', quality=82, method=6)
                out[group].append(k)
                print('ok', group, k, img.size)
            except Exception as e:  # keep going, report at the end
                fails.append(f'{group}/{k}: {e}')
            time.sleep(0.3)
    json.dump(out, open(os.path.join(ROOT, 'public', 'art', 'index.json'), 'w'), indent=1)
    if fails:
        print('FAILED', *fails, sep='\n')
    return 1 if len(fails) > 3 else 0


if __name__ == '__main__':
    sys.exit(main())
