#!/usr/bin/env python3
# Produktfotos fuer die Infoseite (website/img) aufbereiten.
#
# Der graue Untergrund wird gleichmaessig hell (#e9eceb, dieselbe Farbe wie die Fotoflaechen
# in style.css), Kratzer und Kruemel verschwinden, die weichen Schatten am Objekt bleiben.
# Das Objekt selbst bekommt nur Weissabgleich und leichtes Aufhellen. Mit --dunkel entsteht
# zusaetzlich eine Fassung fuer den dunklen Modus: Objekt auf dem dunklen Flaechenton.
#
# Braucht Python 3 mit Pillow und NumPy (pip install pillow numpy).
#
# Beispiel (Stick oben auf der Startseite):
#   python3 tools/fotos-glaetten.py stick.jpg --name stick --zuschnitt 548,440,1424,840 \
#     --breiten 876,600 --dunkel 1b2524 --ziel website/img
# ergibt stick-876.webp, stick-600.webp, stick-dunkel-876.webp, stick-dunkel-600.webp
#
# Gut geeignet: Objekt auf einfarbigem, grauem Untergrund, mit etwas Abstand zum Bildrand.
import argparse, os
import numpy as np
from PIL import Image, ImageFilter, ImageDraw

LUM = np.array([.2126, .7152, .0722])
HELL = np.array([233, 236, 235]) / 255      # #e9eceb


def box1(a, r, axis):
    a = np.moveaxis(a, axis, 0)
    pad = np.concatenate([np.repeat(a[:1], r + 1, 0), a, np.repeat(a[-1:], r, 0)], 0)
    c = np.cumsum(pad, 0)
    return np.moveaxis((c[2 * r + 1:] - c[:-2 * r - 1]) / (2 * r + 1), 0, axis)


def blur(a, r):
    # drei Kastenfilter hintereinander, ungefaehr Gauss mit sigma r
    r = max(1, int(round(r / 1.73)))
    for _ in range(3):
        a = box1(box1(a, r, 0), r, 1)
    return a


def morph(mask, size, op):
    im = Image.fromarray((mask * 255).astype(np.uint8))
    im = im.filter(ImageFilter.MaxFilter(size) if op == 'max' else ImageFilter.MinFilter(size))
    return np.asarray(im) > 127


def fill_holes(mask):
    # vom Rand her fluten, was nicht erreicht wird, gehoert zum Objekt
    h, w = mask.shape
    pad = Image.new('L', (w + 2, h + 2), 0)
    pad.paste(Image.fromarray(np.where(mask, 255, 0).astype(np.uint8)), (1, 1))
    ImageDraw.floodfill(pad, (0, 0), 128)
    return np.asarray(pad)[1:-1, 1:-1] != 128


def big_parts(mask, keep_min=0.002):
    # kleine Flecken und alles, was den Bildrand beruehrt, verwerfen
    work = Image.fromarray(np.where(mask, 255, 0).astype(np.uint8))
    out = np.zeros_like(mask)
    seen = np.zeros_like(mask)
    for y, x in zip(*np.nonzero(mask)):
        if seen[y, x]:
            continue
        tmp = work.copy()
        ImageDraw.floodfill(tmp, (int(x), int(y)), 77)
        comp = np.asarray(tmp) == 77
        seen |= comp
        rand = comp[0].any() or comp[-1].any() or comp[:, 0].any() or comp[:, -1].any()
        if comp.mean() >= keep_min and not rand:
            out |= comp
    return out


def up(x, W, H):
    if x.ndim == 2:
        return np.asarray(Image.fromarray(x.astype(np.float32), 'F').resize((W, H), Image.BILINEAR)).astype(float)
    return np.stack([up(x[..., c], W, H) for c in range(x.shape[2])], 2)


def to_img(a):
    o = Image.fromarray(np.clip(a * 255 + .5, 0, 255).astype(np.uint8))
    return o.filter(ImageFilter.UnsharpMask(radius=1.4, percent=40, threshold=3))


