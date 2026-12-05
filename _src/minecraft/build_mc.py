#!/usr/bin/env python3
"""떡도구 크래프트 도감 (마인크래프트 조합법, 얻는 곳) 빌더.
data.json (prep.py 가 만듦) → OUT/minecraft/ (한국어), OUT/<lang>/minecraft/ (다국어)
build.py 가 마지막에 run() 을 부르고, 돌려받은 주소를 sitemap.xml 에 넣는다.
모장 사용 규정: 공식처럼 보이지 않게, '마인크래프트'는 부제로만, 공식 아님 문구 필수, 게임 그림 안 씀."""
import os, json, html, hashlib
import cats as CT, re
from gstr import G
import ores as OR
import plans as PL
import how as HW

HERE = os.path.dirname(os.path.abspath(__file__))
LANGS = [('ko', 'ko', 'ko_KR', '한국어'), ('en', 'en', 'en_US', 'English'), ('ja', 'ja', 'ja_JP', '日本語'),
         ('zh-tw', 'zh-Hant', 'zh_TW', '繁體中文'), ('es', 'es', 'es_ES', 'Español'), ('pt', 'pt', 'pt_BR', 'Português'),
         ('de', 'de', 'de_DE', 'Deutsch'), ('fr', 'fr', 'fr_FR', 'Français')]

