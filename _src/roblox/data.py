"""로블록스 공략 표 데이터. 출처와 확인 날짜를 꼭 같이 적는다.
값이 업데이트로 바뀌면 여기만 고치고 빌드한다."""

# Blox Fruits 열매 (이름, 종류, 등급, 베리, 로벅스)
# 출처: beebom.com/all-fruits-in-blox-fruits (2026-10-15 갱신), bloxodes.com/wiki/blox-fruits/fruits (2026-11-17 갱신) 두 곳 대조. 2026-12-05 확인.
FRUITS_CHECKED = '2026-12-05'
FRUITS = [
    ('Dragon', 'beast', 'mythical', 15000000, 5000),
    ('Control', 'natural', 'mythical', 9000000, 4000),
    ('Kitsune', 'beast', 'mythical', 8000000, 4000),
    ('Magnet', 'natural', 'mythical', 6000000, 3500),
    ('Yeti', 'beast', 'mythical', 5000000, 3000),
    ('Tiger', 'beast', 'mythical', 5000000, 3000),
    ('Spirit', 'natural', 'mythical', 3400000, 2550),
    ('Gas', 'elemental', 'mythical', 3200000, 2500),
    ('Venom', 'natural', 'mythical', 3000000, 2450),
    ('Shadow', 'natural', 'mythical', 2900000, 2425),
    ('Dough', 'elemental', 'mythical', 2800000, 2400),
    ('T-Rex', 'beast', 'mythical', 2700000, 2350),
    ('Mammoth', 'beast', 'mythical', 2700000, 2350),
    ('Gravity', 'natural', 'mythical', 2500000, 2300),
    ('Blizzard', 'elemental', 'legendary', 2400000, 2250),
    ('Pain', 'natural', 'legendary', 2300000, 2200),
    ('Lightning', 'elemental', 'legendary', 2100000, 2100),
    ('Portal', 'natural', 'legendary', 1900000, 2000),
    ('Phoenix', 'beast', 'legendary', 1800000, 2000),
    ('Sound', 'natural', 'legendary', 1700000, 1900),
    ('Spider', 'natural', 'legendary', 1500000, 1800),
    ('Creation', 'natural', 'legendary', 1400000, 1750),
    ('Love', 'natural', 'legendary', 1300000, 1700),
    ('Buddha', 'beast', 'legendary', 1200000, 1650),
    ('Quake', 'natural', 'legendary', 1000000, 1500),
    ('Magma', 'elemental', 'rare', 960000, 1300),
    ('Ghost', 'natural', 'rare', 940000, 1275),
    ('Rubber', 'natural', 'rare', 750000, 1200),
    ('Light', 'elemental', 'rare', 650000, 1100),
    ('Diamond', 'natural', 'uncommon', 600000, 1000),
    ('Eagle', 'beast', 'uncommon', 550000, 975),
    ('Dark', 'elemental', 'uncommon', 500000, 950),
    ('Sand', 'elemental', 'uncommon', 420000, 850),
    ('Ice', 'elemental', 'uncommon', 350000, 750),
    ('Flame', 'elemental', 'uncommon', 250000, 550),
    ('Spike', 'natural', 'common', 180000, 380),
    ('Smoke', 'elemental', 'common', 100000, 250),
    ('Bomb', 'natural', 'common', 80000, 220),
    ('Spring', 'natural', 'common', 60000, 180),
    ('Blade', 'natural', 'common', 30000, 100),
    ('Spin', 'natural', 'common', 7500, 75),
    ('Rocket', 'natural', 'common', 5000, 50),
]
FRUIT_KO = {'Dragon': '드래곤', 'Control': '컨트롤', 'Kitsune': '키츠네', 'Magnet': '마그넷', 'Yeti': '예티', 'Tiger': '타이거', 'Spirit': '스피릿',
    'Gas': '가스', 'Venom': '베놈', 'Shadow': '섀도우', 'Dough': '도우', 'T-Rex': '티렉스', 'Mammoth': '매머드', 'Gravity': '그래비티',
    'Blizzard': '블리자드', 'Pain': '페인', 'Lightning': '라이트닝', 'Portal': '포털', 'Phoenix': '피닉스', 'Sound': '사운드', 'Spider': '스파이더',
    'Creation': '크리에이션', 'Love': '러브', 'Buddha': '부처', 'Quake': '퀘이크', 'Magma': '마그마', 'Ghost': '고스트', 'Rubber': '러버(고무)',
    'Light': '라이트', 'Diamond': '다이아몬드', 'Eagle': '이글', 'Dark': '다크', 'Sand': '샌드', 'Ice': '아이스', 'Flame': '플레임',
    'Spike': '스파이크', 'Smoke': '스모크', 'Bomb': '밤', 'Spring': '스프링', 'Blade': '블레이드', 'Spin': '스핀', 'Rocket': '로켓'}

