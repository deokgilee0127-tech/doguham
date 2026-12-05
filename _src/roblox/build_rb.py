#!/usr/bin/env python3
"""떡도구 로블록스 공략 빌더.
guides/<언어>/<slug>.txt + data.py 표 → OUT/roblox/ (한국어), OUT/<lang>/roblox/ (다국어)
build.py 가 마지막에 run() 을 부르고, 돌려받은 주소를 sitemap.xml 에 넣는다.
공략 글 형식: 1줄 제목, 2줄 설명, 나머지 본문. ## 제목, - 목록, 1. 순서, > 팁, | 표 |, %% 표이름(data.py 표).
로블록스, 각 게임 개발사와 관련 없다는 문구 필수. 게임 그림, 로고는 쓰지 않는다."""
import os, sys, json, re, html

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'minecraft'))
import build_mc as MC  # 같은 화면 틀(CSS, 언어 목록, 한국어 조사)
import data as DT

esc = html.escape
LANGS = MC.LANGS

GAMES = {
    'blox-fruits': dict(name='Blox Fruits', ko='블록스 피스', ja='ブロックスフルーツ', dev='Gamer Robot', c='#2a7de1'),
    '99-nights': dict(name='99 Nights in the Forest', ko='숲속에서의 99일 밤', ja='森の中の99夜', dev='Grandma\'s Favourite Games', c='#2f8f4e'),
    'adopt-me': dict(name='Adopt Me!', ko='입양하세요', ja='アダプトミー', dev='Uplift Games', c='#d1477a'),
    'mm2': dict(name='Murder Mystery 2', ko='머더 미스터리 2', ja='マーダーミステリー2', dev='Nikilis', c='#7a4fd1'),
    'fisch': dict(name='Fisch', ko='피쉬', ja='フィッシュ', c='#1a8fa0'),
}

