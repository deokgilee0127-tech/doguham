"""아이템 종류 나누기 (도감 홈 목록 정리용). 이름 규칙으로 판단."""

CATS = ['tools', 'armor', 'ores', 'food', 'utility', 'redstone', 'plants', 'materials', 'brewing', 'deco', 'wood', 'blocks', 'colored', 'misc']

NAMES = {
    'ko': dict(wood='나무 블록', colored='색깔 블록', tools='도구·무기', armor='갑옷', ores='광석·광물', food='음식', utility='작업 블록', redstone='레드스톤·탈것', plants='식물·자연',
               materials='재료·몹 전리품', brewing='양조·물약', deco='꾸미기', blocks='건축 블록', misc='기타'),
    'en': dict(wood='Wood blocks', colored='Colored blocks', tools='Tools & weapons', armor='Armor', ores='Ores & minerals', food='Food', utility='Workstations', redstone='Redstone & transport',
               plants='Plants & nature', materials='Materials & mob drops', brewing='Brewing', deco='Decoration', blocks='Building blocks', misc='Other'),
    'ja': dict(wood='木材ブロック', colored='色付きブロック', tools='道具・武器', armor='防具', ores='鉱石・鉱物', food='食べ物', utility='作業ブロック', redstone='レッドストーン・乗り物', plants='植物・自然',
               materials='素材・モブのドロップ', brewing='醸造', deco='装飾', blocks='建築ブロック', misc='その他'),
    'zh-tw': dict(wood='木質方塊', colored='彩色方塊', tools='工具與武器', armor='盔甲', ores='礦石與礦物', food='食物', utility='功能方塊', redstone='紅石與載具', plants='植物與自然',
                  materials='材料與生物掉落', brewing='釀造', deco='裝飾', blocks='建築方塊', misc='其他'),
    'es': dict(wood='Bloques de madera', colored='Bloques de colores', tools='Herramientas y armas', armor='Armadura', ores='Menas y minerales', food='Comida', utility='Bloques de trabajo', redstone='Redstone y transporte',
               plants='Plantas y naturaleza', materials='Materiales y botín', brewing='Pociones', deco='Decoración', blocks='Bloques de construcción', misc='Otros'),
    'pt': dict(wood='Blocos de madeira', colored='Blocos coloridos', tools='Ferramentas e armas', armor='Armadura', ores='Minérios e minerais', food='Comida', utility='Blocos de trabalho', redstone='Redstone e transporte',
               plants='Plantas e natureza', materials='Materiais e drops', brewing='Poções', deco='Decoração', blocks='Blocos de construção', misc='Outros'),
    'de': dict(wood='Holzblöcke', colored='Farbige Blöcke', tools='Werkzeuge und Waffen', armor='Rüstung', ores='Erze und Minerale', food='Essen', utility='Arbeitsblöcke', redstone='Redstone und Transport',
               plants='Pflanzen und Natur', materials='Materialien und Mob-Drops', brewing='Brauen', deco='Dekoration', blocks='Baublöcke', misc='Sonstiges'),
    'fr': dict(wood='Blocs de bois', colored='Blocs colorés', tools='Outils et armes', armor='Armure', ores='Minerais', food='Nourriture', utility='Blocs de travail', redstone='Redstone et transport',
               plants='Plantes et nature', materials='Matériaux et butin', brewing='Alchimie', deco='Décoration', blocks='Blocs de construction', misc='Autres'),
}

COLORS = ('white', 'orange', 'magenta', 'light_blue', 'yellow', 'lime', 'pink', 'gray', 'light_gray', 'cyan', 'purple', 'blue', 'brown', 'green', 'red', 'black')
FLOWERS = ('dandelion', 'poppy', 'blue_orchid', 'allium', 'azure_bluet', 'tulip', 'oxeye_daisy', 'cornflower', 'lily_of_the_valley', 'wither_rose',
           'sunflower', 'lilac', 'rose_bush', 'peony', 'torchflower', 'pitcher_plant', 'pink_petals', 'spore_blossom', 'eyeblossom', 'wildflowers', 'cactus_flower')


def has(n, *ks):
    return any(k in n for k in ks)


