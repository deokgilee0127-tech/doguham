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


sys.path.insert(0, HERE)
import plans as _PL
PLAN_IDS = set(v for p in _PL.PLANS.values() for v in p['key'].values())
CHESTS = {'chest': 'normal', 'trapped_chest': 'trapped', 'ender_chest': 'ender'}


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


def face2(src, O, U, Vv, shade=1):
    # 크기가 아무거나인 원본을 평행사변형으로
    w, h = src.size
    a, b, c, d = U[0] / w, Vv[0] / h, U[1] / w, Vv[1] / h
    det = a * d - b * c
    ia, ib, ic, id_ = d / det, -b / det, -c / det, a / det
    data = (ia, ib, -(ia * O[0] + ib * O[1]), ic, id_, -(ic * O[0] + id_ * O[1]))
    im = src.transform((S, S), Image.AFFINE, data, resample=Image.NEAREST)
    if shade != 1:
        rgb = ImageEnhance.Brightness(im.convert('RGB')).enhance(shade)
        rgb.putalpha(im.getchannel('A'))
        im = rgb
    return im


def box(top, left, right, wu, lv, ht):
    # wu: 너비(오른쪽 위), lv: 길이(오른쪽 아래), ht: 높이, 블록 단위
    k = min(58 / ((wu + lv) * 0.866), 60 / (0.5 * wu + 0.5 * lv + ht))
    du, dv = (0.866 * k, -0.5 * k), (0.866 * k, 0.5 * k)
    W = (wu + lv) * 0.866 * k
    Hh = (0.5 * wu + 0.5 * lv + ht) * k
    P0 = ((S - W) / 2, (S - Hh) / 2 + 0.5 * wu * k)
    sc = lambda v, f: (v[0] * f, v[1] * f)
    add = lambda p, q: (p[0] + q[0], p[1] + q[1])
    out = Image.new('RGBA', (S, S))
    out.alpha_composite(face2(top, P0, sc(du, wu), sc(dv, lv)))
    out.alpha_composite(face2(left, P0, sc(dv, lv), (0, ht * k), 0.82))
    out.alpha_composite(face2(right, add(P0, sc(dv, lv)), sc(du, wu), (0, ht * k), 0.62))
    return out


def bed(p):
    t = Image.open(p).convert('RGBA')
    top = Image.new('RGBA', (16, 32))
    top.paste(t.crop((6, 6, 22, 22)), (0, 0)); top.paste(t.crop((6, 28, 22, 44)), (0, 16))
    strip = t.crop((22, 22, 38, 28))
    leg = t.crop((50, 3, 53, 6))
    side = Image.new('RGBA', (32, 9)); side.paste(strip, (0, 0)); side.paste(strip, (16, 0)); side.paste(leg, (0, 6)); side.paste(leg, (29, 6))
    end = Image.new('RGBA', (16, 9)); end.paste(strip, (0, 0)); end.paste(leg, (0, 6)); end.paste(leg, (13, 6))
    return box(top, side, end, 1, 2, 9 / 16)


def chest(p):
    t = Image.open(p).convert('RGBA')
    def side(x):
        im = Image.new('RGBA', (14, 15)); im.paste(t.crop((x, 14, x + 14, 19)), (0, 0)); im.paste(t.crop((x, 33, x + 14, 43)), (0, 5))
        return im
    front = side(14)
    front.paste(t.crop((1, 1, 3, 5)), (6, 3))
    return box(t.crop((28, 0, 42, 14)), side(0), front, 14 / 16, 14 / 16, 15 / 16)


def stairs(top, side):
    w, h, H = 29.5, 14.75, 34
    cx, y0 = 32, 0.5
    P = lambda u, v, z: (cx - w + u * w + v * w, y0 + h - u * h + v * h + z * H)
    out = Image.new('RGBA', (S, S))
    lo, hi = side.crop((0, 8, 16, 16)), side.crop((0, 0, 16, 8))
    out.alpha_composite(face2(top.crop((0, 8, 16, 16)), P(0, .5, .5), (w, -h), (w / 2, h / 2)))
    out.alpha_composite(face2(lo, P(0, 0, .5), (w, h), (0, H / 2), 0.82))
    out.alpha_composite(face2(lo, P(0, 1, .5), (w, -h), (0, H / 2), 0.62))
    out.alpha_composite(face2(top.crop((0, 0, 16, 8)), P(0, 0, 0), (w, -h), (w / 2, h / 2)))
    out.alpha_composite(face2(side.crop((0, 0, 8, 8)), P(0, 0, 0), (w / 2, h / 2), (0, H / 2), 0.82))
    out.alpha_composite(face2(hi, P(0, .5, 0), (w, -h), (0, H / 2), 0.62))
    return out


def topview(n, top):
    """도면용 위에서 본 그림(32px)"""
    im = top.copy()
    if n.endswith('_stairs'):
        dark = ImageEnhance.Brightness(im.convert('RGB')).enhance(0.45); dark.putalpha(im.getchannel('A'))
        im.paste(dark.crop((0, 8, 16, 16)), (0, 8))
        for x in range(16):
            im.putpixel((x, 8), (20, 14, 8, 255)); im.putpixel((x, 7), (255, 255, 255, 120))
    elif n.endswith('_slab'):
        im = ImageEnhance.Brightness(im.convert('RGB')).enhance(1.15).convert('RGBA')
        for x in range(16):
            im.putpixel((x, 8), (0, 0, 0, 90))
    return im.resize((32, 32), Image.NEAREST)


