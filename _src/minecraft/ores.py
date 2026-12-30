"""광석 높이(자바 에디션 1.21 기준)와 화면 문구. build_mc.py가 씀."""

# 가족: (차원, 최저 Y, 최고 Y, 많이 나오는 Y 목록, 메모 키)
ORES = {
    'coal': ('o', 0, 320, [95, 136], 'coal'),
    'copper': ('o', -16, 112, [48], 'copper'),
    'iron': ('o', -64, 320, [16, 232], 'iron'),
    'gold': ('o', -64, 32, [-16], 'gold'),
    'redstone': ('o', -64, 16, [-59], ''),
    'lapis': ('o', -64, 64, [0], ''),
    'diamond': ('o', -64, 16, [-59], 'diamond'),
    'emerald': ('o', -16, 320, [236], 'emerald'),
    'nether_quartz': ('n', 10, 117, [], ''),
    'nether_gold': ('n', 10, 117, [], ''),
    'ancient_debris': ('n', 8, 119, [15], 'debris'),
}
# 광석 블록 → 가족
BLOCK = {}
for f in ORES:
    if f == 'ancient_debris':
        BLOCK['ancient_debris'] = f
    else:
        BLOCK[f + '_ore'] = f
        BLOCK['deepslate_' + f + '_ore'] = f
# 굽거나 합쳐서 만드는 것도 같은 광석 안내
EXTRA = {'iron_ingot': 'iron', 'gold_ingot': 'gold', 'copper_ingot': 'copper', 'netherite_scrap': 'ancient_debris', 'netherite_ingot': 'ancient_debris'}