# Blox Fruits 섬 (바다, 섬, 최소 레벨, 최대 레벨)
# 출처: beebom.com/blox-fruits-map-islands-locations (2026-11-10 갱신). 2026-12-05 확인.
ISLANDS = {
    1: [('Starter Island', 1, 15), ('Jungle', 15, 30), ('Pirate Village', 30, 60), ('Desert', 60, 90), ('Frozen Village', 90, 120),
        ('Marine Fortress', 120, 150), ('Skylands (Lower)', 150, 175), ('Prison', 190, 250), ('Colosseum', 250, 300), ('Magma Village', 300, 375),
        ('Underwater City', 375, 450), ('Skylands (Upper Yard)', 450, 625), ('Fountain City', 625, 700)],
    2: [('Kingdom of Rose', 700, 850), ('Green Zone', 875, 925), ('Graveyard', 950, 1000), ('Snow Mountain', 1000, 1050), ('Hot and Cold', 1100, 1200),
        ('Cursed Ship', 1250, 1325), ('Ice Castle', 1350, 1400), ('Forgotten Island', 1425, 1500)],
    3: [('Port Town', 1500, 1575), ('Hydra Island', 1575, 1700), ('Great Tree', 1700, 1775), ('Floating Turtle', 1775, 1975), ('Haunted Castle', 1975, 2075),
        ('Sea of Treats', 2075, 2450), ('Tiki Outpost', 2450, 2600), ('Submerged Island', 2600, 2800)],
}