T = {
'ko': dict(brand='떡도구', guide='크래프트 도감', all='도구 전체', home='도감 홈',
  hub_title='떡도구 크래프트 도감 | 마인크래프트 조합법과 아이템 얻는 곳 검색',
  hub_desc='마인크래프트 아이템 {n}개의 조합법, 화로 굽기, 어떤 블록과 몹에서 나오는지, 이 재료로 만들 수 있는 것까지 한국어로 바로 찾아보세요.',
  hub_h1='마인크래프트 조합법과 얻는 곳, 한 번에 찾기', hub_lead='아이템 이름을 치면 만드는 법, 화로에서 굽는 법, 어떤 블록과 몹에서 나오는지 바로 보여 드려요. 자바 에디션 {v} 기준이에요.',
  search='아이템 이름 검색 (예: 곡괭이, 횃불, 침대)', popular='많이 찾는 아이템', every='전체 아이템 {n}개', none='찾는 아이템이 없어요',
  title='{n} 조합법과 얻는 곳 | 마인크래프트 크래프트 도감', desc='마인크래프트 {n} 만드는 법(조합법), 필요한 재료, 얻는 곳과 드랍하는 몹, {n}(으)로 만들 수 있는 아이템을 정리했어요. 자바 에디션 {v} 기준.',
  h1='{n} 조합법', lead='만드는 법, 얻는 곳, 쓰이는 곳을 한 페이지에 모았어요.',
  make='만드는 법', table='제작대(3×3)에서 만들어요', inv='인벤토리 2×2 칸에서도 만들 수 있어요', shapeless='모양 상관없이 재료만 넣으면 돼요', yields='한 번에 {c}개',
  alt='다른 재료로도 돼요', smelt='화로에서 굽기', smeltp='아래 재료를 화로나 용광로·훈연기에 넣고 구워요.',
  get='얻는 곳', mine='캐거나 부수면 나와요', mob='몹이 떨어뜨려요', silk='섬세한 손길 필요', nosilk='섬세한 손길 없이', pk='플레이어가 처치했을 때', rare='드물게',
  tool='캐는 도구', tool_p='{t} 이상으로 캐야 아이템이 나와요.', uses='이걸로 만드는 것', info='기본 정보', stack='최대 겹치기', dur='내구도', food='허기 회복 / 포화',
  nothing='조합법이나 드랍으로 얻을 수 없어요. 크리에이티브 모드나 구조물 상자에서 구해요.',
  q1='{n} 어떻게 만들어요?', a1='재료: {list}. {y}.', q2='{n} 어디서 얻어요?', a2='{list}에서 얻을 수 있어요.', a2s='화로에서 {list}을(를) 구우면 나와요.',
  pcs='{c}개', disc='공식 마인크래프트 서비스가 아니에요. Mojang, Microsoft와 관련이 없고 승인받지 않았어요. 데이터는 자바 에디션 {v} 기준이고 베드락 에디션과 다를 수 있어요.', faq='자주 묻는 질문',
  src='데이터 출처: PrismarineJS minecraft-data (MIT), 아이템 이름은 게임 내 번역.'),
'en': dict(brand='Tteokdogu', guide='Craft Guide', all='All tools', home='Guide home',
  hub_title='Tteokdogu Craft Guide | Minecraft crafting recipes and where to find items',
  hub_desc='Search {n} Minecraft items: crafting recipes, smelting, which blocks and mobs drop them, and what you can make with them.',
  hub_h1='Minecraft recipes and drops, all in one search', hub_lead='Type an item name to see how to craft it, what to smelt, and which blocks and mobs drop it. Based on Java Edition {v}.',
  search='Search items (e.g. pickaxe, torch, bed)', popular='Popular items', every='All {n} items', none='No matching items',
  title='{n} crafting recipe and where to find it | Minecraft Craft Guide', desc='How to make {n} in Minecraft: crafting recipe, ingredients, where to find it, which mobs drop it, and what you can craft with it. Java Edition {v}.',
  h1='{n} recipe', lead='How to craft it, where to get it and what it is used for, on one page.',
  make='How to craft', table='Needs a crafting table (3×3)', inv='Also works in the 2×2 inventory grid', shapeless='Shapeless: any arrangement works', yields='Makes {c}',
  alt='Other ingredients also work', smelt='Smelting', smeltp='Put one of these in a furnace, blast furnace or smoker.',
  get='Where to find', mine='Mined or broken from', mob='Dropped by mobs', silk='needs Silk Touch', nosilk='without Silk Touch', pk='when killed by a player', rare='rarely',
  tool='Mining tool', tool_p='Use {t} or better, or nothing drops.', uses='Used to craft', info='Details', stack='Stack size', dur='Durability', food='Hunger / saturation',
  nothing='Cannot be crafted or dropped. Find it in Creative mode or structure chests.',
  q1='How do you make {n}?', a1='Ingredients: {list}. {y}.', q2='Where do you get {n}?', a2='You can get it from {list}.', a2s='Smelt {list} in a furnace.',
  pcs='{c}', disc='NOT AN OFFICIAL MINECRAFT SERVICE. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT. Data is for Java Edition {v} and may differ on Bedrock Edition.', faq='FAQ',
  src='Data: PrismarineJS minecraft-data (MIT). Item names use the in-game translations.'),
'ja': dict(brand='Tteokdogu', guide='クラフト図鑑', all='すべてのツール', home='図鑑トップ',
  hub_title='Tteokdogu クラフト図鑑 | マイクラのレシピとアイテムの入手方法を検索',
  hub_desc='マインクラフトのアイテム{n}個のクラフトレシピ、かまどでの精錬、どのブロックやモブから手に入るか、その素材で作れるものまで日本語ですぐ調べられます。',
  hub_h1='マイクラのレシピと入手方法をまとめて検索', hub_lead='アイテム名を入れると、作り方、かまどで焼くもの、落とすブロックやモブがすぐわかります。Java版 {v} 基準です。',
  search='アイテム名で検索(例: ツルハシ、松明、ベッド)', popular='よく調べられるアイテム', every='全アイテム{n}個', none='見つかりませんでした',
  title='{n}の作り方と入手方法 | マイクラ クラフト図鑑', desc='マインクラフトの{n}の作り方(レシピ)、必要な素材、入手場所、落とすモブ、{n}を使って作れるアイテムをまとめました。Java版 {v}。',
  h1='{n}の作り方', lead='作り方、入手方法、使い道を1ページにまとめました。',
  make='作り方', table='作業台(3×3)で作ります', inv='インベントリの2×2でも作れます', shapeless='配置は自由です', yields='1回で{c}個',
  alt='ほかの素材でも作れます', smelt='かまどで精錬', smeltp='次の素材をかまど、溶鉱炉、燻製器で焼きます。',
  get='入手方法', mine='壊すと出るブロック', mob='落とすモブ', silk='シルクタッチが必要', nosilk='シルクタッチなし', pk='プレイヤーが倒したとき', rare='まれに',
  tool='採掘ツール', tool_p='{t}以上で掘らないとアイテムが出ません。', uses='これで作れるもの', info='基本情報', stack='最大スタック', dur='耐久値', food='満腹度 / 隠し満腹度',
  nothing='クラフトやドロップでは手に入りません。クリエイティブや構造物のチェストで入手します。',
  q1='{n}の作り方は?', a1='素材: {list}。{y}。', q2='{n}はどこで手に入る?', a2='{list}から手に入ります。', a2s='かまどで{list}を焼くと手に入ります。',
  pcs='{c}個', disc='マインクラフト公式のサービスではありません。Mojang、Microsoftとは関係がなく、承認も受けていません。データはJava版 {v} 基準で、統合版とは異なる場合があります。', faq='よくある質問',
  src='データ: PrismarineJS minecraft-data (MIT)。アイテム名はゲーム内の翻訳です。'),
'zh-tw': dict(brand='Tteokdogu', guide='合成圖鑑', all='所有工具', home='圖鑑首頁',
  hub_title='Tteokdogu 合成圖鑑 | Minecraft 合成表與物品取得方式查詢',
  hub_desc='查詢 {n} 個 Minecraft 物品的合成表、熔爐燒製、哪些方塊和生物會掉落，以及能用它做什麼。',
  hub_h1='Minecraft 合成表和掉落，一次查', hub_lead='輸入物品名稱，馬上看到合成方式、熔爐燒製和會掉落的方塊與生物。以 Java 版 {v} 為準。',
  search='搜尋物品（例如：鎬、火把、床）', popular='熱門物品', every='全部 {n} 個物品', none='找不到物品',
  title='{n} 合成方式與取得方法 | Minecraft 合成圖鑑', desc='Minecraft {n} 怎麼做：合成表、需要的材料、在哪裡取得、哪些生物會掉落，以及能用 {n} 合成的物品。Java 版 {v}。',
  h1='{n} 合成方式', lead='合成方式、取得方法和用途，整理在同一頁。',
  make='合成方式', table='需要工作台（3×3）', inv='背包的 2×2 格也能合成', shapeless='不限擺放位置', yields='一次 {c} 個',
  alt='也可以用其他材料', smelt='熔爐燒製', smeltp='把下列材料放進熔爐、高爐或煙燻爐。',
  get='取得方法', mine='挖掘或破壞以下方塊', mob='生物掉落', silk='需要絲綢之觸', nosilk='不用絲綢之觸', pk='被玩家擊殺時', rare='偶爾',
  tool='挖掘工具', tool_p='要用 {t} 以上挖才會掉落。', uses='可以合成', info='基本資訊', stack='最大堆疊', dur='耐久度', food='飢餓值 / 飽和度',
  nothing='無法合成或掉落取得，可在創造模式或結構箱子中找到。',
  q1='{n} 怎麼合成？', a1='材料：{list}。{y}。', q2='{n} 在哪裡取得？', a2='可以從 {list} 取得。', a2s='用熔爐燒 {list} 就能取得。',
  pcs='{c} 個', disc='非 Minecraft 官方服務，與 Mojang、Microsoft 無關，也未經其認可。資料以 Java 版 {v} 為準，基岩版可能不同。', faq='常見問題',
  src='資料來源：PrismarineJS minecraft-data (MIT)，物品名稱為遊戲內翻譯。'),
'es': dict(brand='Tteokdogu', guide='Guía de crafteo', all='Todas las herramientas', home='Inicio de la guía',
  hub_title='Guía de crafteo Tteokdogu | Recetas de Minecraft y dónde encontrar objetos',
  hub_desc='Busca {n} objetos de Minecraft: recetas de crafteo, fundición, qué bloques y criaturas los sueltan y qué puedes fabricar con ellos.',
  hub_h1='Recetas y botines de Minecraft en una sola búsqueda', hub_lead='Escribe el nombre de un objeto y verás cómo craftearlo, qué fundir y qué bloques y criaturas lo sueltan. Basado en Java Edition {v}.',
  search='Buscar objetos (p. ej. pico, antorcha, cama)', popular='Objetos populares', every='Los {n} objetos', none='No hay resultados',
  title='{n}: receta de crafteo y dónde conseguirlo | Guía de crafteo de Minecraft', desc='Cómo hacer {n} en Minecraft: receta de crafteo, materiales, dónde encontrarlo, qué criaturas lo sueltan y qué puedes fabricar con él. Java Edition {v}.',
  h1='Receta de {n}', lead='Cómo craftearlo, dónde conseguirlo y para qué sirve, en una página.',
  make='Cómo craftear', table='Necesita mesa de trabajo (3×3)', inv='También en la cuadrícula 2×2 del inventario', shapeless='Sin forma: cualquier orden sirve', yields='Da {c}',
  alt='También sirven otros materiales', smelt='Fundición', smeltp='Pon uno de estos en un horno, alto horno o ahumador.',
  get='Dónde conseguirlo', mine='Al picar o romper', mob='Lo sueltan criaturas', silk='requiere Toque de seda', nosilk='sin Toque de seda', pk='si lo mata un jugador', rare='rara vez',
  tool='Herramienta', tool_p='Usa {t} o mejor; si no, no suelta nada.', uses='Sirve para craftear', info='Datos', stack='Tamaño de pila', dur='Durabilidad', food='Hambre / saturación',
  nothing='No se puede craftear ni soltar. Se consigue en modo creativo o en cofres de estructuras.',
  q1='¿Cómo se hace {n}?', a1='Materiales: {list}. {y}.', q2='¿Dónde se consigue {n}?', a2='Se consigue de {list}.', a2s='Funde {list} en un horno.',
  pcs='{c}', disc='NO ES UN SERVICIO OFICIAL DE MINECRAFT. NO ESTÁ APROBADO POR NI ASOCIADO CON MOJANG O MICROSOFT. Datos de Java Edition {v}; pueden variar en Bedrock Edition.', faq='Preguntas frecuentes',
  src='Datos: PrismarineJS minecraft-data (MIT). Los nombres son las traducciones del juego.'),
'pt': dict(brand='Tteokdogu', guide='Guia de crafting', all='Todas as ferramentas', home='Início do guia',
  hub_title='Guia de crafting Tteokdogu | Receitas de Minecraft e onde achar itens',
  hub_desc='Pesquise {n} itens de Minecraft: receitas de crafting, fundição, quais blocos e criaturas dropam e o que dá para fazer com eles.',
  hub_h1='Receitas e drops de Minecraft em uma busca', hub_lead='Digite o nome de um item para ver como fazer, o que fundir e quais blocos e criaturas dropam. Baseado na Java Edition {v}.',
  search='Buscar itens (ex.: picareta, tocha, cama)', popular='Itens populares', every='Todos os {n} itens', none='Nenhum item encontrado',
  title='{n}: receita e onde encontrar | Guia de crafting de Minecraft', desc='Como fazer {n} no Minecraft: receita de crafting, materiais, onde encontrar, quais criaturas dropam e o que dá para fazer com ele. Java Edition {v}.',
  h1='Receita de {n}', lead='Como fazer, onde conseguir e para que serve, em uma página.',
  make='Como fazer', table='Precisa de bancada de trabalho (3×3)', inv='Também dá no 2×2 do inventário', shapeless='Sem forma: qualquer posição serve', yields='Faz {c}',
  alt='Outros materiais também servem', smelt='Fundição', smeltp='Coloque um destes em uma fornalha, alto-forno ou defumador.',
  get='Onde encontrar', mine='Ao minerar ou quebrar', mob='Dropado por criaturas', silk='precisa de Toque Suave', nosilk='sem Toque Suave', pk='se morto por um jogador', rare='raramente',
  tool='Ferramenta', tool_p='Use {t} ou melhor, senão nada cai.', uses='Usado para fazer', info='Informações', stack='Pilha máxima', dur='Durabilidade', food='Fome / saturação',
  nothing='Não pode ser feito nem dropado. Encontre no modo criativo ou em baús de estruturas.',
  q1='Como fazer {n}?', a1='Materiais: {list}. {y}.', q2='Onde conseguir {n}?', a2='Você consegue de {list}.', a2s='Funda {list} em uma fornalha.',
  pcs='{c}', disc='NÃO É UM SERVIÇO OFICIAL DO MINECRAFT. NÃO É APROVADO NEM ASSOCIADO À MOJANG OU À MICROSOFT. Dados da Java Edition {v}; podem ser diferentes na Bedrock Edition.', faq='Perguntas frequentes',
  src='Dados: PrismarineJS minecraft-data (MIT). Nomes dos itens pelas traduções do jogo.'),
'de': dict(brand='Tteokdogu', guide='Crafting-Lexikon', all='Alle Werkzeuge', home='Lexikon-Start',
  hub_title='Tteokdogu Crafting-Lexikon | Minecraft-Rezepte und Fundorte von Items',
  hub_desc='Durchsuche {n} Minecraft-Items: Crafting-Rezepte, Schmelzen, welche Blöcke und Mobs sie droppen und was du daraus herstellen kannst.',
  hub_h1='Minecraft-Rezepte und Drops in einer Suche', hub_lead='Gib einen Itemnamen ein und sieh, wie man es herstellt, was man schmilzt und welche Blöcke und Mobs es droppen. Basierend auf Java Edition {v}.',
  search='Items suchen (z. B. Spitzhacke, Fackel, Bett)', popular='Beliebte Items', every='Alle {n} Items', none='Keine Treffer',
  title='{n}: Rezept und Fundort | Minecraft Crafting-Lexikon', desc='So stellst du {n} in Minecraft her: Crafting-Rezept, Zutaten, Fundort, welche Mobs es droppen und was du damit herstellen kannst. Java Edition {v}.',
  h1='{n}: Rezept', lead='Herstellung, Fundort und Verwendung auf einer Seite.',
  make='Herstellung', table='Braucht eine Werkbank (3×3)', inv='Geht auch im 2×2-Inventarfeld', shapeless='Formlos: beliebige Anordnung', yields='Ergibt {c}',
  alt='Andere Zutaten gehen auch', smelt='Schmelzen', smeltp='Lege eines davon in einen Ofen, Schmelzofen oder Räucherofen.',
  get='Fundort', mine='Abbauen oder zerstören', mob='Von Mobs gedroppt', silk='braucht Behutsamkeit', nosilk='ohne Behutsamkeit', pk='wenn von Spielern getötet', rare='selten',
  tool='Werkzeug', tool_p='Mit {t} oder besser abbauen, sonst droppt nichts.', uses='Wird verwendet für', info='Infos', stack='Stapelgröße', dur='Haltbarkeit', food='Hunger / Sättigung',
  nothing='Weder herstellbar noch als Drop erhältlich. Im Kreativmodus oder in Truhen von Bauwerken.',
  q1='Wie stellt man {n} her?', a1='Zutaten: {list}. {y}.', q2='Wo bekommt man {n}?', a2='Du bekommst es von {list}.', a2s='{list} im Ofen schmelzen.',
  pcs='{c}', disc='KEIN OFFIZIELLER MINECRAFT-DIENST. NICHT VON MOJANG ODER MICROSOFT GENEHMIGT ODER MIT IHNEN VERBUNDEN. Daten für Java Edition {v}, in der Bedrock Edition teils anders.', faq='Häufige Fragen',
  src='Daten: PrismarineJS minecraft-data (MIT). Itemnamen aus den Übersetzungen im Spiel.'),
'fr': dict(brand='Tteokdogu', guide='Guide de craft', all='Tous les outils', home='Accueil du guide',
  hub_title='Guide de craft Tteokdogu | Recettes Minecraft et où trouver les objets',
  hub_desc='Recherchez {n} objets Minecraft : recettes de craft, cuisson, quels blocs et créatures les lâchent et ce que vous pouvez fabriquer avec.',
  hub_h1='Recettes et butins Minecraft en une seule recherche', hub_lead="Tapez le nom d'un objet pour voir comment le fabriquer, quoi faire cuire et quels blocs et créatures le lâchent. Basé sur Java Edition {v}.",
  search='Rechercher un objet (ex. pioche, torche, lit)', popular='Objets populaires', every='Les {n} objets', none='Aucun résultat',
  title='{n} : recette de craft et où le trouver | Guide de craft Minecraft', desc="Comment fabriquer {n} dans Minecraft : recette, ingrédients, où le trouver, quelles créatures le lâchent et ce qu'on peut fabriquer avec. Java Edition {v}.",
  h1='Recette : {n}', lead='Fabrication, obtention et utilisations sur une seule page.',
  make='Fabrication', table="Nécessite un établi (3×3)", inv="Possible aussi dans la grille 2×2 de l'inventaire", shapeless='Sans forme : disposition libre', yields='Donne {c}',
  alt="D'autres ingrédients marchent aussi", smelt='Cuisson', smeltp="Mettez l'un de ces objets dans un four, haut fourneau ou fumoir.",
  get='Où le trouver', mine='En minant ou cassant', mob='Lâché par des créatures', silk='nécessite Toucher de soie', nosilk='sans Toucher de soie', pk='si tué par un joueur', rare='rarement',
  tool='Outil', tool_p='Utilisez {t} ou mieux, sinon rien ne tombe.', uses='Sert à fabriquer', info='Infos', stack='Taille de pile', dur='Durabilité', food='Faim / saturation',
  nothing="Ne se fabrique pas et n'est pas lâché. À trouver en mode créatif ou dans les coffres de structures.",
  q1='Comment fabriquer {n} ?', a1='Ingrédients : {list}. {y}.', q2='Où trouver {n} ?', a2="On l'obtient avec {list}.", a2s='Faites cuire {list} dans un four.',
  pcs='{c}', disc="CE N'EST PAS UN SERVICE OFFICIEL MINECRAFT. NI APPROUVÉ PAR NI ASSOCIÉ À MOJANG OU MICROSOFT. Données de Java Edition {v}, parfois différentes sur Bedrock Edition.", faq='Questions fréquentes',
  src='Données : PrismarineJS minecraft-data (MIT). Noms des objets issus des traductions du jeu.'),
}