T = {
'ko': dict(h='광석 높이와 캐는 법', rng='Y {a}부터 Y {b} 사이에서 나와요.', best='가장 많이 나오는 높이: Y {y}', tool='{o}은(는) {t} 이상으로 캐야 해요. 더 약한 곡괭이로 캐면 아무것도 나오지 않아요.',
          deep='Y 0 아래 심층암 층에서는 {d}(으)로 나와요. 캐는 법은 같아요.', nether='네더에서만 나와요.', up='{t} 이상', ow='지상 세계', nt='네더',
          f3='지금 높이 보는 법: 자바 에디션은 F3, 베드락 에디션은 설정에서 좌표 보기를 켜요.',
          coal='산 위쪽과 동굴 벽에서 아주 흔해요.', copper='점적석 동굴에서 특히 많이 나와요.', iron='Y 16 근처 동굴과 높은 산 꼭대기(Y 80 이상) 두 곳에 많아요.',
          gold='악지(배드랜드) 생물군계에서는 Y 256까지 많이 나와요.', diamond='깊은 곳은 용암이 많아요. 물 양동이를 꼭 챙기고, 바로 아래는 파지 마세요.',
          emerald='산 생물군계에서만 나와요. 주민 거래로 얻는 게 더 쉬워요.', debris='폭발에 부서지지 않아요. 네더에서 침대나 TNT를 터뜨려 넓게 찾는 방법이 많이 쓰여요.'),
'en': dict(h='Ore height and mining', rng='Found between Y {a} and Y {b}.', best='Most common at: Y {y}', tool='{o} needs {t} or better. A weaker pickaxe drops nothing.',
          deep='Below Y 0, in the deepslate layer, it appears as {d}. Mine it the same way.', nether='Only found in the Nether.', up='{t}+', ow='Overworld', nt='Nether',
          f3='See your height: press F3 in Java Edition, or turn on Show Coordinates in Bedrock settings.',
          coal='Very common high in mountains and on cave walls.', copper='Extra common in dripstone caves.', iron='Two hot spots: caves around Y 16 and mountain tops above Y 80.',
          gold='In badlands biomes it also generates up to Y 256.', diamond='Deep levels have lots of lava. Carry a water bucket and never dig straight down.',
          emerald='Only in mountain biomes. Trading with villagers is easier.', debris='Blast proof. Many players blow up beds or TNT in the Nether to uncover it.'),
'ja': dict(h='鉱石の高さと掘り方', rng='Y {a} から Y {b} の間に出ます。', best='いちばん多い高さ: Y {y}', tool='{o}は{t}以上で掘る必要があります。弱いツルハシでは何も出ません。',
          deep='Y 0 より下の深層岩の層では{d}として出ます。掘り方は同じです。', nether='ネザーにだけ出ます。', up='{t}以上', ow='オーバーワールド', nt='ネザー',
          f3='今の高さの見方: Java版はF3、統合版は設定で座標を表示をオンにします。',
          coal='山の上や洞窟の壁にとても多いです。', copper='鍾乳洞で特に多く出ます。', iron='Y 16 付近の洞窟と、Y 80 以上の山頂の2か所に多いです。',
          gold='荒野(バッドランド)バイオームでは Y 256 まで多く出ます。', diamond='深い場所は溶岩が多いです。水バケツを持ち、真下は掘らないでください。',
          emerald='山岳バイオームにだけ出ます。村人との取引のほうが簡単です。', debris='爆発で壊れません。ネザーでベッドやTNTを爆発させて探す方法がよく使われます。'),
'zh-tw': dict(h='礦石高度與挖法', rng='出現在 Y {a} 到 Y {b} 之間。', best='最多的高度：Y {y}', tool='{o}要用{t}以上挖。太弱的鎬挖了不會掉任何東西。',
          deep='Y 0 以下的深板岩層會變成{d}，挖法一樣。', nether='只在地獄出現。', up='{t}以上', ow='主世界', nt='地獄',
          f3='看目前高度：Java 版按 F3，基岩版在設定裡開啟顯示座標。',
          coal='山上和洞穴牆面非常多。', copper='鐘乳石洞穴特別多。', iron='Y 16 附近的洞穴和 Y 80 以上的山頂兩處最多。',
          gold='惡地生態域可一直出現到 Y 256。', diamond='深處岩漿多，記得帶水桶，也不要垂直往下挖。',
          emerald='只在山地生態域出現。跟村民交易比較容易。', debris='不怕爆炸。很多人在地獄用床或 TNT 炸開來找。'),
'es': dict(h='Altura del mineral y cómo picarlo', rng='Aparece entre Y {a} e Y {b}.', best='Más común en: Y {y}', tool='{o} necesita {t} o mejor. Con un pico más débil no suelta nada.',
          deep='Por debajo de Y 0, en la capa de pizarra profunda, aparece como {d}. Se pica igual.', nether='Solo aparece en el Nether.', up='{t} o más', ow='Mundo normal', nt='Nether',
          f3='Para ver tu altura: F3 en Java Edition, o activa Mostrar coordenadas en Bedrock.',
          coal='Muy común en lo alto de las montañas y en paredes de cuevas.', copper='Abunda en las cuevas de espeleotemas.', iron='Dos zonas buenas: cuevas cerca de Y 16 y cimas por encima de Y 80.',
          gold='En los biomas de badlands (mesa) aparece hasta Y 256.', diamond='En lo profundo hay mucha lava. Lleva un cubo de agua y no caves en vertical.',
          emerald='Solo en biomas de montaña. Es más fácil conseguirla comerciando con aldeanos.', debris='Resiste explosiones. Muchos hacen explotar camas o TNT en el Nether para encontrarla.'),
'pt': dict(h='Altura do minério e como minerar', rng='Aparece entre Y {a} e Y {b}.', best='Mais comum em: Y {y}', tool='{o} precisa de {t} ou melhor. Com uma picareta mais fraca nada cai.',
          deep='Abaixo de Y 0, na camada de ardósia profunda, aparece como {d}. Minera-se do mesmo jeito.', nether='Só aparece no Nether.', up='{t} ou melhor', ow='Superfície', nt='Nether',
          f3='Para ver sua altura: F3 na Java Edition, ou ative Mostrar coordenadas na Bedrock.',
          coal='Muito comum no alto das montanhas e nas paredes das cavernas.', copper='Aparece muito nas cavernas de espeleotemas.', iron='Dois lugares bons: cavernas perto de Y 16 e topos de montanha acima de Y 80.',
          gold='Nos biomas de badlands (mesa) aparece até Y 256.', diamond='No fundo há muita lava. Leve um balde de água e não cave direto para baixo.',
          emerald='Só em biomas de montanha. Trocar com aldeões é mais fácil.', debris='Resiste a explosões. Muitos explodem camas ou TNT no Nether para achar.'),
'de': dict(h='Erzhöhe und Abbau', rng='Kommt zwischen Y {a} und Y {b} vor.', best='Am häufigsten bei: Y {y}', tool='{o} braucht {t} oder besser. Mit einer schwächeren Spitzhacke droppt nichts.',
          deep='Unter Y 0, in der Tiefenschiefer-Schicht, erscheint es als {d}. Abbau genauso.', nether='Nur im Nether.', up='ab {t}', ow='Oberwelt', nt='Nether',
          f3='Höhe anzeigen: F3 in der Java Edition, in Bedrock „Koordinaten anzeigen“ in den Einstellungen.',
          coal='Sehr häufig hoch in Bergen und an Höhlenwänden.', copper='Besonders häufig in Tropfsteinhöhlen.', iron='Zwei gute Stellen: Höhlen um Y 16 und Berggipfel über Y 80.',
          gold='In Tafelberg-Biomen (Badlands) bis Y 256.', diamond='Tief unten gibt es viel Lava. Wassereimer mitnehmen und nie senkrecht nach unten graben.',
          emerald='Nur in Berg-Biomen. Handel mit Dorfbewohnern ist einfacher.', debris='Explosionsfest. Viele sprengen Betten oder TNT im Nether, um es freizulegen.'),
'fr': dict(h='Hauteur du minerai et minage', rng='Se trouve entre Y {a} et Y {b}.', best='Le plus fréquent à : Y {y}', tool='{o} demande {t} ou mieux. Avec une pioche plus faible, rien ne tombe.',
          deep='Sous Y 0, dans la couche d’ardoise des abîmes, il apparaît comme {d}. Même méthode.', nether='Uniquement dans le Nether.', up='{t} ou mieux', ow='Surface', nt='Nether',
          f3='Voir sa hauteur : F3 en Java Edition, ou activez Afficher les coordonnées dans Bedrock.',
          coal='Très courant en haut des montagnes et sur les parois des grottes.', copper='Particulièrement courant dans les grottes à spéléothèmes.', iron='Deux zones : les grottes vers Y 16 et les sommets au-dessus de Y 80.',
          gold='Dans les badlands, il apparaît jusqu’à Y 256.', diamond='En profondeur, beaucoup de lave. Prenez un seau d’eau et ne creusez jamais tout droit vers le bas.',
          emerald='Seulement dans les biomes de montagne. Le commerce avec les villageois est plus simple.', debris='Résiste aux explosions. Beaucoup font exploser des lits ou de la TNT dans le Nether pour en trouver.'),
}


def family(it, src_blocks):
    if it in BLOCK:
        return BLOCK[it]
    if it in EXTRA:
        return EXTRA[it]
    for b in src_blocks:
        if b in BLOCK:
            return BLOCK[b]
    return None


def bar(f, lab):
    """높이 막대: 전체 범위 중 나오는 구간과 많이 나오는 높이 표시"""
    dim, a, b, best, _ = ORES[f]
    lo, hi = (-64, 320) if dim == 'o' else (0, 128)
    pct = lambda y: round((y - lo) / (hi - lo) * 100, 1)
    marks = ''.join(f'<i class="pk" style="left:{pct(y)}%"></i>' for y in best)
    zero = f'<i class="z" style="left:{pct(0)}%"></i>' if dim == 'o' else ''
    return (f'<div class="ybar" role="img" aria-label="Y {a} ~ {b}"><div class="yt">{zero}<b style="left:{pct(a)}%;width:{pct(b) - pct(a)}%"></b>{marks}</div>'
            f'<div class="yl"><span>Y {lo}</span><span>{lab}</span><span>Y {hi}</span></div></div>')
