"""Paint tools/preview/out/layout.json (from ready.test.js) to docs/img/ready-current.png.

A close picture of Ready's home screen on the Manta, drawn from the plugin's own layout: the
background art, every box, icon and line of text in the PetMe64 font. Page pictures (recent
pages, THIS WEEK) are shown as a plain ruled page, since a .note cannot be drawn here.
"""
import base64, json, os, re, sys
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.normpath(os.path.join(os.path.dirname(__file__), '..', '..'))
W, H = 1404, 1872

def font_file():
    p = os.path.join(os.path.dirname(__file__), 'out', 'petme.ttf')
    if not os.path.exists(p):
        s = open(os.path.join(ROOT, 'src', 'fonts', 'petme.ts')).read()
        b = re.search(r"['`\"]([A-Za-z0-9+/=]{1000,})['`\"]", s).group(1)
        open(p, 'wb').write(base64.b64decode(b))
    return p

def page_picture(w, h):
    im = Image.new('RGB', (w, h), '#ffffff')
    d = ImageDraw.Draw(im)
    d.line([(w // 2, 6), (w // 2, h - 6)], fill='#bbbbbb', width=2)
    d.line([(6, h // 2), (w - 6, h // 2)], fill='#bbbbbb', width=2)
    for y in range(14, h - 6, 14):
        d.line([(10, y), (w // 2 - 8, y)], fill='#e4e4e4')
    return im

def main():
    data = json.load(open(os.path.join(os.path.dirname(__file__), 'out', 'layout.json')))
    im = Image.new('RGB', (W, H), '#ececec')
    im.paste(Image.open(os.path.join(ROOT, 'assets/looks/ready/bg-manta.png')).convert('RGB').resize((W, H)))
    d = ImageDraw.Draw(im)
    ff = font_file()
    for it in data['items']:
        s = it['s']
        if 'left' not in s:
            continue
        x, y, w, h = s['left'], s['top'], s.get('width', 0), s.get('height', 0)
        if it['t'] == 'text':
            f = ImageFont.truetype(ff, max(6, int(round(s.get('fontSize', 12)))))
            al = s.get('textAlign', 'left')
            tw = d.textlength(it['text'], font=f)
            tx = x if al == 'left' else (x + w / 2 - tw / 2 if al == 'center' else x + w - tw)
            d.text((tx, y), it['text'], fill=s.get('color', '#222222'), font=f)
            continue
        if it['t'] == 'Image':
            p = it.get('src') or ''
            if 'assets' in p:
                p = os.path.join(ROOT, p[p.index('assets'):])
                if os.path.exists(p):
                    ic = Image.open(p).convert('RGBA').resize((max(1, int(w)), max(1, int(h))))
                    im.paste(ic, (int(x), int(y)), ic)
            elif w > 40 and h > 40:
                im.paste(page_picture(int(w), int(h)), (int(x), int(y)))
            continue
        bg = s.get('backgroundColor')
        if bg and bg != 'transparent':
            d.rectangle([x, y, x + w, y + h], fill=bg)
        bw = s.get('borderWidth', 0)
        if bw:
            d.rectangle([x, y, x + w, y + h], outline=s.get('borderColor', '#000000'), width=max(1, int(round(bw))))
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'docs', 'img', 'ready-current.png')
    im.save(out, optimize=True)
    print('wrote', out)

if __name__ == '__main__':
    main()