LOGS = ['oak', 'spruce', 'birch', 'jungle', 'acacia', 'dark_oak', 'mangrove', 'cherry', 'pale_oak']
SMELT = {'glass': ['sand', 'red_sand'], 'stone': ['cobblestone'], 'smooth_stone': ['stone'], 'deepslate': ['cobbled_deepslate'],
  'iron_ingot': ['raw_iron', 'iron_ore', 'deepslate_iron_ore'], 'gold_ingot': ['raw_gold', 'gold_ore', 'deepslate_gold_ore', 'nether_gold_ore'],
  'copper_ingot': ['raw_copper', 'copper_ore', 'deepslate_copper_ore'], 'netherite_scrap': ['ancient_debris'], 'brick': ['clay_ball'],
  'terracotta': ['clay'], 'nether_brick': ['netherrack'], 'charcoal': [l + '_log' for l in LOGS], 'green_dye': ['cactus'], 'dried_kelp': ['kelp'],
  'lime_dye': ['sea_pickle'], 'sponge': ['wet_sponge'], 'cooked_beef': ['beef'], 'cooked_porkchop': ['porkchop'], 'cooked_chicken': ['chicken'],
  'cooked_mutton': ['mutton'], 'cooked_rabbit': ['rabbit'], 'cooked_cod': ['cod'], 'cooked_salmon': ['salmon'], 'baked_potato': ['potato'],
  'popped_chorus_fruit': ['chorus_fruit'], 'smooth_sandstone': ['sandstone'], 'smooth_red_sandstone': ['red_sandstone'], 'smooth_quartz': ['quartz_block'],
  'smooth_basalt': ['basalt'], 'cracked_stone_bricks': ['stone_bricks'], 'diamond': ['diamond_ore', 'deepslate_diamond_ore'], 'coal': ['coal_ore', 'deepslate_coal_ore'],
  'lapis_lazuli': ['lapis_ore', 'deepslate_lapis_ore'], 'redstone': ['redstone_ore', 'deepslate_redstone_ore'], 'emerald': ['emerald_ore', 'deepslate_emerald_ore'],
  'quartz': ['nether_quartz_ore']}
POPULAR = ['crafting_table', 'furnace', 'torch', 'chest', 'stick', 'diamond_pickaxe', 'iron_pickaxe', 'diamond_sword', 'bow', 'arrow', 'shield', 'red_bed',
  'bread', 'enchanting_table', 'anvil', 'brewing_stand', 'piston', 'sticky_piston', 'hopper', 'observer', 'redstone_torch', 'repeater', 'comparator', 'tnt',
  'book', 'bookshelf', 'lantern', 'campfire', 'smithing_table', 'netherite_ingot', 'ender_eye', 'beacon', 'ladder', 'rail', 'powered_rail', 'minecart',
  'oak_boat', 'bucket', 'shears', 'fishing_rod', 'compass', 'clock', 'map', 'iron_door', 'glass_pane', 'gunpowder', 'blaze_rod', 'ender_pearl', 'slime_ball', 'glowstone']
