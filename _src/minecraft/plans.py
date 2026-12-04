"""집 도면. 공략 글에서 '%% 이름' 한 줄로 넣는다.
층마다 위에서 내려다본 모습, 맨 아래 줄이 집 앞(문 쪽). '.'은 빈칸(공기).
층 종류: floor 바닥, wall 벽 n단째, roof 지붕 n단째
"""

PLANS = {
    'starter': dict(
        key={'c': 'cobblestone', 'L': 'oak_log', 'p': 'oak_planks', 'd': 'oak_door', 'g': 'glass_pane', 'b': 'red_bed',
             't': 'crafting_table', 'f': 'furnace', 'h': 'chest', 'n': 'lantern', 's': 'oak_stairs', 'S': 'oak_slab'},
        layers=[
            ('floor', ['ccccccc'] * 7),
            ('wall', ['LpppppL', 'phh.bbp', 'p.....p', 'pt...np', 'pf....p', 'p.....p', 'LppdppL']),
            ('wall', ['LppgppL', 'p.....p', 'p.....p', 'g.....g', 'p.....p', 'p.....p', 'LppdppL']),
            ('wall', ['LpppppL', 'p.....p', 'p.....p', 'p.....p', 'p.....p', 'p.....p', 'LpppppL']),
            ('roof', ['sssssss', 'sppppps', 'sppppps', 'sppppps', 'sppppps', 'sppppps', 'sssssss']),
            ('roof', ['.......', '.sssss.', '.sppps.', '.sppps.', '.sppps.', '.sssss.', '.......']),
            ('roof', ['.......', '.......', '..sss..', '..sSs..', '..sss..', '.......', '.......']),
        ]),
    'cabin': dict(
        key={'B': 'stone_bricks', 'L': 'spruce_log', 'w': 'birch_planks', 'g': 'glass_pane', 'd': 'spruce_door', 'D': 'dark_oak_stairs',
             'S': 'dark_oak_slab', 't': 'crafting_table', 'f': 'furnace', 'h': 'chest', 'b': 'white_bed', 'n': 'lantern'},
        layers=[
            ('floor', ['BBBBBBBBB'] * 7),
            ('wall', ['LwwwLwwwL', 'whh...bbw', 'w.......w', 'L......nL', 'wt......w', 'wf......w', 'LwwwdwwwL']),
            ('wall', ['LwggLggwL', 'w.......w', 'g.......g', 'L.......L', 'g.......g', 'w.......w', 'LggwdwggL']),
            ('wall', ['LwwwLwwwL', 'w.......w', 'w.......w', 'L.......L', 'w.......w', 'w.......w', 'LwwwLwwwL']),
            ('roof', ['DDDDDDDDD', 'w.......w', 'w.......w', 'w.......w', 'w.......w', 'w.......w', 'DDDDDDDDD']),
            ('roof', ['.........', 'DDDDDDDDD', 'w.......w', 'w.......w', 'w.......w', 'DDDDDDDDD', '.........']),
            ('roof', ['.........', '.........', 'DDDDDDDDD', 'w.......w', 'DDDDDDDDD', '.........', '.........']),
            ('roof', ['.........', '.........', '.........', 'SSSSSSSSS', '.........', '.........', '.........']),
        ]),
}
HALF = ('_door', '_bed')  # 두 칸을 차지하는 것은 개수를 반으로


def count(name):
    p = PLANS[name]
    c = {}
    for _, rows in p['layers']:
        for row in rows:
            for ch in row:
                if ch != '.':
                    c[p['key'][ch]] = c.get(p['key'][ch], 0) + 1
    return {k: (v // 2 if k.endswith(HALF) else v) for k, v in c.items()}