# 99 Nights in the Forest 제작대 (단계, 아이템, {재료: 개수})
# 출처: bloxodes.com/wiki/99-nights-in-the-forest/crafting (2026-11-17 갱신), beebom.com/99-nights-in-the-forest-crafting-recipes 대조. 2026-12-05 확인.
# 두 곳 숫자가 다른 것(Farm Plot, Log Wall)은 최신 쪽을 쓰고 본문에 바뀔 수 있다고 적는다.
BENCH = [
    (1, 'Map', {'wood': 3}), (1, 'Old Bed', {'wood': 20}), (1, 'Bunny Trap', {'wood': 5}), (1, 'Supply Crate', {'wood': 3}),
    (1, 'Crafting Bench 2', {'wood': 5, 'scrap': 1}),
    (2, 'Sun Dial', {'scrap': 5}), (2, 'Regular Bed', {'scrap': 5}), (2, 'Compass', {'scrap': 3}), (2, 'Farm Plot', {'wood': 20}),
    (2, 'Wood Rain Storage', {'scrap': 5}), (2, 'Shelf', {'scrap': 2}), (2, 'Log Wall', {'wood': 20}), (2, 'Log Gate', {'wood': 20}),
    (2, 'Bear Trap', {'scrap': 3}), (2, 'Crafting Bench 3', {'wood': 15, 'scrap': 10}),
    (3, 'Crock Pot', {'wood': 15, 'scrap': 10}), (3, 'Radar', {'wood': 15, 'scrap': 10}), (3, 'Boost Pad', {'wood': 15, 'scrap': 10}),
    (3, 'Biofuel Processor', {'wood': 12, 'scrap': 12}), (3, 'Torch', {'wood': 6, 'scrap': 6}), (3, 'Good Bed', {'wood': 10, 'scrap': 10}),
    (3, 'Lightning Rod', {'scrap': 8}), (3, 'Flag', {'wood': 6, 'scrap': 2}), (3, 'Crafting Bench 4', {'wood': 30, 'scrap': 20, 'cgem': 2}),
    (4, 'Ammo Crate', {'wood': 20, 'scrap': 30, 'cgem': 1}), (4, 'Oil Drill', {'wood': 25, 'scrap': 35, 'cgem': 1}),
    (4, 'Giant Bed', {'wood': 20, 'scrap': 30, 'cgem': 1}), (4, 'Teleporter', {'wood': 15, 'scrap': 25, 'cgem': 1}),
    (4, 'Crafting Bench 5', {'wood': 50, 'scrap': 50, 'fgem': 1}),
    (5, 'Respawn Capsule', {'wood': 40, 'scrap': 40, 'fgem': 1}), (5, 'Temporal Accelerometer', {'wood': 40, 'scrap': 40, 'fgem': 1}),
    (5, 'Weather Machine', {'wood': 40, 'scrap': 40, 'fgem': 1}), (5, 'Recycler', {'wood': 40, 'scrap': 40, 'fgem': 1}),
]
# 도구 작업대(모루)
ANVIL = [
    ('Hammer', {'wood': 5, 'scrap': 5}), ('Bandage', {'bunny': 2, 'wolf': 2}), ('Mammoth Helmet', {'tusk': 2, 'wolf': 2}),
    ('Infernal Helmet', {'antler': 1, 'scorp': 6}),
    ('Tactical Shotgun', {'cgem': 4, 'bear': 4, 'alpha': 2, 'scrap': 10}), ('Thorn Body', {'cgem': 4, 'bear': 4, 'alpha': 2, 'scrap': 10}),
]
MAT = {
    'wood': dict(ko='나무', en='Wood', ja='木材', **{'zh-tw': '木頭'}, es='Madera', pt='Madeira', de='Holz', fr='Bois'),
    'scrap': dict(ko='고철', en='Scrap', ja='スクラップ', **{'zh-tw': '廢料'}, es='Chatarra', pt='Sucata', de='Schrott', fr='Ferraille'),
    'cgem': dict(ko='컬티스트 보석', en='Cultist Gem', ja='カルト信者の宝石', **{'zh-tw': '邪教徒寶石'}, es='Gema de culto', pt='Gema de cultista', de='Kultisten-Edelstein', fr='Gemme de cultiste'),
    'fgem': dict(ko='숲의 보석', en='Gem of the Forest', ja='森の宝石', **{'zh-tw': '森林寶石'}, es='Gema del bosque', pt='Gema da floresta', de='Edelstein des Waldes', fr='Gemme de la forêt'),
    'bunny': dict(ko='토끼 발', en='Bunny Foot', ja='ウサギの足', **{'zh-tw': '兔腳'}, es='Pata de conejo', pt='Pé de coelho', de='Hasenpfote', fr='Patte de lapin'),
    'wolf': dict(ko='늑대 가죽', en='Wolf Pelt', ja='オオカミの毛皮', **{'zh-tw': '狼皮'}, es='Piel de lobo', pt='Pele de lobo', de='Wolfsfell', fr='Peau de loup'),
    'alpha': dict(ko='알파 늑대 가죽', en='Alpha Wolf Pelt', ja='アルファウルフの毛皮', **{'zh-tw': '頭狼皮'}, es='Piel de lobo alfa', pt='Pele de lobo alfa', de='Alphawolfsfell', fr='Peau de loup alpha'),
    'bear': dict(ko='곰 가죽', en='Bear Pelt', ja='クマの毛皮', **{'zh-tw': '熊皮'}, es='Piel de oso', pt='Pele de urso', de='Bärenfell', fr="Peau d'ours"),
    'tusk': dict(ko='매머드 엄니', en='Mammoth Tusk', ja='マンモスの牙', **{'zh-tw': '猛獁象牙'}, es='Colmillo de mamut', pt='Presa de mamute', de='Mammutstoßzahn', fr='Défense de mammouth'),
    'antler': dict(ko='컬티스트 왕의 뿔', en='Cultist King Antler', ja='カルト王の角', **{'zh-tw': '邪教王鹿角'}, es='Asta del rey del culto', pt='Chifre do rei cultista', de='Geweih des Kultkönigs', fr='Bois du roi cultiste'),
    'scorp': dict(ko='전갈 껍데기', en='Scorpion Shell', ja='サソリの殻', **{'zh-tw': '蠍子殼'}, es='Caparazón de escorpión', pt='Casca de escorpião', de='Skorpionpanzer', fr='Carapace de scorpion'),
}

# Fisch 낚싯대 (이름, 가격 C$, 파는 곳). 두 곳 이상 같은 값인 것만.
# 출처: pcgamesn.com/fisch/rod (2026-01-16 갱신), gameleap.com/articles/roblox-fisch-all-fishing-rods-locations 대조. 2026-12-05 확인.
RODS = [
    ('Flimsy Rod', 0, 'start'), ('Training Rod', 300, 'Moosewood'), ('Plastic Rod', 900, 'Moosewood'), ('Carbon Rod', 2000, 'Moosewood'),
    ('Fast Rod', 4500, 'Moosewood'), ('Long Rod', 4500, 'Moosewood'), ('Lucky Rod', 5250, 'Moosewood'),
    ('Steady Rod', 7000, 'Roslit Bay'), ('Nocturnal Rod', 11000, 'Vertigo'), ('Fortune Rod', 12750, 'Roslit Bay'), ('Rapid Rod', 14000, 'Roslit Bay'),
    ('Magnet Rod', 15000, 'Terrapin Island'), ('Midas Rod', 55000, 'travel'), ("King's Rod", 120000, 'Keepers Altar'), ('Destiny Rod', 190000, 'The Arch'),
]