JOSA = re.compile(r'([가-힣])(은\(는\)|\(으\)로|을\(를\)|이\(가\)|\(이\)에요)')


def josa(t):
    def f(m):
        c = m.group(1); b = (ord(c) - 0xAC00) % 28; j = m.group(2)
        if j == '(으)로':
            return c + ('으로' if b and b != 8 else '로')
        if j == '(이)에요':
            return c + ('이에요' if b else '예요')
        pair = {'은': ('은', '는'), '을': ('을', '를'), '이': ('이', '가')}[j[0]]
        return c + (pair[0] if b else pair[1])
    return JOSA.sub(f, t)


def _hashes():
    import hashlib as _h
    base = os.path.join(HERE, '..', '..', 'assets', 'mc')
    H = {}
    for root_, _, fs in os.walk(base):
        for f in fs:
            if f.endswith('.png'):
                rel = os.path.relpath(os.path.join(root_, f), base)[:-4].replace(os.sep, '/')
                H[rel] = _h.md5(open(os.path.join(root_, f), 'rb').read()).hexdigest()[:6]
    return H


IH = _hashes() if os.path.isdir(os.path.join(HERE, '..', '..', 'assets', 'mc')) else {}
IHALL = hashlib.md5(''.join(sorted(IH.values())).encode()).hexdigest()[:6]


def bust(t):
    t = re.sub(r'assets/mc/((?:top/|plan/)?[a-z0-9_]+)\.png', lambda m: m.group(0) + ('?v=' + IH[m.group(1)] if m.group(1) in IH else ''), t)
    return t.replace("+s+'.png\"", "+s+'.png?v=" + IHALL + "\"")


TIER = ['wooden', 'golden', 'stone', 'copper', 'iron', 'diamond', 'netherite']


def run(out_dir, site, adsense, verify_head=''):
    D = json.load(open(os.path.join(HERE, 'data.json'), encoding='utf-8'))
    I, R, V = D['items'], D['recipes'], D['version'].rsplit('.', 1)[0] if D['version'].count('.') > 1 else D['version']
    V = D['version']
    GIDX = json.load(open(os.path.join(HERE, 'guides', 'index.json'), encoding='utf-8'))
    used, src = {}, {}
    for r, lst in R.items():
        for x in lst:
            for c in set([c for row in x.get('s', []) for c in row if c] + [c for c in x.get('i', []) if c]):
                used.setdefault(c, set()).add(r)
    for b, lst in D['blockDrops'].items():
        for x in lst:
            if x['item'] != b or x['silk']:
                src.setdefault(x['item'], {'b': [], 'm': []})['b'].append((b, x))
    for m, lst in D['mobDrops'].items():
        for x in lst:
            src.setdefault(x['item'], {'b': [], 'm': []})['m'].append((m, x))
    smelt_in = {k: [s for s in v if s in I] for k, v in SMELT.items() if k in I}
    for k, v in smelt_in.items():
        for s in v:
            used.setdefault(s, set())
    slugs = sorted(i for i in I if not HW.skip(i))
    slug_set = set(slugs)
    urls = []
    esc = html.escape

    PAL = [('diamond', 'hsl(180 60% 55%)'), ('emerald', 'hsl(140 60% 45%)'), ('netherite', 'hsl(280 8% 30%)'), ('gold', 'hsl(48 90% 52%)'),
           ('iron', 'hsl(30 8% 72%)'), ('copper', 'hsl(20 60% 52%)'), ('redstone', 'hsl(0 75% 45%)'), ('lapis', 'hsl(225 65% 45%)'),
           ('quartz', 'hsl(30 20% 90%)'), ('coal', 'hsl(0 0% 22%)'), ('amethyst', 'hsl(275 50% 60%)'), ('obsidian', 'hsl(265 40% 18%)'),
           ('white', 'hsl(0 0% 95%)'), ('light_gray', 'hsl(0 0% 70%)'), ('gray', 'hsl(0 0% 45%)'), ('black', 'hsl(0 0% 12%)'), ('brown', 'hsl(25 45% 35%)'),
           ('red', 'hsl(0 65% 48%)'), ('orange', 'hsl(28 90% 52%)'), ('yellow', 'hsl(52 90% 55%)'), ('lime', 'hsl(90 65% 50%)'), ('green', 'hsl(110 45% 35%)'),
           ('cyan', 'hsl(185 60% 40%)'), ('light_blue', 'hsl(200 70% 65%)'), ('blue', 'hsl(230 60% 45%)'), ('purple', 'hsl(280 50% 42%)'), ('magenta', 'hsl(310 55% 52%)'), ('pink', 'hsl(340 70% 75%)'),
           ('cherry', 'hsl(350 45% 78%)'), ('crimson', 'hsl(340 45% 35%)'), ('warped', 'hsl(170 45% 35%)'), ('mangrove', 'hsl(5 40% 38%)'), ('dark_oak', 'hsl(25 40% 22%)'),
           ('birch', 'hsl(45 45% 72%)'), ('spruce', 'hsl(25 35% 32%)'), ('jungle', 'hsl(25 45% 50%)'), ('acacia', 'hsl(20 60% 48%)'), ('bamboo', 'hsl(55 60% 55%)'), ('oak', 'hsl(35 45% 55%)'),
           ('stick', 'hsl(30 40% 40%)'), ('planks', 'hsl(35 45% 55%)'), ('log', 'hsl(30 35% 35%)'), ('wood', 'hsl(30 35% 35%)'), ('cobble', 'hsl(0 0% 50%)'), ('stone', 'hsl(0 0% 58%)'),
           ('sand', 'hsl(45 50% 75%)'), ('glass', 'hsl(190 50% 85%)'), ('string', 'hsl(0 0% 88%)'), ('wool', 'hsl(0 0% 92%)'), ('leather', 'hsl(20 50% 38%)'), ('slime', 'hsl(100 55% 55%)'),
           ('feather', 'hsl(0 0% 92%)'), ('flint', 'hsl(0 0% 30%)'), ('bone', 'hsl(45 25% 88%)'), ('paper', 'hsl(45 30% 92%)'), ('book', 'hsl(20 50% 40%)'), ('wheat', 'hsl(45 70% 60%)'),
           ('sugar', 'hsl(0 0% 96%)'), ('egg', 'hsl(40 40% 85%)'), ('milk', 'hsl(0 0% 96%)'), ('blaze', 'hsl(40 95% 50%)'), ('ender', 'hsl(160 50% 30%)'), ('prismarine', 'hsl(170 35% 50%)'),
           ('clay', 'hsl(215 12% 65%)'), ('brick', 'hsl(10 50% 45%)'), ('nether', 'hsl(355 45% 30%)'), ('snow', 'hsl(200 30% 96%)'), ('ice', 'hsl(205 70% 78%)'), ('tnt', 'hsl(0 75% 48%)'),
           ('gunpowder', 'hsl(0 0% 40%)'), ('dirt', 'hsl(28 40% 35%)'), ('apple', 'hsl(0 70% 50%)'), ('carrot', 'hsl(28 90% 55%)'), ('melon', 'hsl(100 50% 40%)'), ('pumpkin', 'hsl(30 85% 50%)')]

    ICONS = set(f[:-4] for f in os.listdir(os.path.join(HERE, '..', '..', 'assets', 'mc'))) if os.path.isdir(os.path.join(HERE, '..', '..', 'assets', 'mc')) else set()

    def color(n):
        for k, c in PAL:
            if k in n:
                return c
        return 'hsl(%d 30%% 60%%)' % (int(hashlib.md5(n.encode()).hexdigest()[:4], 16) % 360)

    for code, hl, locale, lname in LANGS:
        S = T[code]
        base = '/minecraft/' if code == 'ko' else f'/{code}/minecraft/'
        root = '../../' if code == 'ko' else '../../../'  # 아이템 페이지에서 사이트 루트
        nm0 = lambda i: (I[i].get(code) or I[i]['en']) if i in I else i.replace('_', ' ')
        cnt0 = {}
        for i0 in I:
            cnt0[nm0(i0)] = cnt0.get(nm0(i0), 0) + 1
        nm = lambda i: nm0(i) + (' (' + i.replace('_smithing_template', '').replace('_', ' ') + ')' if cnt0.get(nm0(i), 0) > 1 else '')
        mobn = lambda m: (D['mobs'].get(m) or {}).get(code, m)
        cjk = code in ('ko', 'ja', 'zh-tw')
        font = {'ja': 'family=IBM+Plex+Sans+JP:wght@400;500;600;700&', 'zh-tw': 'family=Noto+Sans+TC:wght@400;500;600;700&'}.get(code, '')
        fam = {'ja': '"IBM Plex Sans JP",', 'zh-tw': '"Noto Sans TC",'}.get(code, '')

        def head(title, desc, r, path, avail=None):
            av = [x for x in LANGS if avail is None or x[0] in avail]
            url = site + base + path
            alt = ''.join(f'<link rel="alternate" hreflang="{h2}" href="{site}{"/minecraft/" if c2 == "ko" else f"/{c2}/minecraft/"}{path}">\n' for c2, h2, _, _ in av)
            if any(x[0] == 'en' for x in av):
                alt += f'<link rel="alternate" hreflang="x-default" href="{site}/en/minecraft/{path}">\n'
            css = CSS + (f'body{{font-family:{fam}"IBM Plex Sans KR",system-ui,sans-serif}}' if fam else '') + ('' if code == 'ko' else ('body{word-break:normal;line-break:strict}' if cjk else 'body{word-break:normal}'))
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
<meta property="og:type" content="website">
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
  <nav aria-label="{S['guide']}"><a href="{hub}" aria-current=page>{S['guide']}</a><a href="{hub}guide/">{G[code]['guides']}</a><a href="{home}">{S['all']}</a></nav>