T = {
'ko': dict(brand='떡도구', guide='로블록스 공략', all='도구 전체', guides='공략',
  hub_title='로블록스 공략 모음: 블록스 피스, 99일 밤, 입양하세요 | 떡도구',
  hub_desc='로블록스 인기 게임 공략 모음. 블록스 피스 열매 가격·레벨·종족·격투 스타일, 숲속에서의 99일 밤 조합법·직업, 입양하세요 네온 펫, 머더 미스터리 2, 피쉬 낚싯대를 표로 정리했어요.',
  hub_h1='로블록스 공략 모음', hub_lead='많이 하는 로블록스 게임의 조합법, 가격표, 레벨 순서를 표로 정리했어요. 여러 공략 사이트를 서로 맞춰 보고 확인한 날짜를 함께 적어요.',
  rod='낚싯대', price='가격(C$)', where='파는 곳', free='무료', start='처음부터 가짐', travel='떠돌이 상인(Travelling Merchant)',
  style='격투 스타일', seacol='바다', npc='배우는 곳(NPC)', frag='조각', cls='직업', dia='다이아몬드', startitem='시작 아이템',
  more='다른 공략', checked='확인한 날짜 {d}. 게임 업데이트로 값이 바뀔 수 있어요.',
  fruit='열매', type='종류', rarity='등급', beli='베리', robux='로벅스', island='섬', level='레벨', item='아이템', mats='재료', tier='제작대 {n}단계', anvil='도구 작업대(모루)',
  types=dict(natural='자연계', elemental='원소계', beast='동물계'), rar=dict(mythical='신화', legendary='전설', rare='희귀', uncommon='고급', common='일반'),
  sea=['','첫 번째 바다','두 번째 바다','세 번째 바다'],
  disc='로블록스(Roblox Corporation)나 각 게임 개발사의 공식 서비스가 아니고, 관련이나 승인도 없어요. 게임 이름은 각 소유자의 상표예요. 정보는 여러 공략 자료를 대조해 정리한 참고용이에요.'),
'en': dict(brand='Tteokdogu', guide='Roblox Guides', all='All tools', guides='Guides',
  hub_title='Roblox guides: Blox Fruits, 99 Nights in the Forest, Adopt Me | Tteokdogu',
  hub_desc='Roblox guides in clear tables: Blox Fruits fruits, levels, races and fighting styles, 99 Nights in the Forest recipes and classes, Adopt Me neon pets, Murder Mystery 2 and Fisch rods.',
  hub_h1='Roblox guides', hub_lead='Recipes, price lists and level routes for popular Roblox games, in tables. We cross-check several guide sites and show the date we checked.',
  rod='Rod', price='Price (C$)', where='Where', free='Free', start='Starter rod', travel='Travelling Merchant',
  style='Fighting style', seacol='Sea', npc='Teacher (NPC)', frag='Fragments', cls='Class', dia='Diamonds', startitem='Starting items',
  more='More guides', checked='Checked on {d}. Values can change with game updates.',
  fruit='Fruit', type='Type', rarity='Rarity', beli='Beli', robux='Robux', island='Island', level='Level', item='Item', mats='Materials', tier='Crafting Bench {n}', anvil='Tool Workshop (anvil)',
  types=dict(natural='Natural', elemental='Elemental', beast='Beast'), rar=dict(mythical='Mythical', legendary='Legendary', rare='Rare', uncommon='Uncommon', common='Common'),
  sea=['','First Sea','Second Sea','Third Sea'],
  disc='Not an official service of Roblox Corporation or any game developer, and not affiliated with or endorsed by them. Game names are trademarks of their owners. Information is compiled from several guide sources for reference.'),
'ja': dict(brand='Tteokdogu', guide='ロブロックス攻略', all='すべてのツール', guides='攻略',
  hub_title='ロブロックス攻略まとめ: ブロックスフルーツ、99夜、アダプトミー | Tteokdogu',
  hub_desc='ブロックスフルーツの実の値段とレベル上げの順番、森の中の99夜のクラフトレシピ、アダプトミーのネオンペットの作り方を表でまとめました。',
  hub_h1='ロブロックス攻略まとめ', hub_lead='人気のロブロックスゲームのレシピ、価格表、レベル上げルートを表にしました。複数の攻略サイトを照らし合わせ、確認した日付も書いています。',
  rod='釣り竿', price='価格(C$)', where='売っている場所', free='無料', start='最初から持っている', travel='旅商人(Travelling Merchant)',
  style='格闘スタイル', seacol='海', npc='教えてくれるNPC', frag='フラグメント', cls='クラス', dia='ダイヤ', startitem='初期アイテム',
  more='ほかの攻略', checked='{d} 確認。ゲームのアップデートで変わることがあります。',
  fruit='実', type='タイプ', rarity='レア度', beli='ベリー', robux='Robux', island='島', level='レベル', item='アイテム', mats='素材', tier='作業台 レベル{n}', anvil='ツール作業台(金床)',
  types=dict(natural='自然系', elemental='自然元素系', beast='動物系'), rar=dict(mythical='神話', legendary='伝説', rare='レア', uncommon='アンコモン', common='コモン'),
  sea=['','1番目の海','2番目の海','3番目の海'],
  disc='Roblox Corporationや各ゲーム開発者の公式サービスではなく、関係も承認もありません。ゲーム名は各所有者の商標です。情報は複数の攻略資料を照合した参考用です。'),
'zh-tw': dict(brand='Tteokdogu', guide='Roblox 攻略', all='所有工具', guides='攻略',
  hub_title='Roblox 攻略合集：Blox Fruits、森林中的99夜、Adopt Me | Tteokdogu',
  hub_desc='Blox Fruits 果實價格與練等順序、森林中的99夜合成配方、Adopt Me 霓虹寵物做法，用表格整理。',
  hub_h1='Roblox 攻略合集', hub_lead='熱門 Roblox 遊戲的配方、價格表和練等路線，整理成表格。我們比對多個攻略網站，並標出確認日期。',
  rod='釣竿', price='價格（C$）', where='購買地點', free='免費', start='一開始就有', travel='旅行商人（Travelling Merchant）',
  style='格鬥風格', seacol='海域', npc='教學 NPC', frag='碎片', cls='職業', dia='鑽石', startitem='初始物品',
  more='其他攻略', checked='{d} 確認。遊戲更新後數值可能改變。',
  fruit='果實', type='類型', rarity='稀有度', beli='Beli', robux='Robux', island='島嶼', level='等級', item='物品', mats='材料', tier='工作台 {n} 級', anvil='工具工作台（鐵砧）',
  types=dict(natural='自然系', elemental='元素系', beast='動物系'), rar=dict(mythical='神話', legendary='傳說', rare='稀有', uncommon='罕見', common='普通'),
  sea=['','第一片海','第二片海','第三片海'],
  disc='非 Roblox Corporation 或任何遊戲開發者的官方服務，與其無關也未經認可。遊戲名稱為各所有者的商標。資訊由多個攻略來源比對整理，僅供參考。'),
'es': dict(brand='Tteokdogu', guide='Guías de Roblox', all='Todas las herramientas', guides='Guías',
  hub_title='Guías de Roblox: Blox Fruits, 99 Nights in the Forest, Adopt Me | Tteokdogu',
  hub_desc='Precios de frutas y orden de niveles de Blox Fruits, recetas de crafteo de 99 Nights in the Forest y cómo hacer mascotas neón en Adopt Me, en tablas claras.',
  hub_h1='Guías de Roblox', hub_lead='Recetas, listas de precios y rutas de nivel de juegos populares de Roblox, en tablas. Comparamos varias webs de guías y mostramos la fecha de revisión.',
  rod='Caña', price='Precio (C$)', where='Dónde', free='Gratis', start='Caña inicial', travel='Mercader ambulante (Travelling Merchant)',
  style='Estilo de lucha', seacol='Mar', npc='Maestro (NPC)', frag='Fragmentos', cls='Clase', dia='Diamantes', startitem='Objetos iniciales',
  more='Más guías', checked='Revisado el {d}. Los valores pueden cambiar con las actualizaciones.',
  fruit='Fruta', type='Tipo', rarity='Rareza', beli='Beli', robux='Robux', island='Isla', level='Nivel', item='Objeto', mats='Materiales', tier='Mesa de crafteo {n}', anvil='Taller de herramientas (yunque)',
  types=dict(natural='Natural', elemental='Elemental', beast='Bestia'), rar=dict(mythical='Mítica', legendary='Legendaria', rare='Rara', uncommon='Poco común', common='Común'),
  sea=['','Primer Mar','Segundo Mar','Tercer Mar'],
  disc='No es un servicio oficial de Roblox Corporation ni de ningún desarrollador, ni está afiliado ni respaldado por ellos. Los nombres de los juegos son marcas de sus dueños. La información se reúne de varias guías como referencia.'),
'pt': dict(brand='Tteokdogu', guide='Guias de Roblox', all='Todas as ferramentas', guides='Guias',
  hub_title='Guias de Roblox: Blox Fruits, 99 Nights in the Forest, Adopt Me | Tteokdogu',
  hub_desc='Preços das frutas e ordem de níveis do Blox Fruits, receitas de crafting do 99 Nights in the Forest e como fazer pets neon no Adopt Me, em tabelas.',
  hub_h1='Guias de Roblox', hub_lead='Receitas, tabelas de preço e rotas de nível de jogos populares do Roblox, em tabelas. Comparamos vários sites de guias e mostramos a data da checagem.',
  rod='Vara', price='Preço (C$)', where='Onde', free='Grátis', start='Vara inicial', travel='Mercador viajante (Travelling Merchant)',
  style='Estilo de luta', seacol='Mar', npc='Professor (NPC)', frag='Fragmentos', cls='Classe', dia='Diamantes', startitem='Itens iniciais',
  more='Mais guias', checked='Verificado em {d}. Os valores podem mudar com atualizações.',
  fruit='Fruta', type='Tipo', rarity='Raridade', beli='Beli', robux='Robux', island='Ilha', level='Nível', item='Item', mats='Materiais', tier='Bancada {n}', anvil='Oficina de ferramentas (bigorna)',
  types=dict(natural='Natural', elemental='Elemental', beast='Fera'), rar=dict(mythical='Mítica', legendary='Lendária', rare='Rara', uncommon='Incomum', common='Comum'),
  sea=['','Primeiro Mar','Segundo Mar','Terceiro Mar'],
  disc='Não é um serviço oficial da Roblox Corporation nem de nenhum desenvolvedor, e não é afiliado nem endossado por eles. Os nomes dos jogos são marcas de seus donos. As informações vêm de várias fontes de guias, para referência.'),
'de': dict(brand='Tteokdogu', guide='Roblox-Anleitungen', all='Alle Werkzeuge', guides='Anleitungen',
  hub_title='Roblox-Anleitungen: Blox Fruits, 99 Nights in the Forest, Adopt Me | Tteokdogu',
  hub_desc='Fruchtpreise und Level-Reihenfolge in Blox Fruits, Crafting-Rezepte in 99 Nights in the Forest und Neon-Haustiere in Adopt Me, übersichtlich in Tabellen.',
  hub_h1='Roblox-Anleitungen', hub_lead='Rezepte, Preislisten und Level-Routen beliebter Roblox-Spiele in Tabellen. Wir gleichen mehrere Guide-Seiten ab und nennen das Prüfdatum.',
  rod='Angel', price='Preis (C$)', where='Wo', free='Gratis', start='Startangel', travel='Reisender Händler (Travelling Merchant)',
  style='Kampfstil', seacol='Meer', npc='Lehrer (NPC)', frag='Fragmente', cls='Klasse', dia='Diamanten', startitem='Startgegenstände',
  more='Weitere Anleitungen', checked='Geprüft am {d}. Werte können sich mit Updates ändern.',
  fruit='Frucht', type='Typ', rarity='Seltenheit', beli='Beli', robux='Robux', island='Insel', level='Level', item='Gegenstand', mats='Material', tier='Werkbank Stufe {n}', anvil='Werkzeugwerkstatt (Amboss)',
  types=dict(natural='Natürlich', elemental='Elementar', beast='Bestie'), rar=dict(mythical='Mythisch', legendary='Legendär', rare='Selten', uncommon='Ungewöhnlich', common='Gewöhnlich'),
  sea=['','Erstes Meer','Zweites Meer','Drittes Meer'],
  disc='Kein offizieller Dienst der Roblox Corporation oder eines Spieleentwicklers, nicht mit ihnen verbunden oder von ihnen unterstützt. Spielnamen sind Marken ihrer Inhaber. Die Angaben stammen aus mehreren Guide-Quellen und dienen zur Orientierung.'),
'fr': dict(brand='Tteokdogu', guide='Guides Roblox', all='Tous les outils', guides='Guides',
  hub_title='Guides Roblox : Blox Fruits, 99 Nights in the Forest, Adopt Me | Tteokdogu',
  hub_desc="Prix des fruits et ordre des niveaux de Blox Fruits, recettes de craft de 99 Nights in the Forest et comment faire des animaux néon dans Adopt Me, en tableaux.",
  hub_h1='Guides Roblox', hub_lead="Recettes, listes de prix et parcours de niveau des jeux Roblox populaires, en tableaux. Nous comparons plusieurs sites de guides et indiquons la date de vérification.",
  rod='Canne', price='Prix (C$)', where='Où', free='Gratuit', start='Canne de départ', travel='Marchand ambulant (Travelling Merchant)',
  style='Style de combat', seacol='Mer', npc='Maître (PNJ)', frag='Fragments', cls='Classe', dia='Diamants', startitem='Objets de départ',
  more='Autres guides', checked='Vérifié le {d}. Les valeurs peuvent changer avec les mises à jour.',
  fruit='Fruit', type='Type', rarity='Rareté', beli='Beli', robux='Robux', island='Île', level='Niveau', item='Objet', mats='Matériaux', tier='Établi niveau {n}', anvil="Atelier d'outils (enclume)",
  types=dict(natural='Naturel', elemental='Élémentaire', beast='Bête'), rar=dict(mythical='Mythique', legendary='Légendaire', rare='Rare', uncommon='Peu commun', common='Commun'),
  sea=['','Première Mer','Deuxième Mer','Troisième Mer'],
  disc="Ce n'est pas un service officiel de Roblox Corporation ni d'un développeur de jeu, sans affiliation ni approbation. Les noms des jeux sont des marques de leurs propriétaires. Informations compilées à partir de plusieurs guides, à titre indicatif."),
}
ORD = {1: 'First', 2: 'Second', 3: 'Third'}