# Blox Fruits 격투 스타일 (이름, 바다, 가르치는 NPC, 베리, 조각)
# 출처: techwiser.com/blox-fruits-fighting-styles-how-learn-guide (2025-09-06), blox-fruits.fandom.com/wiki/Fighting_Styles 의 총합(베리 25,400,000, 조각 31,500)과 일치 확인. 2026-12-05.
STYLES = [
    ('Dark Step', 1, 'Dark Step Teacher (Pirate Village)', 150000, 0), ('Electric', 1, 'Mad Scientist (Skylands)', 500000, 0),
    ('Water Kung Fu', 1, 'Water Kung Fu Teacher (Underwater City)', 750000, 0), ('Dragon Breath', 2, 'Sabi (Kingdom of Rose)', 0, 1500),
    ('Superhuman', 2, 'Martial Arts Master (Snow Mountain)', 3000000, 0), ('Death Step', 2, 'Phoeyu, the Reformed (Ice Castle)', 2500000, 5000),
    ('Sharkman Karate', 2, 'Daigrock, the Sharkman (Forgotten Island)', 2500000, 5000), ('Electric Claw', 3, 'Previous Hero (Floating Turtle)', 3000000, 5000),
    ('Dragon Talon', 3, 'Uzoth (Hydra Island)', 3000000, 5000), ('Godhuman', 3, 'Ancient Monk (Floating Turtle)', 5000000, 5000),
    ('Sanguine Art', 3, 'Shafi (Tiki Outpost)', 5000000, 5000),
]

# 99 Nights 직업 (이름, 다이아몬드, 시작 아이템). 이벤트 한정 직업은 뺌.
# 출처: beebom.com/99-nights-in-the-forest-classes-explained (2026-02-08 갱신). 앞쪽 7개는 sportskeeda 와 값 일치. 2026-12-05 확인.
CLASSES = [
    ('Camper', 10, 'Flashlight'), ('Scavenger', 25, '-'), ('Base Defender', 40, 'Defense Blueprint x2'), ('Medic', 40, 'Bandage x2'),
    ('Cook', 40, 'Seasoning'), ('Hunter', 40, 'Bear Trap x2'), ('Decorator', 40, 'Hammer'), ('Support', 45, 'Bandage'),
    ('Brute', 50, 'Brute Shield'), ('Fisherman', 50, 'Fishing Rod'), ('Gambler', 55, 'Random starter item'),
    ('Ranger', 70, 'Flashlight, Revolver, Ammo x18'), ('Lumberjack', 70, 'Good Axe'), ('Zookeeper', 70, 'Taming Whistle'),
    ('Farmer', 80, 'Watering Can'), ('Explorer', 80, 'Compass, Map'), ('Brawler', 100, 'Leather Body'), ('Alien', 100, 'Ray Gun'),
    ('Berserker', 100, 'Med Kit'), ('Undead', 100, 'Bandage'), ('Grenadier', 100, 'Dynamite, Impact Grenade x6'),
    ('Chef', 150, "Chef's Station Blueprint, Recipe Book"), ('Feaster', 150, 'Stew x5'), ('Blacksmith', 200, 'Hammer'),
    ('Poison Master', 200, 'Blow Pipe, Poison Armor'), ('Fire Bandit', 200, 'Infernal Crossbow, Wildfire Potion'), ('Nightcrawler', 200, 'Shadow Dagger'),
    ('Beastmaster', 400, 'Good Taming Flute'), ('Assassin', 500, 'Katana, Throwing Knives x120'), ('Cyborg', 600, 'Alien Armour, Laser Cannon'),
    ('Pyromaniac', 600, 'Flamethrower'), ('Big Game Hunter', 600, 'Rifle, Ammo x12'), ('Necromancer', 600, 'Cultist Staff'),
    ('Vampire', 600, 'Vampire Cloak, Scythe'), ('Gunslinger', 600, 'Trusty Revolver, Ammo x60'),
]