</header></div>'''

        def foot(r, path, avail=None):
            langs = ''.join(f'<a href="{r}{"" if c2 == "ko" else c2 + "/"}minecraft/{path}" hreflang="{h2}"{" aria-current=true" if c2 == code else ""}>{n2}</a>' for c2, h2, _, n2 in LANGS if avail is None or c2 in avail)
            return f'''<footer><div class="wrap"><nav class="langs" aria-label="Language">{langs}</nav><span class="mcdisc">{S['disc'].format(v=V)}</span><span>{S['src']} Item textures: Mojang Studios.</span><span>{S['brand']}. Jueun Company. contact@tteokdogu.com</span></div></footer>
<script src="{r}assets/site.js"></script>'''

        def chip(i, rr=None):
            return f'<img src="{rr or root}assets/mc/{i}.png" alt="" width="20" height="20" loading="lazy">' if i in ICONS else ''

        def cell(i, r):
            if not i:
                return '<span class="c e"></span>'
            n = esc(nm(i))
            ic = f'<img src="{root}assets/mc/{i}.png" alt="" width="36" height="36" loading="lazy">' if i in ICONS else f'<b style="--c:{color(i)}"></b>'
            inner = f'{ic}<em>{n}</em>'
            return f'<a class="c" href="{r}{i}/" title="{n}">{inner}</a>' if i in slug_set else f'<span class="c" title="{n}">{inner}</span>'

        def grid(rec, res, r):
            if 's' in rec:
                rows = rec['s']; h = len(rows); w = max(len(x) for x in rows)
                cells = [[(rows[y][x] if x < len(rows[y]) else None) if y < h else None for x in range(3)] for y in range(3)]
                small = h <= 2 and w <= 2
            else:
                ing = rec['i']; cells = [[(ing[y * 3 + x] if y * 3 + x < len(ing) else None) for x in range(3)] for y in range(3)]
                small = len(ing) <= 4
            g = ''.join(cell(c, r) for row in cells for c in row)
            out = f'<div class="cg"><div class="g3">{g}</div><svg class="i ar"><use href="{root if r else ""}assets/icons.svg#i-arrow-right"/></svg><div class="res">{cell(res, r).replace(" href=", " data-h=")}<span class="cnt">{rec["n"]}</span></div></div>'
            notes = [S['table'] if not small else S['inv']]
            if 'i' in rec:
                notes.append(S['shapeless'])
            notes.append(S['yields'].format(c=rec['n']))
            return out + f'<p class="hint">{" · ".join(notes)}</p>'

        def ingredients(rec):
            cnt = {}
            for c in ([c for row in rec.get('s', []) for c in row if c] + [c for c in rec.get('i', []) if c]):
                cnt[c] = cnt.get(c, 0) + 1
            return ', '.join(f'{nm(c)} {S["pcs"].format(c=n)}' for c, n in cnt.items())

        def faq(qa, r):
            items = ''.join(f'<details><summary>{esc(q)}<svg class="i"><use href="{root}assets/icons.svg#i-caret-down"/></svg></summary><p>{esc(a)}</p></details>' for q, a in qa)
            ld = json.dumps({"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in qa]}, ensure_ascii=False)
            return f'<section class="band" id="faq"><div class="wrap faq reveal"><h2>{S["faq"]}</h2><div>{items}</div></div></section><script type="application/ld+json">{ld}</script>'

        # 공략 글 읽기
        GS = G[code]
        OS = OR.T[code]

        def min_tool(b):
            tl = D['tools'].get(b)
            if not tl:
                return None
            picks = [t for t in tl if t.endswith('_pickaxe')] or tl
            return min(picks, key=lambda t: next((k for k, p in enumerate(TIER) if t.startswith(p)), 9))
        guides = []
        for g in GIDX:
            fp = os.path.join(HERE, 'guides', code, g['slug'] + '.txt')
            if os.path.exists(fp):
                lines = open(fp, encoding='utf-8').read().strip().split('\n')
                guides.append(dict(g, t=lines[0].strip(), d=lines[1].strip(), b='\n'.join(lines[2:]).strip()))
        rel = {}
        for g in guides:
            for m in set(re.findall(r'\[\[([a-z0-9_]+)\]\]', g['b'])):
                rel.setdefault(m, []).append(g)

        def gcards(gl, rg, rr):
            return ''.join(f'<a class="gc" href="{rg}{g["slug"]}/">{chip(g["icon"], rr).replace(chr(34) + "20" + chr(34), chr(34) + "40" + chr(34))}<span><small class="lv lv{g["level"]}">{GS["lv"][g["level"]]}</small><b>{esc(g["t"])}</b><em>{esc(g["d"])}</em></span></a>' for g in gl)

        # 아이템 페이지
        for it in slugs:
            n = nm(it); r = '../'; parts = []
            recs = sorted(R.get(it, []), key=lambda x: 0 if '"oak_' in json.dumps(x) else 1)
            if recs:
                first = recs[0]
                fs = set(c for row in first.get('s', []) for c in row if c) | set(c for c in first.get('i', []) if c)
                alts = []
                for x in recs[1:]:
                    xs = set(c for row in x.get('s', []) for c in row if c) | set(c for c in x.get('i', []) if c)
                    for c in sorted(xs - fs):
                        if c not in alts:
                            alts.append(c)
                body = grid(first, it, r)
                if len(recs) > 1 and len(set(json.dumps(x, sort_keys=True) for x in recs)) > 1 and len(recs) <= 3 and not alts:
                    body += ''.join(grid(x, it, r) for x in recs[1:3])
                if alts:
                    body += f'<p class="alt"><b>{S["alt"]}</b> ' + ', '.join(f'<a href="{r}{c}/">{esc(nm(c))}</a>' if c in slug_set else esc(nm(c)) for c in alts[:24]) + '</p>'
                parts.append(f'<section class="blk"><h2>{S["make"]}</h2>{body}</section>')
            if it in smelt_in and smelt_in[it]:
                lst = ', '.join(f'<a href="{r}{s}/">{esc(nm(s))}</a>' if s in slug_set else esc(nm(s)) for s in smelt_in[it])
                parts.append(f'<section class="blk"><h2>{S["smelt"]}</h2><p>{S["smeltp"]}</p><p class="chips2">{lst}</p></section>')
            sg = src.get(it)
            get_names = []
            if sg:
                rows = ''
                if sg['b']:
                    seen = []
                    for b, x in sg['b']:
                        tag = S['silk'] if x['silk'] else ''
                        mt = min_tool(b)
                        if mt:
                            tag = ', '.join(t for t in (OS['up'].format(t=nm(mt)), tag) if t)
                        key = (b, tag)
                        if key in seen:
                            continue
                        seen.append(key)
                        bn = nm(b) if b in I else b
                        get_names.append(bn)
                        link = f'<a href="{r}{b}/">{esc(bn)}</a>' if b in slug_set and b != it else esc(bn)
                        rows += f'<li><span>{link}</span><span class="tg">{tag}</span></li>'
                    rows = f'<h3>{S["mine"]}</h3><ul class="srcl">{rows}</ul>'
                if sg['m']:
                    mr = ''
                    for m, x in sg['m']:
                        tags = [S['pk']] if x['pk'] else []
                        if x['p'] < 0.1:
                            tags.append(S['rare'])
                        rng = x['r']; amt = (f'{rng[0]}-{rng[1]}' if rng[0] != rng[1] else str(rng[0])) if rng else ''
                        get_names.append(mobn(m))
                        mr += f'<li><span>{esc(mobn(m))} <small class="mono">×{amt}</small></span><span class="tg">{", ".join(tags)}</span></li>'
                    rows += f'<h3>{S["mob"]}</h3><ul class="srcl">{mr}</ul>'
                parts.append(f'<section class="blk"><h2>{S["get"]}</h2>{rows}</section>')
            fam = OR.family(it, [b for b, _ in sg['b']] if sg else [])
            if fam:
                dim, ya, yb, yb_, note = OR.ORES[fam]
                ob = 'ancient_debris' if fam == 'ancient_debris' else fam + '_ore'
                lines = [OS['rng'].format(a=ya, b=yb)]
                if yb_:
                    lines.append(OS['best'].format(y=', '.join(str(v) for v in yb_)))
                if dim == 'n':
                    lines.append(OS['nether'])
                if note:
                    lines.append(OS[note])
                if dim == 'o' and ya < 0 and 'deepslate_' + ob in I:
                    lines.append(OS['deep'].format(d=nm('deepslate_' + ob)))
                mt = min_tool(ob)
                tp = f'<p class="otool">{chip("iron_pickaxe" if not mt else mt)}{esc(OS["tool"].format(o=nm(ob), t=nm(mt)))}</p>' if mt else ''
                parts.insert(0 if it in OR.BLOCK else len(parts), f'<section class="blk"><h2>{OS["h"]}</h2>{tp}{OR.bar(fam, OS["ow"] if dim == "o" else OS["nt"])}<ul class="olist">' + ''.join(f'<li>{esc(t)}</li>' for t in lines) + f'</ul><p class="hint">{esc(OS["f3"])}</p></section>')
            tl = D['tools'].get(it)
            if tl and not fam:
                best = min_tool(it)
                parts.append(f'<section class="blk"><h2>{S["tool"]}</h2><p>{S["tool_p"].format(t=esc(nm(best)))}</p></section>')
            us = sorted((u for u in used.get(it, set()) if u in I), key=lambda x: nm(x))
            if us:
                links = ''.join(f'<a href="{r}{u}/">{chip(u)}{esc(nm(u))}</a>' for u in us[:60] if u in slug_set)
                parts.append(f'<section class="blk"><h2>{S["uses"]}</h2><div class="ulist">{links}</div></section>')
            if rel.get(it):
                parts.append(f'<section class="blk"><h2>{GS["related"]}</h2><div class="gcs">{gcards(rel[it][:4], r + "guide/", root)}</div></section>')
            d = I[it]
            inf = f'<li><span>{S["stack"]}</span><span>{d["stack"]}</span></li>'
            if d.get('dur'):
                inf += f'<li><span>{S["dur"]}</span><span>{d["dur"]}</span></li>'
            if d.get('food'):
                inf += f'<li><span>{S["food"]}</span><span>{d["food"][0]} / {d["food"][1]}</span></li>'
            inf += f'<li><span>ID</span><span>minecraft:{it}</span></li>'
            hk = HW.note(it)
            HS = HW.T[code]
            none_ = not (recs or sg or it in smelt_in)
            if hk:
                parts.insert(0 if none_ else len(parts), f'<section class="blk"><h2>{HS["h"]}</h2><p>{esc(HS[hk])}</p></section>')
            elif none_:
                parts.insert(0, f'<section class="blk"><p>{S["nothing"]}</p></section>')
            inf += f'<li><span>{HS["give"]}</span><span><code class="cmd">/give @s {it}</code></span></li>'
            qa = []
            if recs:
                qa.append((S['q1'].format(n=n), S['a1'].format(list=ingredients(recs[0]), y=S['yields'].format(c=recs[0]['n']))))
            if get_names:
                qa.append((S['q2'].format(n=n), S['a2'].format(list=', '.join(dict.fromkeys(get_names[:8])))))
            elif it in smelt_in and smelt_in[it]:
                qa.append((S['q2'].format(n=n), S['a2s'].format(list=', '.join(nm(s) for s in smelt_in[it][:5]))))
            other = ' · '.join(esc(I[it][c2]) for c2 in (('en',) if code == 'ko' else ('en', 'ko') if code != 'en' else ('ko',)) if I[it].get(c2) and I[it][c2] != n)
            page = head(S['title'].format(n=n), S['desc'].format(n=n, v=V), root, it + '/') + top(root, r) + f'''