def run(out_dir, site, adsense):
    idx = json.load(open(os.path.join(HERE, 'guides', 'index.json'), encoding='utf-8'))
    urls = []
    for code, hl, locale, lname in LANGS:
        S = T[code]
        base = '/roblox/' if code == 'ko' else f'/{code}/roblox/'
        cjk = code in ('ko', 'ja', 'zh-tw')
        font = {'ja': 'family=IBM+Plex+Sans+JP:wght@400;500;600;700&', 'zh-tw': 'family=Noto+Sans+TC:wght@400;500;600;700&'}.get(code, '')
        fam = {'ja': '"IBM Plex Sans JP",', 'zh-tw': '"Noto Sans TC",'}.get(code, '')
        guides = []
        for g in idx:
            fp = os.path.join(HERE, 'guides', code, g['slug'] + '.txt')
            if os.path.exists(fp):
                ls = open(fp, encoding='utf-8').read().split('\n')
                guides.append(dict(g, t=ls[0].strip(), d=ls[1].strip(), b='\n'.join(ls[2:]).strip()))
        if not guides:
            continue

        def gname(k):
            G = GAMES[k]
            return G.get(code, G['name']) if code in ('ko', 'ja') else G['name']

        def avail(slug=None):
            return [c for c, _, _, _ in LANGS if (os.path.exists(os.path.join(HERE, 'guides', c, slug + '.txt')) if slug else os.path.isdir(os.path.join(HERE, 'guides', c)))]

        def head(title, desc, r, path, av):
            url = site + base + path
            alt = ''.join(f'<link rel="alternate" hreflang="{h2}" href="{site}{"/roblox/" if c2 == "ko" else f"/{c2}/roblox/"}{path}">\n' for c2, h2, _, _ in LANGS if c2 in av)
            if 'en' in av:
                alt += f'<link rel="alternate" hreflang="x-default" href="{site}/en/roblox/{path}">\n'
            css = MC.CSS + CSS + (f'body{{font-family:{fam}"IBM Plex Sans KR",system-ui,sans-serif}}' if fam else '') + ('' if code == 'ko' else ('body{word-break:normal;line-break:strict}' if cjk else 'body{word-break:normal}'))
            return f'''<!DOCTYPE html>
<html lang="{hl}">
<head>
<meta charset="utf-8">
<script>(function(h){{if(/^doguham\\.pages\\.dev$|^www\\./.test(h))location.replace("{site}"+location.pathname+location.search+location.hash)}})(location.hostname)</script>
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:type" content="article">
<meta property="og:url" content="{url}">
<meta property="og:site_name" content="{S['brand']}">
<meta property="og:locale" content="{locale}">
<link rel="canonical" href="{url}">
{alt}<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-{adsense}" crossorigin="anonymous"></script>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 32 32%27%3E%3Crect width=%2732%27 height=%2732%27 rx=%278%27 fill=%27%23c4401a%27/%3E%3Crect x=%2712%27 y=%2710%27 width=%2712%27 height=%2712%27 rx=%273%27 fill=%27%23fff%27/%3E%3C/svg%3E">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?{font}family=IBM+Plex+Sans+KR:wght@400;500;600;700&family=IBM+Plex+Mono:wght@500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="{r}assets/site.css">
<style>{css}</style>
</head>
<body>'''

        def top(r, hub):
            home = r + ('' if code == 'ko' else code + '/')
            return f'''<div class="wrap"><header class="top">
  <a class="mark" href="{home}"><i></i><span>{S['brand']}</span></a>
  <nav aria-label="{S['guide']}"><a href="{hub}" aria-current=page>{S['guide']}</a><a href="{home}">{S['all']}</a></nav>
</header></div>'''

        def foot(r, path, av):
            langs = ''.join(f'<a href="{r}{"" if c2 == "ko" else c2 + "/"}roblox/{path}" hreflang="{h2}"{" aria-current=true" if c2 == code else ""}>{n2}</a>' for c2, h2, _, n2 in LANGS if c2 in av)
            return f'''<footer><div class="wrap"><nav class="langs" aria-label="Language">{langs}</nav><span class="mcdisc">{S['disc']}</span><span>{S['brand']}. Jueun Company. contact@tteokdogu.com</span></div></footer>
<script src="{r}assets/site.js"></script>'''

        def tag(g):
            return f'<small class="gtag" style="--g:{GAMES[g["game"]]["c"]}">{esc(gname(g["game"]))}</small>'

        def gcards(gl, rg, tg=True):
            return ''.join(f'<a class="gc" href="{rg}{g["slug"]}/"><span>{tag(g) if tg else ""}<b>{esc(g["t"])}</b><em>{esc(g["d"])}</em></span></a>' for g in gl)

        def num(n):
            return f'{n:,}'.replace(',', '.') if code in ('es', 'pt', 'de') else (f'{n:,}'.replace(',', ' ') if code == 'fr' else f'{n:,}')

        def table(hd, rows, cls=''):
            return f'<div class="tw"><table class="rt {cls}"><thead><tr>' + ''.join(f'<th>{h}</th>' for h in hd) + '</tr></thead><tbody>' + ''.join('<tr>' + ''.join(f'<td>{c}</td>' for c in r) + '</tr>' for r in rows) + '</tbody></table></div>'

        def mats(m):
            return ', '.join(f'{esc(DT.MAT[k][code])} <b class="mono">{v}</b>' for k, v in m.items())

        def directive(name):
            a = name.split()
            if a[0] == 'fruits':
                fn = lambda f: f'<b>{esc(DT.FRUIT_KO[f])}</b> <span class="en">{f}</span>' if code == 'ko' else f'<b>{f}</b>'
                rows = [[fn(f), S['types'][t], f'<span class="rr {r}">{S["rar"][r]}</span>', f'<span class="mono">{num(b)}</span>', f'<span class="mono">{num(x)}</span>'] for f, t, r, b, x in DT.FRUITS]
                return table([S['fruit'], S['type'], S['rarity'], S['beli'], S['robux']], rows, 'num45') + f'<p class="chk">{S["checked"].format(d=DT.FRUITS_CHECKED)}</p>'
            if a[0] == 'islands':
                n = int(a[1])
                rows = [[f'<span class="mono">{i + 1}</span>', esc(nm), f'<span class="mono">{lo}~{hi}</span>'] for i, (nm, lo, hi) in enumerate(DT.ISLANDS[n])]
                cap = S['sea'][n]
                return f'<h3>{esc(cap)}</h3>' + table(['#', S['island'], S['level']], rows)
            if a[0] == 'bench':
                n = int(a[1])
                rows = [[f'<b>{esc(it)}</b>', mats(m)] for t, it, m in DT.BENCH if t == n]
                return f'<h3>{esc(S["tier"].format(n=n))}</h3>' + table([S['item'], S['mats']], rows)
            if a[0] == 'anvil':
                rows = [[f'<b>{esc(it)}</b>', mats(m)] for it, m in DT.ANVIL]
                return f'<h3>{esc(S["anvil"])}</h3>' + table([S['item'], S['mats']], rows)
            if a[0] == 'rods':
                rows = [[f'<b>{esc(n)}</b>', f'<span class="mono">{num(c)}</span>' if c else S['free'], esc(S['start'] if w == 'start' else S['travel'] if w == 'travel' else w)] for n, c, w in DT.RODS]
                return table([S['rod'], S['price'], S['where']], rows, 'num2') + f'<p class="chk">{S["checked"].format(d=DT.FRUITS_CHECKED)}</p>'
            if a[0] == 'styles':
                rows = [[f'<b>{esc(n)}</b>', f'<span class="mono">{sea}</span>', esc(npc), f'<span class="mono">{num(b)}</span>' if b else '-', f'<span class="mono">{num(f)}</span>' if f else '-'] for n, sea, npc, b, f in DT.STYLES]
                return table([S['style'], S['seacol'], S['npc'], S['beli'], S['frag']], rows, 'num45')
            if a[0] == 'classes':
                rows = [[f'<b>{esc(n)}</b>', f'<span class="mono">{num(c)}</span>', esc(it)] for n, c, it in DT.CLASSES]
                return table([S['cls'], S['dia'], S['startitem']], rows, 'num2')
            if a[0] == 'checked':
                return f'<p class="chk">{S["checked"].format(d=a[1])}</p>'
            raise SystemExit('unknown directive ' + name)

        def inline(t):
            t = esc(t, quote=False)
            t = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', t)
            t = re.sub(r'\{\{([a-z0-9-]+)\}\}', lambda m: f'<a href="../{m.group(1)}/">' + esc(next((g['t'] for g in guides if g['slug'] == m.group(1)), m.group(1))) + '</a>', t)
            return t

        def body(b):
            out = []
            for blk in re.split(r'\n\s*\n', b):
                ls = [l.strip() for l in blk.strip().split('\n') if l.strip()]
                while ls and (ls[0].startswith('## ') or ls[0].startswith('%% ')):
                    out.append(f'<h2>{inline(ls[0][3:])}</h2>' if ls[0].startswith('## ') else directive(ls[0][3:].strip()))
                    ls = ls[1:]
                if not ls:
                    continue
                kind = lambda l: 'ul' if l.startswith('- ') else 'ol' if re.match(r'\d+\. ', l) else 'tip' if l.startswith('> ') else 'tb' if l.startswith('|') else 'dir' if l.startswith('%% ') else 'p'
                runs = []
                for l in ls:
                    k = kind(l)
                    if runs and runs[-1][0] == k and k != 'dir':
                        runs[-1][1].append(l)
                    else:
                        runs.append((k, [l]))
                for k, rl in runs:
                    if k == 'ul':
                        out.append('<ul>' + ''.join(f'<li>{inline(l[2:])}</li>' for l in rl) + '</ul>')
                    elif k == 'ol':
                        out.append('<ol>' + ''.join(f'<li>{inline(l.split(". ", 1)[1])}</li>' for l in rl) + '</ol>')
                    elif k == 'tip':
                        out.append('<aside class="tip">' + inline(' '.join(l[2:] for l in rl)) + '</aside>')
                    elif k == 'tb':
                        cells = [[inline(c.strip()) for c in l.strip('|').split('|')] for l in rl if not re.match(r'^\|[\s:|-]+\|$', l)]
                        out.append(table(cells[0], cells[1:]))
                    elif k == 'dir':
                        out.append(directive(rl[0][3:].strip()))
                    else:
                        out.append(f'<p>{inline(" ".join(rl))}</p>')
            return ''.join(out)

        def write(path, page):
            p = os.path.join(out_dir, base.strip('/'), path, 'index.html')
            os.makedirs(os.path.dirname(p), exist_ok=True)
            page = MC.josa(page) if code == 'ko' else page
            for ch in '—–':
                if ch in page:
                    raise SystemExit(f'DASH in roblox {code} {path}')
            open(p, 'w', encoding='utf-8').write(page)
            urls.append(site + base + (path + '/' if path else ''))

        # 공략 글
        gr = '../../' if code == 'ko' else '../../../'
        for g in guides:
            av = avail(g['slug'])
            others = [x for x in guides if x['slug'] != g['slug']]
            others.sort(key=lambda x: x['game'] != g['game'])
            ld = json.dumps({"@context": "https://schema.org", "@type": "Article", "headline": g['t'], "description": g['d'], "inLanguage": hl,
                             "about": {"@type": "VideoGame", "name": GAMES[g['game']]['name']},
                             "author": {"@type": "Organization", "name": "Jueun Company"}, "publisher": {"@type": "Organization", "name": S['brand']}}, ensure_ascii=False)
            page = head(g['t'] + ' | ' + S['brand'], g['d'], gr, g['slug'] + '/', av) + top(gr, '../') + f'''
<main class="wrap mc">
  <nav class="crumb"><a href="../">{S['guide']}</a> / <span>{esc(gname(g['game']))}</span></nav>
  <div class="head rise">{tag(g)}<h1>{esc(g['t'])}</h1><p class="lead">{esc(g['d'])}</p></div>
  <div class="cols">
    <article class="art blk">{body(g['b'])}</article>
    <aside class="side2"><h2>{S['more']}</h2><div class="gcs sm">{gcards(others, '../')}</div></aside>
  </div>
</main>
<script type="application/ld+json">{ld}</script>''' + foot(gr, g['slug'] + '/', av) + '\n</body>\n</html>\n'
            write(g['slug'], page)
        # 허브
        r = '../' if code == 'ko' else '../../'
        secs = ''
        for k in GAMES:
            gl = [g for g in guides if g['game'] == k]
            if gl:
                sub = '' if gname(k) == GAMES[k]['name'] else f' <span class="en">{GAMES[k]["name"]}</span>'
                secs += f'<section class="blk"><h2>{esc(gname(k))}{sub}</h2><div class="gcs">{gcards(gl, "", False)}</div></section>'
        page = head(S['hub_title'], S['hub_desc'], r, '', avail()) + top(r, '') + f'''
<main class="wrap mc">
  <div class="head rise"><h1>{S['hub_h1']}</h1><p class="lead">{S['hub_lead']}</p></div>
  {secs}
</main>''' + foot(r, '', avail()) + '\n</body>\n</html>\n'
        write('', page)
        print('built roblox', code, len(guides) + 1)
    return urls