def render_plan(name, k=0.8):
    """집 완성 모습(아이소메트릭). 블록 아이콘을 쌓아서 그림"""
    p = _PL.PLANS[name]
    L = p['layers']; R = len(L[0][1]); C = len(L[0][1][0]); Z = len(L)
    w, h, H = 29.5 * k, 14.75 * k, 34 * k
    Wd = int((R + C) * w + 64 * k) + 8
    Ht = int((R + C) * h + Z * H + 64 * k) + 8
    out = Image.new('RGBA', (Wd, Ht))
    ox, oy = 4, int(C * h + (Z - 1) * H) + 4
    icon = lambda n: Image.open(os.path.join(OUT, n + '.png')).convert('RGBA').resize((int(64 * k), int(64 * k)), Image.LANCZOS)
    cache = {}
    def ic(n):
        if n not in cache:
            cache[n] = icon(n)
        return cache[n]
    B = (ox + (32 - 29.5) * k, oy + (0.5 + 14.75) * k)
    scr = lambda u, v, Zt: (B[0] + (u + v) * w, B[1] + (v - u) * h - (Zt - 1) * H)
    door_done = set()
    for z, (kind, rows) in enumerate(L):
        cells = [(r, c, rows[r][c]) for r in range(R) for c in range(C) if rows[r][c] != '.']
        cells.sort(key=lambda t: (t[0] - t[1]))
        for r, c, ch in cells:
            n = p['key'][ch]
            if n.endswith(('_bed', 'lantern')):
                continue
            if n.endswith('_door'):
                if (r, c) in door_done:
                    continue
                door_done.add((r, c))
                b = n[:-5]
                t1, t2 = tex('blocks/' + b + '_door_top'), tex('blocks/' + b + '_door_bottom')
                src = Image.new('RGBA', (16, 32)); src.paste(load(t1), (0, 0)); src.paste(load(t2), (0, 16))
                f = face2_big(src, scr(c, r + 0.85, z + 2), (w, -h), (0, 2 * H), (Wd, Ht), 0.7)
                out.alpha_composite(f)
                continue
            if n == 'glass_pane':
                g = load(tex('blocks/glass'))
                if r in (0, R - 1):
                    f = face2_big(g, scr(c, r + 0.5, z + 1), (w, -h), (0, H), (Wd, Ht), 0.9)
                else:
                    f = face2_big(g, scr(c + 0.5, r, z + 1), (w, h), (0, H), (Wd, Ht), 0.9)
                out.alpha_composite(f)
                continue
            if n.endswith('_stairs'):
                n = n[:-7] + ('_planks' if not n.startswith(('stone', 'cobble')) else '')
            x0, y0 = scr(c, r, z + 1)
            out.alpha_composite(ic(n), (int(round(x0 - (32 - 29.5) * k)), int(round(y0 - (0.5 + 14.75) * k))))
    os.makedirs(os.path.join(OUT, 'plan'), exist_ok=True)
    out = out.crop(out.getbbox())
    out.save(os.path.join(OUT, 'plan', name + '.png'), optimize=True)


def face2_big(src, O, U, Vv, size, shade=1):
    w, h = src.size
    a, b, c, d = U[0] / w, Vv[0] / h, U[1] / w, Vv[1] / h
    det = a * d - b * c
    ia, ib, ic, id_ = d / det, -b / det, -c / det, a / det
    data = (ia, ib, -(ia * O[0] + ib * O[1]), ic, id_, -(ic * O[0] + id_ * O[1]))
    im = src.transform(size, Image.AFFINE, data, resample=Image.NEAREST)
    if shade != 1:
        rgb = ImageEnhance.Brightness(im.convert('RGB')).enhance(shade)
        rgb.putalpha(im.getchannel('A'))
        im = rgb
    return im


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
        if n.endswith('_bed'):
            p = get(RAW + 'entity/bed/' + n[:-4] + '.png', os.path.join(CACHE, 'entity/bed/' + n[:-4] + '.png'))
            return n, bed(p) if p else None
        if n in CHESTS:
            p = get(RAW + 'entity/chest/' + CHESTS[n] + '.png', os.path.join(CACHE, 'entity/chest/' + CHESTS[n] + '.png'))
            return n, chest(p) if p else None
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
        T, F, Sd = load(top, tint_top), load(front, tint_side), load(side, tint_side)
        if n in PLAN_IDS:
            os.makedirs(os.path.join(OUT, 'top'), exist_ok=True)
            topview(n, T).save(os.path.join(OUT, 'top', n + '.png'), optimize=True)
        if n.endswith('_stairs'):
            return n, stairs(T, Sd)
        return n, cube(T, F, Sd, n.endswith('_slab'))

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
    for name in _PL.PLANS:
        render_plan(name)
    print('icons', done, 'of', len(jobs))


if __name__ == '__main__':
    main()