def cat(n, d):
    if n.endswith('spawn_egg') or n.startswith('music_disc') or n.endswith('_smithing_template') or n.endswith('banner_pattern') or n.endswith('pottery_sherd'):
        return 'misc'
    if 'command_block' in n or n in ('structure_block', 'jigsaw', 'barrier', 'light', 'debug_stick', 'structure_void', 'test_block', 'test_instance_block'):
        return 'misc'
    if n.endswith(('_bucket', '_harness')):
        return 'tools'
    if n.endswith('nautilus_armor'):
        return 'armor'
    if n.endswith(('_helmet', '_chestplate', '_leggings', '_boots', '_horse_armor')) or n in ('elytra', 'wolf_armor', 'turtle_helmet'):
        return 'armor'
    if n.endswith(('_pickaxe', '_axe', '_shovel', '_hoe', '_sword', '_spear')) or n in (
            'bow', 'crossbow', 'trident', 'mace', 'shears', 'flint_and_steel', 'fishing_rod', 'shield', 'arrow', 'spectral_arrow', 'spyglass', 'brush',
            'compass', 'recovery_compass', 'clock', 'lead', 'carrot_on_a_stick', 'warped_fungus_on_a_stick', 'bucket', 'water_bucket', 'lava_bucket',
            'powder_snow_bucket', 'milk_bucket', 'map', 'filled_map', 'writable_book', 'name_tag', 'saddle', 'totem_of_undying', 'wind_charge', 'fire_charge',
            'firework_rocket', 'snowball', 'egg', 'ender_pearl', 'bundle') or n.endswith('_bundle'):
        return 'tools'
    if n.endswith(('_slab', '_stairs', '_wall', '_fence', '_fence_gate', '_planks', '_bricks', '_tiles')) or 'mosaic' in n:
        return 'redstone' if n.endswith('_fence_gate') else block_kind(n)
    if n == 'nether_wart_block':
        return 'plants'
    if has(n, 'potion', 'brewing_stand', 'nether_wart', 'ghast_tear', 'glistering_melon', 'fermented_spider_eye', 'magma_cream', 'dragon_breath',
           'glass_bottle', 'blaze_powder', 'tipped_arrow', 'experience_bottle') or n == 'cauldron':
        return 'brewing'
    if d.get('food') or n in ('cake', 'pumpkin_pie', 'honey_bottle', 'sugar', 'wheat', 'cocoa_beans', 'egg'):
        return 'food'
    if n.endswith(('_ore', '_ingot', '_nugget')) or n.startswith('raw_') or n in (
            'diamond', 'emerald', 'coal', 'charcoal', 'lapis_lazuli', 'quartz', 'amethyst_shard', 'netherite_scrap', 'ancient_debris', 'redstone', 'flint',
            'diamond_block', 'emerald_block', 'gold_block', 'iron_block', 'coal_block', 'lapis_block', 'netherite_block', 'redstone_block', 'copper_block',
            'amethyst_block', 'budding_amethyst', 'echo_shard', 'resin_clump', 'heavy_core'):
        return 'ores'
    if n in ('crafting_table', 'furnace', 'blast_furnace', 'smoker', 'chest', 'trapped_chest', 'barrel', 'ender_chest', 'anvil', 'chipped_anvil', 'damaged_anvil',
             'enchanting_table', 'grindstone', 'smithing_table', 'stonecutter', 'loom', 'cartography_table', 'fletching_table', 'composter', 'lectern',
             'beacon', 'conduit', 'respawn_anchor', 'lodestone', 'bell', 'jukebox', 'campfire', 'soul_campfire', 'beehive', 'bee_nest', 'crafter',
             'shulker_box', 'decorated_pot', 'vault', 'trial_spawner') or n.endswith('_shulker_box') or n.endswith('_bed'):
        return 'utility'
    if has(n, 'redstone', 'repeater', 'comparator', 'piston', 'observer', 'hopper', 'dropper', 'dispenser', 'lever', 'button', 'pressure_plate',
           'tripwire', 'daylight_detector', 'target', 'rail', 'minecart', 'note_block', 'lightning_rod', 'sculk_sensor', 'tnt', 'slime_block',
           'honey_block', 'boat', 'raft', 'copper_bulb', 'trapdoor') or (n.endswith('_door')):
        return 'redstone'
    if n.endswith(('_dye',)) or n in ('stick', 'string', 'leather', 'bone', 'bone_meal', 'gunpowder', 'feather', 'slime_ball', 'paper', 'book', 'blaze_rod',
                                      'ender_eye', 'nether_star', 'rabbit_hide', 'rabbit_foot', 'phantom_membrane', 'scute', 'turtle_scute', 'armadillo_scute',
                                      'nautilus_shell', 'heart_of_the_sea', 'prismarine_shard', 'prismarine_crystals', 'shulker_shell', 'ink_sac',
                                      'glow_ink_sac', 'clay_ball', 'brick', 'nether_brick', 'honeycomb', 'breeze_rod', 'goat_horn', 'disc_fragment_5',
                                      'glowstone_dust', 'popped_chorus_fruit', 'firework_star', 'trial_key', 'ominous_trial_key', 'ominous_bottle',
                                      'enchanted_book', 'knowledge_book', 'blue_egg', 'brown_egg', 'leaf_litter'):
        return 'materials'
    if has(n, 'sapling', 'leaves', 'seeds', 'mushroom', 'fungus', 'roots', 'vine', 'cactus', 'bamboo', 'kelp', 'seagrass', 'coral', 'moss', 'fern',
           'grass', 'lily_pad', 'sugar_cane', 'dripleaf', 'azalea', 'propagule', 'sculk', 'pumpkin', 'melon', 'hay_block', 'nether_wart_block',
           'sea_pickle', 'frogspawn', 'sniffer_egg', 'turtle_egg', 'chorus', 'bush', 'pale_hanging_moss', 'firefly') or has(n, *FLOWERS):
        return 'plants'
    if has(n, 'carpet', 'candle', 'banner', 'painting', 'item_frame', 'flower_pot', 'lantern', 'torch', 'sign', 'glazed_terracotta', 'head', 'skull',
           'armor_stand', 'end_rod', 'chain', 'bookshelf', 'scaffolding', 'ladder', 'pane', 'iron_bars', 'creaking_heart', 'shelf'):
        return 'deco'
    return block_kind(n)


WOODS = ('oak', 'spruce', 'birch', 'jungle', 'acacia', 'mangrove', 'cherry', 'bamboo', 'crimson', 'warped', 'pale_oak')


def block_kind(n):
    if any(n.startswith(w + '_') or n.startswith('stripped_' + w) for w in WOODS) and has(n, 'planks', 'log', 'wood', 'stem', 'hyphae', 'stairs', 'slab', 'fence', 'block', 'mosaic'):
        return 'wood'
    if n.startswith(COLORS) and has(n, 'wool', 'concrete', 'terracotta', 'glass'):
        return 'colored'
    if n in ('glass', 'terracotta', 'tinted_glass'):
        return 'colored'
    return 'blocks'