<main class="wrap mc">
  <nav class="crumb"><a href="{r}">{S['guide']}</a> / <span>{esc(n)}</span></nav>
  <div class="head rise">{f'<img class="big" src="{root}assets/mc/{it}.png" alt="{esc(n)}" width="64" height="64">' if it in ICONS else ''}<h1>{esc(S['h1'].format(n=n))}</h1><p class="lead">{S['lead']}</p><p class="also">{other}</p></div>
  <div class="cols">
    <div class="main">{''.join(parts)}</div>
    <aside class="side2"><h2>{S['info']}</h2><ul class="lines">{inf}</ul></aside>
  </div>
</main>
{faq(qa, r) if qa else ''}''' + foot(root, it + '/') + '\n</body>\n</html>\n'
            p = os.path.join(out_dir, base.strip('/'), it, 'index.html')
            os.makedirs(os.path.dirname(p), exist_ok=True)
            open(p, 'w', encoding='utf-8').write(bust(josa(page) if code == 'ko' else page))
            urls.append(site + base + it + '/')

        # 도감 홈
        r = '../' if code == 'ko' else '../../'
        idx = [[s, nm(s)] for s in slugs]
        idx_sorted = sorted(idx, key=lambda x: x[1].lower())
        pop = ''.join(f'<a href="{s}/">{chip(s, "../" if code == "ko" else "../../")}{esc(nm(s))}</a>' for s in POPULAR if s in slug_set)
        rr = '../' if code == 'ko' else '../../'
        groups = {}
        for s_, n_ in idx_sorted:
            groups.setdefault(CT.cat(s_, I[s_]), []).append((s_, n_))
        REP = dict(tools='diamond_pickaxe', armor='iron_chestplate', ores='diamond', food='bread', utility='crafting_table', redstone='redstone',
                   plants='oak_sapling', materials='string', brewing='brewing_stand', deco='lantern', wood='oak_planks', blocks='stone_bricks', colored='red_wool', misc='music_disc_cat')
        allx = ''.join(f'<details class="cat"><summary>{chip(REP[k], rr).replace(chr(34) + "20" + chr(34), chr(34) + "28" + chr(34))}<span>{CT.NAMES[code][k]}</span><small>{len(groups[k])}</small><svg class="i"><use href="{rr}assets/icons.svg#i-caret-down"/></svg></summary><div class="ulist">'
                       + ''.join(f'<a href="{s_}/">{chip(s_, rr)}{esc(n_)}</a>' for s_, n_ in groups[k]) + '</div></details>' for k in CT.CATS if groups.get(k))
        hub = head(S['hub_title'], S['hub_desc'].format(n=len(slugs)), r, '') + top(r, './') + f'''
<main class="wrap mc">
  <div class="head rise"><h1>{S['hub_h1']}</h1><p class="lead">{S['hub_lead'].format(v=V)}</p></div>
  <div class="srch rise" style="--d:1"><input class="txt" id="q" type="search" placeholder="{S['search']}" autocomplete="off" aria-label="{S['search']}"><div id="res" class="ulist"></div><p class="hint" id="nr" hidden>{S['none']}</p></div>
  {f'<section class="blk"><h2>{GS["guides"]}</h2><div class="gcs">{gcards(guides, "guide/", rr)}</div></section>' if guides else ''}
  <section class="blk"><h2>{S['popular']}</h2><div class="ulist">{pop}</div></section>
  <section class="blk"><h2>{S['every'].format(n=len(slugs))}</h2><div class="cats">{allx}</div></section>