def glaetten(src, dunkel=None, sat_t=0.13, dark_t=0.22):
    im = Image.open(src).convert('RGB')
    W, H = im.size
    a_full = np.asarray(im).astype(float) / 255
    s = 4
    a = np.asarray(im.resize((W // s, H // s), Image.BOX)).astype(float) / 255
    lum = a @ LUM
    sat = a.max(2) - a.min(2)
    edge = np.concatenate([a[:8].reshape(-1, 3), a[-8:].reshape(-1, 3), a[:, :8].reshape(-1, 3), a[:, -8:].reshape(-1, 3)])
    gcol = np.median(edge, 0)
    # Objekt: farbig oder deutlich dunkler als der Untergrund
    rough = (sat > sat_t) | (lum < gcol @ LUM - dark_t)
    rough = morph(morph(rough, 3, 'min'), 3, 'max')
    closed = morph(morph(rough, 9, 'max'), 9, 'min')
    obj = big_parts(fill_holes(closed))
    # Ausleuchtung des Untergrunds ohne Objekt schaetzen; tief im Objekt gilt die Randfarbe
    wgt = (~morph(obj, 31, 'max')).astype(float)
    B = (blur(a * wgt[..., None], 30) + .02 * gcol) / (blur(wgt, 30)[..., None] + .02)
    R = a_full / np.maximum(up(B, W, H), 1e-4)           # 1 = Untergrund
    objf = up(obj.astype(float), W, H) > .5
    # Schatten: geglaettete Helligkeit, nur nahe am Objekt, sonst ganz flach
    Rl = np.minimum(np.where(morph(objf, 9, 'max'), 1.0, R @ LUM), 1.0)
    shade = blur(Rl, 10)
    shade = np.where(shade > .975, 1.0, shade)
    shade = blur(shade, 3)
    zone = blur(morph(objf, 121, 'max').astype(float), 30)
    shade = 1 - zone * (1 - shade)
    fg = np.clip(R * HELL, 0, 1)
    M = np.clip((blur(objf.astype(float), 2.2) - .15) / .7, 0, 1)[..., None]
    hell = M * fg + (1 - M) * HELL * shade[..., None]
    out = {'hell': to_img(hell)}
    if dunkel is not None:
        # Untergrund, der durch Loecher (Oese, Etui) oder Spalten zu sehen ist, gehoert nicht zum Objekt.
        # Grau ist er im Verhaeltnis zur Ausleuchtung (R): dort ist der Untergrund neutral, Lichtkanten
        # am Objekt (z. B. die helle Fase am Stick) behalten ihre Farbe und bleiben stehen.
        satR = R.max(2) - R.min(2)
        Rl_f = R @ LUM
        # Maske vor dem Hochrechnen glaetten: sonst zeigen schraege Kanten auf dunklem Grund Treppen
        objf = up(blur(obj.astype(float), 1.5), W, H) > .5
        wie_grund = (satR < .07) & (Rl_f > .55) & (Rl_f < 1.08)
        # Am Objektrand zaehlt auch grauer Schattengrund dazu (Streifen zwischen Objekt und Schatten)
        rand = objf & ~morph(objf, 25, 'min')
        wie_grund |= rand & (satR < .06) & (Rl_f > .4) & (Rl_f < 1.3)
        keim = morph(wie_grund, 3, 'min') & objf
        # Heller als geschaetzt ist der Untergrund tief im Loch: von erkanntem Untergrund aus
        # zusammenhaengend dazunehmen. Weiss auf Karte oder QR-Code beruehrt keinen Untergrund und bleibt.
        hell_neutral = objf & (satR < .1) & (Rl_f > .9)
        for _ in range(400):
            neu = keim | (morph(keim, 3, 'max') & hell_neutral)
            if (neu == keim).all():
                break
            keim = neu
        od = objf & ~morph(keim, 3, 'max')
        od = morph(morph(od, 3, 'min'), 3, 'max')
        # Kante eine Spur enger, damit kein heller Saum vom alten Untergrund bleibt
        Md = np.clip((blur(morph(od, 3, 'min').astype(float), 1.4) - .1) / .8, 0, 1)
        # Weiche Kante: helle, kaum farbige Pixel am Rand sind halb Lichtkante, halb Untergrund.
        # Sie werden durchscheinend, statt hart weggeschnitten oder als heller Saum stehen zu bleiben.
        # Dunkle (schwarzes Etui) und farbige Pixel bleiben deckend.
        band = morph(od, 5, 'max') & ~morph(od, 9, 'min')
        weich = 1 - np.clip((Rl_f - .6) / .3, 0, 1) * (1 - np.clip((satR - .03) / .22, 0, 1))
        Md = (Md * np.where(band, blur(np.where(band, weich, 1.0), 0.8), 1.0))[..., None]
        sd = 1 - (1 - shade) * 1.2
        out['dunkel'] = to_img(Md * fg + (1 - Md) * dunkel * np.clip(sd, 0, 1)[..., None])
    return out


def main():
    ap = argparse.ArgumentParser(description='Produktfoto glaetten und als WebP speichern')
    ap.add_argument('foto')
    ap.add_argument('--name', required=True, help='Dateiname ohne Endung, z. B. stick')
    ap.add_argument('--zuschnitt', help='x0,y0,x1,y1 im Originalfoto')
    ap.add_argument('--breiten', default='1200', help='Breiten in Pixel, z. B. 876,600')
    ap.add_argument('--dunkel', help='Flaechenton fuer den dunklen Modus, z. B. 1b2524')
    ap.add_argument('--ziel', default='.', help='Zielordner')
    ap.add_argument('--qualitaet', type=int, default=84)
    o = ap.parse_args()
    dk = np.array([int(o.dunkel[i:i + 2], 16) for i in (0, 2, 4)]) / 255 if o.dunkel else None
    for art, img in glaetten(o.foto, dk).items():
        if o.zuschnitt:
            img = img.crop(tuple(int(v) for v in o.zuschnitt.split(',')))
        for w in (int(v) for v in o.breiten.split(',')):
            x = img if w >= img.width else img.resize((w, round(img.height * w / img.width)), Image.LANCZOS)
            fn = os.path.join(o.ziel, f"{o.name}{'-dunkel' if art == 'dunkel' else ''}-{x.width}.webp")
            x.save(fn, 'WEBP', quality=o.qualitaet, method=6)
            print(fn, x.size, os.path.getsize(fn) // 1024, 'KB')


if __name__ == '__main__':
    main()
