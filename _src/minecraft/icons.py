"""아이템 아이콘 만들기: 게임 텍스처(PrismarineJS minecraft-assets) → assets/mc/<id>.png (64px)
블록은 윗면·옆면으로 입체(아이소메트릭) 그림, 나머지는 평면 그림.
사용: python3 icons.py  (캐시 폴더 _cache/ 에 원본을 받아 둠, 저장소에는 결과 PNG만 커밋)
"""
import json, os, sys, urllib.request, concurrent.futures as cf
from PIL import Image, ImageEnhance

HERE = os.path.dirname(os.path.abspath(__file__))
V = '1.21.11'
RAW = 'https://raw.githubusercontent.com/PrismarineJS/minecraft-assets/master/data/' + V + '/'
MD = 'https://raw.githubusercontent.com/PrismarineJS/minecraft-data/master/data/pc/' + V + '/'
CACHE = os.path.join(HERE, '_cache')
OUT = os.path.join(HERE, '..', '..', 'assets', 'mc')
S = 64

GREEN = {'grass_block': (124, 189, 107), 'spruce_leaves': (97, 153, 97), 'birch_leaves': (128, 167, 85), 'leaves': (89, 174, 48),
         'vine': (89, 174, 48), 'short_grass': (124, 189, 107), 'tall_grass': (124, 189, 107), 'fern': (124, 189, 107),
         'large_fern': (124, 189, 107), 'lily_pad': (32, 128, 48), 'sugar_cane': (145, 189, 89)}
NOTINT = ('cherry_leaves', 'azalea_leaves', 'flowering_azalea_leaves', 'pale_oak_leaves')
FLATWORDS = ('pane', '_bars', 'ladder', 'rail', 'torch', 'lantern', 'chain', 'cobweb', 'sapling', 'lever', 'tripwire', 'pointed_dripstone',
             'amethyst_bud', 'amethyst_cluster', 'propagule', 'hanging_roots', 'glow_lichen', 'sculk_vein', 'kelp', 'seagrass', 'coral_fan',
             'button', 'pressure_plate', 'carpet', 'candle', 'dead_bush', 'mushroom', 'fungus', 'roots', 'sprouts', 'bamboo', 'big_dripleaf', 'small_dripleaf')


def get(url, path):
    if os.path.exists(path):
        return path if os.path.getsize(path) else None
    os.makedirs(os.path.dirname(path), exist_ok=True)
    try:
        data = urllib.request.urlopen(url, timeout=30).read()
    except Exception:
        data = b''
    open(path, 'wb').write(data)
    return path if data else None


def tex(rel):
    return get(RAW + rel + '.png', os.path.join(CACHE, rel + '.png'))


def load(p, tint=None):
    im = Image.open(p).convert('RGBA')
    im = im.crop((0, 0, im.width, im.width))  # 움직이는 텍스처는 첫 장면만
    if im.width != 16:
        im = im.resize((16, 16), Image.NEAREST)
    if tint:
        px = im.load()
        for y in range(16):
            for x in range(16):
                r, g, b, a = px[x, y]
                px[x, y] = (r * tint[0] // 255, g * tint[1] // 255, b * tint[2] // 255, a)
    return im


def face(src, O, U, Vv, shade, half=False):
    # 텍스처 (u,v) → 화면 O + u*U + v*Vv 의 역변환으로 그림
    if half:
        src = src.crop((0, 8, 16, 16)).resize((16, 16), Image.NEAREST)
    a, b, c, d = U[0] / 16, Vv[0] / 16, U[1] / 16, Vv[1] / 16
    det = a * d - b * c
    ia, ib, ic, id_ = d / det, -b / det, -c / det, a / det
    data = (ia, ib, -(ia * O[0] + ib * O[1]), ic, id_, -(ic * O[0] + id_ * O[1]))
    im = src.transform((S, S), Image.AFFINE, data, resample=Image.NEAREST)
    if shade != 1:
        rgb = ImageEnhance.Brightness(im.convert('RGB')).enhance(shade)
        rgb.putalpha(im.getchannel('A'))
        im = rgb
    return im


def cube(top, left, right, slab=False):
    w, h, H = 29.5, 14.75, 34
    cx, y0 = 32, 0.5
    if slab:
        y0 += H / 2; H /= 2
    out = Image.new('RGBA', (S, S))
    out.alpha_composite(face(top, (cx - w, y0 + h), (w, -h), (w, h), 1))
    out.alpha_composite(face(left, (cx - w, y0 + h), (w, h), (0, H), 0.82, slab))
    out.alpha_composite(face(right, (cx, y0 + 2 * h), (w, -h), (0, H), 0.62, slab))
    return out


def flat(im):
    return im.resize((S, S), Image.NEAREST)


def main():
    items = json.loads(urllib.request.urlopen(RAW + 'items_textures.json').read())
    blocks = {b['name']: b for b in json.loads(urllib.request.urlopen(MD + 'blocks.json').read())}
    os.makedirs(OUT, exist_ok=True)
    jobs = []
    for x in items:
        t = x.get('texture') or ''
        if 'missingno' in t or not t:
            continue
        jobs.append((x['name'], t.replace('minecraft:', '').replace('block/', 'blocks/').replace('item/', 'items/')))

    def one(job):
        n, t = job
        own = tex('items/' + n) or tex('items/' + n + '_00') or (n == 'compass' and tex('items/compass_16'))
        if t.startswith('items/') or (own and n not in blocks):
            p = own or tex(t)
            return n, flat(load(p)) if p else None
        b = blocks.get(n)
        base = n[:-5] if n.endswith('_slab') else n
        if base.endswith('_stairs'):
            base = base[:-7]
        cand = lambda *names: next((p for p in (tex('blocks/' + k) for k in names) if p), None)
        fallback = tex(t)
        is_flat = (b and b.get('boundingBox') == 'empty') or any(k in n for k in FLATWORDS)
        if is_flat:
            p = own or cand(n, n + '_top') or fallback
            tint = None if n in NOTINT else next((v for k, v in GREEN.items() if k in n and k != 'grass_block'), None)
            return n, flat(load(p, tint)) if p else None
        side = cand(base + '_side', base, base + 's', base + '_planks', base.replace('_bricks', '_brick') + 's') or fallback
        top = cand(base + '_top', base + '_end', base, base + 's') or side
        front = cand(base + '_front') or side
        if not side:
            return n, None
        tint_top = GREEN['grass_block'] if n == 'grass_block' else None
        if 'leaves' in n and n not in NOTINT:
            tint_top = next((v for k, v in GREEN.items() if k in n), GREEN['leaves'])
        tint_side = tint_top if 'leaves' in n else None
        return n, cube(load(top, tint_top), load(front, tint_side), load(side, tint_side), n.endswith('_slab'))

    done = 0
    with cf.ThreadPoolExecutor(32) as ex:
        for n, im in ex.map(one, jobs):
            if im:
                im.save(os.path.join(OUT, n + '.png'), optimize=True)
                done += 1
    for n, t in (('compass', 'items/compass_00'),):  # 텍스처 목록에 빠진 것
        p = tex(t)
        if p:
            flat(load(p)).save(os.path.join(OUT, n + '.png'), optimize=True)
    print('icons', done, 'of', len(jobs))


if __name__ == '__main__':
    main()