</main>
<script>
(function(){{const X={json.dumps(idx, ensure_ascii=False, separators=(',', ':'))},q=document.getElementById('q'),R=document.getElementById('res'),N=document.getElementById('nr');
const norm=s=>s.toLowerCase().replace(/[\\s_]/g,'');
q.addEventListener('input',()=>{{const v=norm(q.value);if(!v){{R.innerHTML='';N.hidden=true;return}}
const hit=X.filter(([s,n])=>norm(n).includes(v)||s.includes(v)).sort((a,b)=>a[1].length-b[1].length).slice(0,60);
N.hidden=!!hit.length;R.innerHTML=hit.map(([s,n])=>'<a href="'+s+'/"><img src="{rr}assets/mc/'+s+'.png" alt="" width="20" height="20" onerror="this.remove()">'+n.replace(/[&<>]/g,c=>({{'&':'&amp;','<':'&lt;','>':'&gt;'}})[c])+'</a>').join('')}});}})();
</script>''' + foot(r, '') + '\n</body>\n</html>\n'
        p = os.path.join(out_dir, base.strip('/'), 'index.html')
        open(p, 'w', encoding='utf-8').write(bust(hub))
        urls.append(site + base)
        if guides:
            gr = root + '../'

            def inline(t):
                t = esc(t, quote=False)
                t = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', t)
                t = re.sub(r'`([^`]+)`', r'<code class="cmd">\1</code>', t)

                def item(m):
                    i = m.group(1)
                    if i in I:
                        img = f'<img src="{gr}assets/mc/{i}.png" alt="" width="22" height="22" loading="lazy">' if i in ICONS else ''
                        return f'<a class="it" href="../../{i}/">{img}{esc(nm(i))}</a>' if i in slug_set else f'<span class="it">{img}{esc(nm(i))}</span>'
                    if i in D['mobs']:
                        return esc(mobn(i))
                    raise SystemExit(f'unknown item [[{i}]] in guide ({code})')
                return re.sub(r'\[\[([a-z0-9_]+)\]\]', item, t)

            def plan(name):
                p = PL.PLANS[name]
                nums = {'wall': 0, 'roof': 0}
                lays = ''
                for kind, rows in p['layers']:
                    if kind == 'floor':
                        lab = GS['floor']
                    else:
                        nums[kind] += 1
                        lab = GS[kind].format(n=nums[kind])
                    def pc(ch):
                        if ch == '.':
                            return '<i></i>'
                        k = p['key'][ch]
                        tv = not k.endswith(('_stairs', '_slab')) and os.path.exists(os.path.join(HERE, '..', '..', 'assets', 'mc', 'top', k + '.png'))
                        return f'<i class="{"tv" if tv else "ic"}" title="{esc(nm(k))}"><img src="{gr}assets/mc/{"top/" if tv else ""}{k}.png" alt="{esc(nm(k))}" loading="lazy"></i>'
                    cells = ''.join(pc(ch) for row in rows for ch in row)
                    lays += f'<figure class="lay"><figcaption>{esc(lab)}</figcaption><div class="pg" style="grid-template-columns:repeat({len(rows[0])},1fr);max-width:{len(rows[0]) * 30}px">{cells}</div></figure>'
                mats = ''.join(f'<li>{chip(k, gr)}<span>{esc(nm(k))}</span><b class="mono">{v}</b></li>' for k, v in sorted(PL.count(name).items(), key=lambda kv: -kv[1]))
                done = f'<figure class="pdone"><img src="{gr}assets/mc/plan/{name}.png" alt="{esc(GS["done"])}" loading="lazy"><figcaption>{esc(GS["done"])}</figcaption></figure>' if os.path.exists(os.path.join(HERE, '..', '..', 'assets', 'mc', 'plan', name + '.png')) else ''
                return f'<div class="plan">{done}<p class="pnote">{esc(GS["pnote"])}</p><div class="lays">{lays}</div><h3>{GS["mat"]}</h3><ul class="pmat">{mats}</ul></div>'

            def body(b):
                out = []
                for blk in re.split(r'\n\s*\n', b):
                    ls = [l.strip() for l in blk.strip().split('\n') if l.strip()]
                    if not ls:
                        continue
                    if ls[0].startswith('%% '):
                        out.append(plan(ls[0][3:].strip()))
                        ls = ls[1:]
                        if not ls:
                            continue
                    if ls[0].startswith('## '):
                        out.append(f'<h2>{inline(ls[0][3:])}</h2>')
                        ls = ls[1:]
                        if not ls:
                            continue
                    kind = lambda l: 'ul' if l.startswith('- ') else 'ol' if re.match(r'\d+\. ', l) else 'tip' if l.startswith('> ') else 'p'
                    runs = []
                    for l in ls:
                        k = kind(l)
                        if runs and runs[-1][0] == k:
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
                        else:
                            out.append(f'<p>{inline(" ".join(rl))}</p>')
                return ''.join(out)

            for g in guides:
                av = [c2 for c2, _, _, _ in LANGS if os.path.exists(os.path.join(HERE, 'guides', c2, g['slug'] + '.txt'))]
                path = 'guide/' + g['slug'] + '/'
                others = [x for x in guides if x['slug'] != g['slug']]
                ld = json.dumps({"@context": "https://schema.org", "@type": "Article", "headline": g['t'], "description": g['d'], "inLanguage": dict((c, h) for c, h, _, _ in LANGS)[code],
                                 "author": {"@type": "Organization", "name": "Jueun Company"}, "publisher": {"@type": "Organization", "name": S['brand']}}, ensure_ascii=False)
                page = head(g['t'] + GS['title_suffix'], g['d'], gr, path, av) + top(gr, '../../') + f'''
<main class="wrap mc">
  <nav class="crumb"><a href="../../">{S['guide']}</a> / <a href="../">{GS['guides']}</a> / <span>{esc(g['t'])}</span></nav>
  <div class="head rise">{f'<img class="big" src="{gr}assets/mc/{g["icon"]}.png" alt="" width="56" height="56">' if g['icon'] in ICONS else ''}<small class="lv lv{g['level']}">{GS['lv'][g['level']]}</small><h1>{esc(g['t'])}</h1><p class="lead">{esc(g['d'])}</p></div>
  <div class="cols">
    <article class="art blk">{body(g['b'])}</article>
    <aside class="side2"><h2>{GS['more']}</h2><div class="gcs sm">{gcards(others, '../', gr)}</div></aside>
  </div>
</main>
<script type="application/ld+json">{ld}</script>''' + foot(gr, path, av) + '\n</body>\n</html>\n'
                pth = os.path.join(out_dir, base.strip('/'), 'guide', g['slug'], 'index.html')
                os.makedirs(os.path.dirname(pth), exist_ok=True)
                open(pth, 'w', encoding='utf-8').write(bust(josa(page) if code == 'ko' else page))
                urls.append(site + base + path)
            # 공략 목록
            gl = ''.join(f'<section class="blk"><h2>{GS["lv"][lv]}</h2><div class="gcs">{gcards([g for g in guides if g["level"] == lv], "", root)}</div></section>' for lv in (1, 2, 3) if any(g['level'] == lv for g in guides))
            av = [c2 for c2, _, _, _ in LANGS if os.path.isdir(os.path.join(HERE, 'guides', c2))]
            page = head(GS['idx_title'], GS['idx_desc'], root, 'guide/', av) + top(root, '../') + f'''
<main class="wrap mc">
  <nav class="crumb"><a href="../">{S['guide']}</a> / <span>{GS['guides']}</span></nav>
  <div class="head rise"><h1>{GS['idx_h1']}</h1><p class="lead">{GS['idx_lead']}</p></div>
  {gl}