CSS = '''
.gtag{display:inline-block;width:max-content;font-size:12px;font-weight:600;padding:2px 8px;border-radius:99px;background:color-mix(in srgb,var(--g) 14%,transparent);color:var(--g);margin-bottom:6px}
.en{font-size:.82em;color:var(--mute);font-weight:500}.tw{overflow-x:auto;margin:10px 0 6px;border:1px solid var(--line);border-radius:10px}
.rt{width:100%;border-collapse:collapse;font-size:15px;line-height:1.5}.rt th,.rt td{padding:8px 12px;text-align:left;border-top:1px solid var(--line);vertical-align:top}.rt thead th{border-top:0;background:var(--sunk);font-size:13.5px;color:var(--mute);font-weight:600;white-space:nowrap}
.rt.num2 td:nth-child(2),.rt.num2 th:nth-child(2){text-align:right;white-space:nowrap}.rt.num45 td:nth-child(4),.rt.num45 td:nth-child(5),.rt.num45 th:nth-child(4),.rt.num45 th:nth-child(5){text-align:right;white-space:nowrap}.rt tbody tr:hover{background:color-mix(in srgb,var(--acc) 5%,transparent)}
.rt.num45{min-width:560px}.rr{font-weight:600;font-size:13.5px}.rr.mythical{color:#c0392b}.rr.legendary{color:#b9770e}.rr.rare{color:#2a7de1}.rr.uncommon{color:#2f8f4e}.rr.common{color:var(--mute)}
.art h3{font-size:16.5px;margin:22px 0 6px;color:var(--ink)}.chk{font-size:13px;color:var(--mute)!important;margin:4px 0 14px!important}
@media(prefers-color-scheme:dark){.rr.mythical{color:#ff7a6b}.rr.legendary{color:#f0b54a}.rr.rare{color:#6aaef5}.rr.uncommon{color:#5cc98a}}'''

if __name__ == '__main__':
    run(os.environ.get('OUT', '../..'), 'https://tteokdogu.com', 'pub-2538261500485459')
