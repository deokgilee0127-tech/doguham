#!/usr/bin/env python3
"""마인크래프트 도감 데이터 준비 (가끔 버전 올릴 때만 실행).
출처: PrismarineJS/minecraft-data (MIT) 의 아이템, 조합법, 블록, 몹, 드랍표
      + 게임 한국어 언어 파일에서 아이템·몹 이름만 뽑음.
결과: data.json (build_mc.py 가 읽음)"""
import json, urllib.request, os
HERE = os.path.dirname(os.path.abspath(__file__))
VER, LOOT = '1.21.11', '1.20'
MD = 'https://raw.githubusercontent.com/PrismarineJS/minecraft-data/master/data/pc/'
KO = f'https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/{VER}/assets/minecraft/lang/ko_kr.json'
get = lambda u: json.load(urllib.request.urlopen(u, timeout=60))
items = get(MD + VER + '/items.json'); recipes = get(MD + VER + '/recipes.json')
blocks = get(MD + VER + '/blocks.json'); ents = get(MD + VER + '/entities.json')
foods = get(MD + VER + '/foods.json'); bl = get(MD + LOOT + '/blockLoot.json'); el = get(MD + LOOT + '/entityLoot.json')
ko = get(KO)
LN = {'en': 'en_us', 'ja': 'ja_jp', 'zh-tw': 'zh_tw', 'es': 'es_es', 'pt': 'pt_br', 'de': 'de_de', 'fr': 'fr_fr'}
langs = {k: get(KO.replace('ko_kr', v)) for k, v in LN.items()}
idn = {i['id']: i['name'] for i in items}
def kname(n, kind='item'):
    if kind == 'entity':
        return ko.get('entity.minecraft.' + n, n)
    return ko.get('item.minecraft.' + n) or ko.get('block.minecraft.' + n) or n
out = {'version': VER, 'items': {}, 'recipes': {}, 'blockDrops': {}, 'mobDrops': {}, 'tools': {}, 'mobs': {}}
for i in items:
    if i['name'] == 'air':
        continue
    d = {'ko': kname(i['name']), 'stack': i['stackSize']}
    for k, L in langs.items():
        d[k] = L.get('item.minecraft.' + i['name']) or L.get('block.minecraft.' + i['name']) or i['displayName']
    if i.get('maxDurability'):
        d['dur'] = i['maxDurability']
    out['items'][i['name']] = d
for f in foods:
    if f['name'] in out['items']:
        out['items'][f['name']]['food'] = [f['foodPoints'], round(f['saturation'], 1)]
for rid, lst in recipes.items():
    res = idn[int(rid)]; rs = []
    for r in lst:
        if 'inShape' in r:
            rs.append({'s': [[idn.get(x) if x is not None else None for x in row] for row in r['inShape']], 'n': r['result']['count']})
        elif 'ingredients' in r:
            rs.append({'i': [idn.get(x) for x in r['ingredients']], 'n': r['result']['count']})
    if rs:
        out['recipes'][res] = rs
for b in bl:
    out['blockDrops'][b['block']] = [{'item': d['item'], 'silk': d.get('silkTouch', False), 'nosilk': d.get('noSilkTouch', False)} for d in b['drops'] if d['item'] in out['items']]
for e in el:
    if e['drops']:
        out['mobDrops'][e['entity']] = [{'item': d['item'], 'p': round(d['dropChance'], 4), 'r': d['stackSizeRange'], 'pk': d.get('playerKill', False)} for d in e['drops'] if d['item'] in out['items']]
for e in ents:
    out['mobs'][e['name']] = dict(ko=kname(e['name'], 'entity'), **{k: L.get('entity.minecraft.' + e['name'], e['displayName']) for k, L in langs.items()})
for b in blocks:
    if b.get('harvestTools'):
        out['tools'][b['name']] = sorted(idn[int(t)] for t in b['harvestTools'])
json.dump(out, open(os.path.join(HERE, 'data.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('items', len(out['items']), 'recipes', len(out['recipes']))