</main>''' + foot(root, 'guide/', av) + '\n</body>\n</html>\n'
            pth = os.path.join(out_dir, base.strip('/'), 'guide', 'index.html')
            os.makedirs(os.path.dirname(pth), exist_ok=True)
            open(pth, 'w', encoding='utf-8').write(bust(josa(page) if code == 'ko' else page))
            urls.append(site + base + 'guide/')
        print('built minecraft', code, len(slugs) + 1, 'guides', len(guides))
    return urls


CSS = '''code.cmd{font-family:'IBM Plex Mono',monospace;font-size:.9em;background:color-mix(in srgb,var(--line) 70%,transparent);padding:2px 6px;border-radius:6px;word-break:normal;overflow-wrap:anywhere;user-select:all;line-height:1.9}
.pdone{margin:8px 0 16px;padding:16px;border:1px solid var(--line);border-radius:10px;text-align:center;background:linear-gradient(color-mix(in srgb,#7fb8e6 18%,transparent),transparent)}.pdone img{max-width:100%;width:380px;height:auto;image-rendering:pixelated}.pdone figcaption{font-size:13px;color:var(--mute);margin-top:6px}
.plan{margin:8px 0 24px}.pnote{font-size:14px;color:var(--mute)}.lays{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:14px;margin:12px 0}.lay{margin:0;padding:10px;border:1px solid var(--line);border-radius:10px;background:var(--card,transparent)}.lay figcaption{font-size:13px;font-weight:600;margin-bottom:6px}.pg{display:grid;gap:1px}.pg i{aspect-ratio:1;background:color-mix(in srgb,var(--line) 55%,transparent);border-radius:2px;display:block}.pg img{width:100%;height:100%;display:block;image-rendering:pixelated}.pg .ic{background:color-mix(in srgb,#7fb8e6 22%,transparent)}.pg .ic img{padding:1px;box-sizing:border-box}.pmat{list-style:none;padding:0;margin:8px 0 0;display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:4px 16px}.pmat li{display:flex;align-items:center;gap:8px;font-size:14px;padding:4px 0;border-bottom:1px solid var(--line)}.pmat span{flex:1}
.ybar{margin:14px 0 6px}.yt{position:relative;height:14px;border-radius:7px;background:var(--line)}.yt b{position:absolute;top:0;bottom:0;border-radius:7px;background:color-mix(in srgb,var(--acc) 45%,transparent)}.yt .pk{position:absolute;top:-4px;width:4px;height:22px;margin-left:-2px;border-radius:2px;background:var(--acc)}.yt .z{position:absolute;top:0;bottom:0;width:2px;background:var(--mute);opacity:.5}.yl{display:flex;justify-content:space-between;font-size:12px;color:var(--mute);margin-top:4px;font-family:'IBM Plex Mono',monospace}.olist{margin:10px 0 0;padding-left:18px;line-height:1.7}.otool{display:flex;gap:10px;align-items:center;font-weight:600;margin:0}.otool img{flex:none}.blk .hint{font-size:13px;color:var(--mute);margin:10px 0 0}
.mc{padding-top:clamp(16px,3vw,36px);padding-bottom:56px}.mc .head{margin-bottom:24px}.crumb{font-size:14px;color:var(--mute);margin-bottom:12px}.crumb a{color:var(--mute)}.also{font-size:13.5px;color:var(--mute);margin:8px 0 0}
.cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,300px);gap:clamp(20px,3vw,40px);align-items:start}.side2{position:sticky;top:16px;background:var(--surface);border-radius:14px;padding:20px;display:grid;gap:8px}.side2 h2{font-size:17px}
.blk{background:var(--surface);border-radius:14px;padding:clamp(18px,2.4vw,26px);margin-bottom:14px}.blk h2{font-size:19px;margin-bottom:14px}.blk h3{font-size:15px;color:var(--mute);margin:14px 0 6px}.blk p{margin:8px 0 0;color:var(--mute)}
.cg{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin:6px 0}.g3{display:grid;grid-template-columns:repeat(3,72px);gap:4px;background:var(--sunk);padding:6px;border-radius:10px}
.c{width:72px;height:72px;border-radius:8px;background:var(--surface);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;text-decoration:none;padding:4px;overflow:hidden;text-align:center}.c.e{background:color-mix(in srgb,var(--surface) 55%,transparent)}
a.c:hover{outline:2px solid var(--acc)}.c img,.ulist img,.big{image-rendering:pixelated;flex:none}.ulist a{display:inline-flex;align-items:center;gap:6px}.big{display:block;margin:0 0 10px;width:56px;height:56px}.c b{width:20px;height:20px;border-radius:5px;background:var(--c);box-shadow:inset 0 0 0 1px rgb(0 0 0/.14);flex:none}.c em{font-style:normal;font-size:11px;line-height:1.2;color:var(--ink);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;word-break:keep-all;overflow-wrap:anywhere}
.ar{width:26px;height:26px;color:var(--mute)}.res{position:relative}.res .c{width:84px;height:84px;background:var(--acc-soft)}.res .cnt{position:absolute;right:6px;bottom:4px;font:600 13px 'IBM Plex Mono',monospace}
.alt{font-size:14.5px}.alt a,.chips2 a{color:var(--acc)}.ulist{display:flex;flex-wrap:wrap;gap:6px}.ulist a{border:1px solid var(--line);border-radius:8px;padding:6px 10px;font-size:14px;text-decoration:none;background:var(--bg)}.ulist a:hover{border-color:var(--acc);color:var(--acc)}
.ulist.all a{font-size:13px;padding:4px 8px}.srcl{list-style:none;margin:0;padding:0}.srcl li{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-top:1px solid var(--line);font-size:15px}.srcl li:first-child{border-top:0}.srcl a{color:var(--acc)}.tg{color:var(--mute);font-size:13px;text-align:right}
.cats{display:grid;gap:8px}.cat{border:1px solid var(--line);border-radius:10px;background:var(--bg)}.cat summary{display:flex;align-items:center;gap:10px;padding:10px 14px;cursor:pointer;list-style:none;font-weight:600}.cat summary::-webkit-details-marker{display:none}.cat summary img{image-rendering:pixelated}.cat summary small{color:var(--mute);font:500 13px 'IBM Plex Mono',monospace}.cat summary .i{margin-left:auto;width:18px;height:18px;transition:transform .2s}.cat[open] summary .i{transform:rotate(180deg)}.cat .ulist{padding:4px 14px 14px}.cat .ulist a{font-size:13.5px;padding:4px 9px}.gcs{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px}.gcs.sm{grid-template-columns:1fr}.gc{display:flex;gap:12px;align-items:flex-start;padding:14px;border:1px solid var(--line);border-radius:10px;background:var(--bg);text-decoration:none;color:var(--ink)}.gc:hover{border-color:var(--acc)}.gc img{image-rendering:pixelated;flex:none}.gc span{display:grid;gap:3px}.gc b{font-size:15.5px;line-height:1.35}.gc em{font-style:normal;font-size:13px;color:var(--mute);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.gcs.sm .gc em{display:none}
.lv{display:inline-block;width:max-content;font-size:12px;font-weight:600;padding:2px 8px;border-radius:99px;background:var(--acc-soft);color:var(--acc)}.lv2{background:color-mix(in srgb,#2a7de1 14%,transparent);color:#2a7de1}.lv3{background:color-mix(in srgb,#8a3fd1 14%,transparent);color:#8a3fd1}.head .lv{margin-bottom:8px}
.art{font-size:16.5px;line-height:1.8}.art h2{font-size:21px;margin:30px 0 10px}.art h2:first-child{margin-top:0}.art p{color:var(--ink);margin:10px 0}.art ul,.art ol{margin:8px 0;padding-left:22px}.art li{margin:5px 0}.art .tip{background:var(--acc-soft);border-radius:10px;padding:14px 16px;margin:20px 0;font-weight:500}.it{display:inline-flex;align-items:center;gap:4px;font-weight:600;color:var(--acc);vertical-align:bottom}.it img{image-rendering:pixelated}span.it{color:var(--ink)}
.srch{margin-bottom:18px;display:grid;gap:12px}.srch input{min-height:54px;font-size:17px;width:100%}#res:empty{display:none}.mcdisc{font-size:12.5px}
@media(max-width:900px){.cols{grid-template-columns:minmax(0,1fr)}.side2{position:static}}@media(max-width:420px){.cg{gap:8px;flex-wrap:nowrap}.g3{grid-template-columns:repeat(3,58px);gap:3px;padding:4px}.c{width:58px;height:58px;padding:3px}.c em{font-size:10px}.ar{width:18px;height:18px;flex:none}.res .c{width:66px;height:66px}}'''

if __name__ == '__main__':
    run(os.environ.get('OUT', '../..'), 'https://tteokdogu.com', 'pub-2538261500485459')
