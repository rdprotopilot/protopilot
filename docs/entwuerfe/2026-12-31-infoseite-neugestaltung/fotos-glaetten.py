# Untergrund der Produktfotos glaetten: gleichmaessig hell (#e9eceb), weiche Schatten bleiben,
# Kratzer/Kruemel verschwinden. Objekt bleibt unveraendert (nur Weissabgleich + Aufhellen).
# Aufruf: python3 fotos-glaetten.py <Ordner mit 1.jpg ...> [1 2 ...]  -> out/<n>.png
# Danach zuschneiden und als WebP speichern (siehe Entwurfsdokument, Abschnitt Fotos).
import sys, numpy as np
from PIL import Image, ImageFilter, ImageDraw

LUM = np.array([.2126, .7152, .0722])
FLAT = np.array([233, 236, 235]) / 255     # Zielton des Untergrunds (auch CSS-Farbe)

def box1(a, r, axis):
    a = np.moveaxis(a, axis, 0)
    pad = np.concatenate([np.repeat(a[:1], r + 1, 0), a, np.repeat(a[-1:], r, 0)], 0)
    c = np.cumsum(pad, 0)
    out = (c[2 * r + 1:] - c[:-2 * r - 1]) / (2 * r + 1)
    return np.moveaxis(out, 0, axis)

def blur(a, r):
    r = max(1, int(round(r / 1.73)))      # 3 Boxen ~ Gauss mit sigma r
    for _ in range(3):
        a = box1(box1(a, r, 0), r, 1)
    return a

def morph(mask, size, op):
    im = Image.fromarray((mask * 255).astype(np.uint8))
    im = im.filter(ImageFilter.MaxFilter(size) if op == 'max' else ImageFilter.MinFilter(size))
    return np.asarray(im) > 127

def fill_holes(mask):
    h, w = mask.shape
    pad = Image.new('L', (w + 2, h + 2), 0)
    pad.paste(Image.fromarray(np.where(mask, 255, 0).astype(np.uint8)), (1, 1))
    ImageDraw.floodfill(pad, (0, 0), 128)
    return np.asarray(pad)[1:-1, 1:-1] != 128

def largest_parts(mask, keep_min=0.002):
    # kleine Flecken entfernen: Komponenten per Floodfill zaehlen (grob, auf kleinem Bild)
    h, w = mask.shape
    im = Image.fromarray(np.where(mask, 255, 0).astype(np.uint8))
    out = np.zeros_like(mask)
    lab = np.asarray(im).copy()
    ys, xs = np.nonzero(lab == 255)
    work = Image.fromarray(lab)
    seen = np.zeros_like(mask)
    for y, x in zip(ys[::1], xs[::1]):
        if seen[y, x] or not mask[y, x]:
            continue
        tmp = work.copy()
        ImageDraw.floodfill(tmp, (int(x), int(y)), 77)
        comp = np.asarray(tmp) == 77
        seen |= comp
        rand = comp[0].any() or comp[-1].any() or comp[:, 0].any() or comp[:, -1].any()
        if comp.mean() >= keep_min and not rand:
            out |= comp
    return out

def run(src, dst, sat_t=0.13, dark_t=0.22):
    im = Image.open(src).convert('RGB')
    W, H = im.size
    a_full = np.asarray(im).astype(float) / 255
    s = 4
    a = np.asarray(im.resize((W // s, H // s), Image.BOX)).astype(float) / 255
    lum = a @ LUM
    sat = a.max(2) - a.min(2)
    edge = np.concatenate([a[:8].reshape(-1, 3), a[-8:].reshape(-1, 3), a[:, :8].reshape(-1, 3), a[:, -8:].reshape(-1, 3)])
    g = np.median(edge, 0) @ LUM
    rough = (sat > sat_t) | (lum < g - dark_t)
    rough = morph(morph(rough, 3, 'min'), 3, 'max')
    closed = morph(morph(rough, 9, 'max'), 9, 'min')
    obj = largest_parts(fill_holes(closed))
    # Hintergrund-Ausleuchtung ohne Objekt+Schatten schaetzen (normierte Faltung)
    excl = morph(obj, 31, 'max')
    wgt = (~excl).astype(float)
    num = blur(a * wgt[..., None], 30); den = blur(wgt, 30)[..., None]
    gcol = np.median(edge, 0)
    B = (num + .02 * gcol) / (den + .02)                     # tief im Objekt: Randfarbe
    # auf volle Groesse
    def up(x):
        if x.ndim == 2:
            return np.asarray(Image.fromarray(x.astype(np.float32), 'F').resize((W, H), Image.BILINEAR)).astype(float)
        return np.stack([up(x[..., c]) for c in range(x.shape[2])], 2)
    Bf = up(B)
    R = a_full / np.maximum(Bf, 1e-4)                       # 1 = Untergrund
    Rl = R @ LUM
    # Untergrund: stark geglaettete Helligkeit -> nur weiche Schatten bleiben, Kratzer weg
    objf = up(obj.astype(float)) > .5
    excl_f = morph(objf, 9, 'max')
    Rl_bg = np.where(excl_f, 1.0, Rl)
    # Medianartig: helle Kratzer kappen (>1) und dunkle Krümel weich ziehen
    Rl_bg = np.minimum(Rl_bg, 1.0)
    shade = blur(Rl_bg, 10)
    shade = np.where(shade > .975, 1.0, shade)
    shade = blur(np.where(shade > 1, 1, shade), 3)
    # nur nahe am Objekt Schatten zulassen, alles andere ganz flach (Kratzer, Vignette)
    zone = blur(morph(objf, 121, 'max').astype(float), 30)
    shade = 1 - zone * (1 - shade)
    bg = FLAT[None, None, :] * shade[..., None]
    # Objekt: Weissabgleich ueber Untergrundfarbe, leicht aufhellen
    fg = np.clip(R * FLAT, 0, 1)
    # Uebergang: weiche Maske
    M = blur(objf.astype(float), 2.2)
    M = np.clip((M - .15) / .7, 0, 1)
    out = M[..., None] * fg + (1 - M[..., None]) * bg
    o = Image.fromarray(np.clip(out * 255 + .5, 0, 255).astype(np.uint8))
    o = o.filter(ImageFilter.UnsharpMask(radius=1.4, percent=40, threshold=3))
    o.save(dst)
    ys, xs = np.nonzero(objf)
    print(src.split('/')[-1], 'objekt bbox', (xs.min(), ys.min(), xs.max(), ys.max()))

if __name__ == '__main__':
    d = sys.argv[1]
    for n in sys.argv[2:] or '1234':
        run(f'{d}/{n}.jpg', f'out/{n}.png')
