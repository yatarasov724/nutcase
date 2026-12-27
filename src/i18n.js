// Переключатель языка RU/EN.
// Данные игры (герои, оружие, карты…) подменяются целиком из EN-словаря ниже.
// Тексты интерфейса переводятся на лету: точное совпадение или шаблон с числами.
const I18N = (() => {
  const EN_DATA = {
    heroes: {
      bulldozer: { name: 'Bulldozer', title: 'Brute', role: 'Tank', giftName: 'Thick Hide', giftDesc: 'Below half health: +3 armor', ultName: 'Groundbreaker', ultDesc: 'Slams the hammer down, stunning everything around', lore: 'Welded his armor out of a truck bed. Doesn’t talk much.' },
      acid: { name: 'Acid', title: 'Chemist', role: 'Control', giftName: 'Corrosion', giftDesc: 'Enemies in acid puddles take +15% damage', ultName: 'Toxic Cloud', ultDesc: 'A poison cloud that slows and eats away at everything inside', lore: 'Brews things in her gas mask that make mutants melt.' },
      soyka: { name: 'Jay', title: 'Scout', role: 'Agility', giftName: 'Sniper’s Eye', giftDesc: 'First shot at every enemy always crits', ultName: 'Drone Swarm', ultDesc: 'Three combat drones hunt for 8 seconds', lore: 'Knows every rooftop around. Shoots before she’s spotted.' },
      tesla: { name: 'Tesla', title: 'Engineer', role: 'Energy', giftName: 'Old School', giftDesc: '+25% experience', ultName: 'Overload', ultDesc: 'A dozen bolts strike the mutants on screen', lore: 'Built his coil from a substation transformer. Still works.' },
      baryga: { name: 'Hustler', title: 'Trader', role: 'Chaos', giftName: 'Good Deal', giftDesc: 'Sometimes an upgrade comes twice (10%)', ultName: 'Bait', ultDesc: 'Mutants chew on each other for 5 seconds', lore: 'Will sell anything to anyone. Even mutants. Starts with a revolver and a random second weapon.' },
    },
    weapons: {
      mace: { name: 'Sledgehammer', base: 'Smashes everything around you', up: 'Harder, wider, faster' },
      runes: { name: 'Saws', base: 'Saw blades spin around you', up: '+1 saw, faster spin' },
      sickle: { name: 'Boomerang', base: 'Flies out and cuts through', up: 'More damage, +1 boomerang every 3 levels' },
      bell: { name: 'Siren', base: 'A sound wave knocks enemies back', up: 'Wider wave, harder hit' },
      potion: { name: 'Acid', base: 'A jar shatters into a corrosive puddle', up: 'More puddles, last longer' },
      bow: { name: 'Crossbow', base: 'Bolts pierce the nearest enemy', up: 'Faster, more bolts' },
      revolver: { name: 'Revolver', base: 'A precise shot at the nearest enemy', up: 'Faster and harder, bullets pierce' },
      staff: { name: 'Zapper', base: 'Lightning jumps between enemies', up: '+jumps, stronger charge' },
      flamer: { name: 'Blowtorch', base: 'A jet of fire that sets enemies ablaze', up: 'Longer jet, hotter flame' },
      mines: { name: 'Mines', base: 'Drops mines that blow up an area', up: '+1 mine, bigger blast' },
      nailer: { name: 'Nail Gun', base: 'A fan of nails ahead; aims itself when you stand', up: 'Faster, more nails' },
      drone: { name: 'Quadcopter', base: 'Hovers above you and shoots on its own', up: 'Faster and harder' },
      hook: { name: 'Hook', base: 'Hits in a line and drags mutants in', up: 'Longer chain, harder hit' },
      cryo: { name: 'Cryo Gun', base: 'An ice charge into the crowd: freezes mutants solid', up: 'Bigger blast, longer freeze' },
    },
    passives: {
      shkura: { name: 'Armor Plates', desc: '+1 armor: every hit on you is weaker' },
      obereg: { name: 'First Aid Kit', desc: '+20 max health' },
      boots: { name: 'Running Shoes', desc: '+10% speed' },
      klubok: { name: 'Magnet', desc: 'Shards fly to you from farther away' },
      svecha: { name: 'Stimulant', desc: '+12% damage' },
      lunny: { name: 'Amplifier', desc: '+10% attack area' },
      voda: { name: 'Nanobandages', desc: '+0.4 health per second' },
      canister: { name: 'Jerrycan', desc: 'All weapons reload 8% faster' },
      scope: { name: 'Scope', desc: '+8% crit chance (crits deal double damage)' },
      spikes: { name: 'Spikes', desc: 'Mutants that touch you get hurt' },
      spring: { name: 'Spring', desc: 'Hits knock mutants 20% farther' },
      notes: { name: 'Notebook', desc: '+8% XP' },
      leech: { name: 'Leech', desc: '+4% chance to restore 2 health per kill' },
      thermos: { name: 'Thermos', desc: 'Slows, burns and puddles last 15% longer' },
    },
    evolutions: {
      mace: { name: 'Seismic Hammer', desc: 'Every hit sends a shockwave and stuns' },
      potion: { name: 'Acid Rain', desc: '+2 jars, puddles 1.5× bigger and meaner' },
      bow: { name: 'Rapid Fire', desc: 'Fires twice as often, +2 bolts, bolts go through everyone' },
      staff: { name: 'Ball Lightning', desc: 'Twice the jumps, 60% stronger charge' },
      runes: { name: 'Buzzsaw', desc: '+2 saws, wider circle, 60% more damage' },
      sickle: { name: 'Homecomer', desc: '+2 boomerangs, 1.5× damage' },
      bell: { name: 'Sonic Boom', desc: 'Double damage, stuns, heals you 5 per wave' },
      flamer: { name: 'Napalm', desc: 'Jet twice as long, +40% damage, leaves burning puddles' },
      mines: { name: 'Minefield', desc: '+3 mines at once, wider blast, +25% damage, stuns' },
      nailer: { name: 'Nailstorm', desc: 'Nails fly every way and go right through' },
      drone: { name: 'Squadron', desc: 'Three quadcopters instead of one, hitting harder' },
      hook: { name: 'Reaper', desc: 'Three hooks at once, each hit may heal' },
      cryo: { name: 'Permafrost', desc: 'Two ice charges at once, bigger blast, longer freeze' },
      revolver: { name: 'Six-Shooter', desc: 'Hits three enemies at once, bullets ricochet, +50% damage' },
    },
    pickups: {
      heal: { name: 'Medkit', tag: 'Medkit', desc: '+40 health' },
      speed: { name: 'Adrenaline', tag: 'Adrenaline', desc: '8 seconds: faster running and attacks' },
      rage: { name: 'Combat Stim', tag: 'Stim', desc: '8 seconds: +50% damage' },
      magnet: { name: 'Magnet Mine', tag: 'Magnet', desc: 'All shards on the map fly to you' },
      bomb: { name: 'Pipe Bomb', tag: 'Bomb', desc: 'Goes off on pickup and hits every mutant on screen' },
    },
    maps: {
      suburb: { name: 'Rusty Suburb', desc: 'Asphalt, ruins, rusted cars', bossName: 'Cyclops' },
      swamp: { name: 'Acid Marsh', desc: 'Water slows you a bit, light fog, toads and drowners', bossName: 'Brood Mother', unlock: 'Beat the Cyclops in the Rusty Suburb' },
      metro: { name: 'Dark Subway', desc: 'Darkness, a ghost train and whatever lives in the tunnels', bossName: 'The Driver', unlock: 'Beat the Chief Mechanic in the Dead Factory' },
      port: { name: 'Frozen Port', desc: 'Ice is slippery and the cold builds up. Warm yourself at burning barrels', bossName: 'Ice Captain', unlock: 'Beat the Driver in the Dark Subway' },
      night: { name: 'Blackout', desc: 'A city without power. Start three generators to draw out its master', bossName: 'Dispatcher', unlock: 'Beat the Ice Captain in the Frozen Port' },
      park: { name: 'Abandoned Funfair', desc: 'Pull a lever and the ride mows down everyone under it', bossName: 'Park Director', unlock: 'Beat the Dispatcher in Blackout' },
      factory: { name: 'Dead Factory', desc: 'Conveyors, presses and barrels just waiting for an excuse', bossName: 'Chief Mechanic', unlock: 'Beat the Brood Mother in the Acid Marsh' },
    },
    elitePerks: { fire: 'radioactive', fast: 'rabid', tough: 'armored' },
    meta: {
      hp: { name: 'Armor', desc: '+8 health' }, dmg: { name: 'Strength', desc: '+5% damage' }, spd: { name: 'Speed', desc: '+3% running speed' },
      mag: { name: 'Magnet', desc: '+12% pickup radius' }, luck: { name: 'Luck', desc: '+25% chance of potions, finds and rare cards' },
      xp: { name: 'Experience', desc: '+5% experience' }, reroll: { name: 'Reroll', desc: '+1 card reroll per run' }, revive: { name: 'Second Chance', desc: 'One revive per run' },
    },
    rarity: { leg: 'Legendary', rare: 'Rare' },
    achievements: {
      nightmare: { name: 'Nightmare Over', how: 'Win on Nightmare' },
      untouched: { name: 'Untouchable', how: 'Go 3 minutes without taking damage' },
      edge: { name: 'By a Thread', how: 'Finish a boss with less than 10% health' },
      nomeds: { name: 'No Pills', how: 'Beat a boss without picking up a single medkit' },
      blast: { name: 'Demolisher', how: 'Dead Factory: 10 mutants with one barrel blast' },
      supply: { name: 'Well Supplied', how: 'Rusty Suburb: 5 supply drops in one run' },
      electric: { name: 'Electrician', how: 'Blackout: start all three generators within 4 minutes' },
      hot: { name: 'Hot Blooded', how: 'Win in the Frozen Port without ever freezing' },
    },
    contracts: {
      kills: n => `Take down ${n} mutants in one run`, time: n => `Last ${n / 60} min`, lvl: n => `Reach level ${n}`,
      evo: n => n > 1 ? `Build ${n} superweapons in one run` : 'Build any superweapon', boss: () => 'Take down a boss', hero: (n, h) => `Last ${n / 60} min as ${h}`,
    },
  };

  // интерфейс: точные строки
  const UI = {
    'Пять чудиков, куча самодельного железа и очень много мутантов.': 'Five oddballs, a pile of homemade hardware and way too many mutants.',
    'героев': 'heroes', 'видов оружия': 'weapons', 'суперорудий': 'superweapons', 'карты': 'maps', 'карт': 'maps',
    'Смазываем петли…': 'Oiling the hinges…', 'Готово': 'Ready', 'Погнали': 'Let’s go',
    'Веди пальцем — герой пойдёт следом. На компьютере — WASD': 'Drag your finger and the hero follows. On a computer — WASD',
    'Куда идём': 'Where to', 'Выходим': 'Head out', 'Мастерская': 'Workshop', 'Заказы': 'Jobs', 'Рецепты': 'Recipes', 'Журнал': 'Log', 'Настройки': 'Settings',
    'Достижения': 'Awards',
    'Дёрни рубильник — аттракцион заработает': 'Pull a lever to start the ride', 'Стой у рубильника': 'Stand by the lever', 'Директор запускает аттракцион!': 'The Director starts a ride!',
    'Аттракционы встали. Пока никто не дёрнул рубильник.': 'The rides stopped. Until someone pulls a lever.',
    'Местные платят гайками. Сделаешь за одну вылазку — заплатят сами, а на место старого заказа повесят новый, позаковыристее.': 'Locals pay in nuts. Finish a job in one run and you get paid; a trickier one takes its place.',
    'По героям': 'By hero', 'По картам': 'By map', 'Звук': 'Sound', 'Графика': 'Graphics', 'Язык': 'Language', 'Сохранение': 'Saving',
    'Всё сохраняется само. Этот код — запаска: с ним прогресс переедет в другой браузер или телефон.': 'Everything saves by itself. This code is a spare: it moves your progress to another browser or phone.',
    'Скопировать запаску': 'Copy spare code', 'Вернуть прогресс': 'Restore progress', 'Вставь сюда код из запаски': 'Paste your spare code here',
    'Другие карточки': 'Other cards', 'Мимо, +5 гаек': 'Pass, +5 nuts', 'Беру': 'Take it', 'ПОЕЗД!': 'TRAIN!', 'Машинист зовёт теней': 'The Driver calls the shades', 'Машинист пустил все составы': 'The Driver sends every train', 'Открыта новая карта: Тёмная подземка': 'New map unlocked: Dark Subway', 'Завод встал. Внизу, в подземке, что-то гудит.': 'The factory is down. Something hums in the subway below.', 'Последний состав ушёл. Пока что.': 'The last train is gone. For now.', 'Перекур': 'Smoke break', 'Обратно в драку': 'Back to the fight',
    'Отступить': 'Retreat', 'Что купил здесь — остаётся с тобой насовсем': 'What you buy here stays with you for good', 'Разобрать всё и вернуть гайки': 'Scrap it all and get the nuts back',
    'Доведи оружие до 8-го уровня, добавь к нему пару из снаряжения и вскрой ящик элитного мутанта': 'Get a weapon to level 8, add its matching gear and crack open an elite mutant’s crate',
    'Реванш': 'Rematch', 'В лагерь': 'Back to camp', 'Добить остальных': 'Finish the rest', 'Заново': 'Start over',
    'Новый рекорд': 'New record', 'Его дожали': 'They got him', 'Её дожали': 'They got her',
    'Время': 'Time', 'Повержено': 'Kills', 'Уровень': 'Level', 'Гайки в копилку': 'Nuts banked',
    'Здоровье': 'Health', 'Скорость': 'Speed', 'Оружие': 'Weapon', 'Талант': 'Talent', 'Ульта': 'Ultimate', 'Случайное': 'Random', 'Каждый забег — новое оружие': 'A new weapon every run',
    'Собрал!': 'Built it!', 'Что внутри': 'What’s inside', 'Улучшение 1 из 2': 'Upgrade 1 of 2', 'Улучшение 2 из 2': 'Upgrade 2 of 2', 'Выбери суперорудие': 'Pick a super weapon', 'Максимум': 'Maxed', 'Купить': 'Buy', 'Назад': 'Back', 'Гайки': 'Nuts',
    'Всё собрано': 'All collected', 'Горсть гаек': 'Handful of nuts', 'Полное исцеление': 'Full heal', 'Живая вода': 'Living water',
    'Второй шанс': 'Second chance', 'Выгодная сделка: вдвойне': 'Good deal: doubled', 'Механик врубил прессы': 'The Mechanic fired up the presses',
    'Механик сорвался: тревога до конца': 'The Mechanic snapped: alarm till the end', 'Тревога! Мутанты рвутся быстрее': 'Alarm! Mutants are rushing faster',
    'Холодно! Грейся у горящих бочек': 'It’s freezing! Warm up at the burning barrels', 'Бочка погасла. Ищи следующую': 'The barrel burned out. Find another', 'Капитан задувает огонь!': 'The Captain is blowing out the fire!',
    'Темно! Найди и запусти три генератора': 'Dark! Find and start three generators', 'Стой рядом, чтобы запустить': 'Stand close to start it', 'Диспетчер гасит свет!': 'The Dispatcher is killing the lights!', 'Открыта новая карта: Блэкаут': 'New map unlocked: Blackout', 'Свет вернулся. Надолго ли.': 'The lights are back. For how long?', 'Улучшения': 'Upgrades', 'Мастерство': 'Mastery', 'Внешний вид': 'Looks', 'Куплено': 'Owned', 'После предыдущей': 'Buy the previous one', 'Снять': 'Take off', 'Надеть': 'Put on', 'Костюм': 'Suit', 'След при беге': 'Running trail', 'Эффект убийства': 'Kill effect', 'Трещины': 'Cracks', 'Землетряс оставляет горящие трещины': 'Quake leaves burning cracks', 'Второй толчок': 'Aftershock', 'Через мгновение после удара идёт вторая волна': 'A second wave follows the hit', 'Каменная шкура': 'Stone hide', 'Броня таланта +5 и включается при здоровье ниже 70%': 'Talent armor +5, active below 70% health', 'Шлейф': 'Drifting cloud', 'Токсичное облако движется за героем': 'The toxic cloud follows you', 'Едкий состав': 'Corrosive mix', 'Враги в кислоте получают +30% урона вместо +15%': 'Enemies in acid take +30% damage instead of +15%', 'Взрыв облака': 'Cloud burst', 'Когда облако рассеивается, оно взрывается': 'The cloud explodes when it fades', 'Большой рой': 'Big swarm', 'Дронов пять вместо трёх': 'Five drones instead of three', 'Запас заряда': 'Extra charge', 'Дроны летают 12 секунд вместо 8': 'Drones fly for 12 seconds instead of 8', 'Смертельный выстрел': 'Deadly shot', 'Первый удар по врагу бьёт втрое, а не вдвое': 'The first hit deals triple damage, not double', 'Гроза': 'Thunderstorm', 'Двадцать разрядов вместо двенадцати': 'Twenty strikes instead of twelve', 'Паралич': 'Paralysis', 'Разряды оглушают на полторы секунды вместо половины': 'Strikes stun for 1.5 s instead of 0.5', 'Быстрая зарядка': 'Fast charge', 'Перегрузка готова на 30% раньше': 'Overload recharges 30% faster', 'Долгая приманка': 'Long lure', 'Мутанты грызутся 8 секунд вместо 5': 'Mutants fight each other for 8 seconds instead of 5', 'Проценты': 'Interest', 'С одурманенных мутантов падают гайки': 'Charmed mutants drop nuts', 'Жирная сделка': 'Fat deal', 'Двойное улучшение в 15% случаев вместо 10%': 'Double upgrade 15% of the time instead of 10%', 'Золотой костюм': 'Golden suit', 'Ледяной костюм': 'Ice suit', 'Ядовитый костюм': 'Toxic suit', 'Багровый костюм': 'Crimson suit', 'Огненный след': 'Fire trail', 'Снежный след': 'Snow trail', 'Кислотный след': 'Acid trail', 'Конфетти': 'Confetti', 'Искры тока': 'Sparks', 'Звон монет': 'Coins', 'Только красота: урон и здоровье не меняются. Надетое действует на всех героев в забеге, портреты остаются прежними': 'Looks only: damage and health stay the same. What you wear applies to every hero in a run; portraits do not change', 'обычный': 'default', 'в костюме': 'with suit', 'Весь герой становится золотым, вместе с оружием': 'The whole hero turns golden, weapon included', 'Весь герой в холодных голубых тонах': 'The whole hero in cold blue tones', 'Весь герой в ядовито-зелёных тонах': 'The whole hero in toxic green tones', 'Весь герой в тёмно-красных тонах': 'The whole hero in dark red tones', 'Пока бежишь, за героем тянутся огненные искры': 'Fiery sparks trail behind you as you run', 'Пока бежишь, за героем кружат снежинки': 'Snowflakes swirl behind you as you run', 'Пока бежишь, за героем остаются кислотные брызги': 'Acid splashes trail behind you as you run', 'Убитые мутанты взрываются разноцветным конфетти': 'Killed mutants burst into confetti', 'Убитые мутанты искрят голубым током': 'Killed mutants crackle with blue sparks', 'Из убитых мутантов летят золотые блёстки. Гаек это не добавляет': 'Golden glitter flies out of killed mutants. It gives no extra nuts', 'Костюмы героев': 'Hero costumes', 'Только красота: урон и здоровье не меняются. Костюм меняет героя в забеге и его портрет': 'Looks only: damage and health stay the same. The costume changes the hero in a run and on the portrait', 'Пират-торговец': 'Pirate trader', 'Треуголка с пером, алый камзол и повязка на глазу': 'Feathered tricorn, crimson coat and an eyepatch', 'Рыцарь из металлолома': 'Scrap knight', 'Рогатый шлем, латы из кусков машин и синяя накидка': 'Horned helm, car-part armor and a blue tabard', 'Чумной доктор': 'Plague doctor', 'Шляпа, клювастая маска и чёрный плащ с лиловой подкладкой': 'Hat, beaked mask and a black coat with purple lining', 'Ниндзя пустошей': 'Wasteland ninja', 'Тёмный капюшон, алый шарф и клинок за спиной': 'Dark hood, red scarf and a blade on her back', 'Космонавт': 'Cosmonaut', 'Залатанный оранжевый скафандр и железные перчатки': 'Patched orange spacesuit and iron gauntlets', 'Свет вернулся в город!': 'Power is back!', 'Стандартный': 'Standard', 'Надет': 'Worn', 'Надеть стандартный': 'Wear standard', 'Обычный вид героя': 'The usual look', 'Купить за': 'Buy for', 'ЗАМЕРЗАЕШЬ!': 'FREEZING!', 'Холодно': 'Cold', 'Открыта новая карта: Мёрзлый порт': 'New map unlocked: Frozen Port', 'Порт оттаял. Хотя бы на сегодня.': 'The port has thawed. For today, at least.',
    'Обходчики ставят капканы. Не наступай': 'Linemen set traps. Watch your step',
    'Обычная': 'Normal', 'Жёсткая': 'Hard', 'Кошмар': 'Nightmare', 'Обычная · победа откроет «Жёсткую»': 'Normal · win to unlock Hard',
    'Сложность: Обычная ⇄': 'Difficulty: Normal ⇄', 'Сложность: Жёсткая ⇄': 'Difficulty: Hard ⇄', 'Сложность: Кошмар ⇄': 'Difficulty: Nightmare ⇄',
    'Открыта сложность: Жёсткая': 'Hard difficulty unlocked', 'Открыта сложность: Кошмар': 'Nightmare difficulty unlocked',
    '+5 гаек, без обид': '+5 nuts, no hard feelings', 'Пригород затих. Ненадолго.': 'The suburb went quiet. Not for long.',
    'Топи успокоились. Завод тебя заждался.': 'The marsh has settled. The factory awaits.', 'Завод встал. До утренней смены.': 'The factory stopped. Until the morning shift.',
    'Сохранено в облаке': 'Saved to the cloud', 'Сохраняю…': 'Saving…', 'Сохранено на этом устройстве': 'Saved on this device',
    'Код скопирован. Сохрани его где-нибудь.': 'Code copied. Keep it somewhere safe.', 'Скопируй код из поля вручную.': 'Copy the code from the field manually.',
    'Код не подошёл. Проверь, что он вставлен целиком.': 'That code didn’t work. Check you pasted all of it.', 'Прогресс восстановлен.': 'Progress restored.',
    'Собрано': 'Built', 'вкл': 'on', 'выкл': 'off', 'высокая': 'high', 'экономная': 'saver', 'Звук: вкл': 'Sound: on', 'Звук: выкл': 'Sound: off',
    'Графика: высокая': 'Graphics: high', 'Графика: экономная': 'Graphics: saver', 'Рецепты суперорудий': 'Superweapon recipes', 'Рецепт': 'Recipe',
    'вылазок': 'runs', 'боссов': 'bosses', 'рекорд': 'best', 'Новое оружие': 'New weapon', 'Новое снаряжение': 'New gear',
    'Чертежи выпадают из ящиков элиты и с боссов': 'Blueprints drop from elite crates and bosses', 'Теперь это оружие будет попадаться в вылазках': 'This weapon can now show up in your runs',
    'уязвим': 'weak', 'стойкий': 'resists', 'иммунитет': 'immune', 'Перекур ': 'Smoke break',
    'Музыка': 'Music', 'Музыка: вкл': 'Music: on', 'Музыка: выкл': 'Music: off',
    'Ящик снабжения! Успей забрать': 'Supply drop! Grab it in time', 'Припасы твои': 'The supplies are yours', 'Припасы растащили мародёры': 'Marauders looted the supplies',
    'Толпа': 'Crowd', 'Мутантов в стаях вдвое больше': 'Packs are twice as big', 'Гаек за подбор вдвое больше': 'Every nut counts double',
    'Хрупкий, но злой': 'Fragile but Mean', 'Здоровья вдвое меньше': 'Half health', 'Бьёшь в полтора раза сильнее': 'You hit half again as hard',
    'Большие мутанты': 'Big Mutants', 'Огромные мутанты приходят втрое чаще': 'Huge mutants come three times as often', 'С каждого падает ящик с улучшениями': 'Each one drops an upgrade crate',
    'Быстрые мутанты': 'Fast Mutants', 'Мутанты бегают на четверть быстрее': 'Mutants run 25% faster', 'Уровни растут в полтора раза быстрее': 'You level up 50% faster',
    'Без аптечек': 'No Medkits', 'Аптечки не выпадают': 'No medkits drop', 'Оружие бьёт чаще': 'Your weapons attack faster',
    'Цель: положить как можно больше мутантов': 'Goal: take down as many mutants as you can',
    'Таблица': 'Ranks', 'Таблица дня': 'Daily ranks', 'Твой ник в таблице': 'Your name on the board', 'Сохранить': 'Save', 'Загружаю…': 'Loading…',
    'Звание': 'Title', 'Без звания': 'No title', 'Как получить другие звания': 'How to earn more titles', 'Старый рекорд в таблицу не засчитан. Сыграй ещё забег при связи': 'Your old record can’t be ranked. Play another run while online', 'Чистильщик': 'Cleaner', 'Кузнец': 'Smith', 'Мясорубка': 'Meat Grinder', 'Гроза Циклопа': 'Cyclops Bane', 'Болотный волк': 'Swamp Wolf', 'Мастер цеха': 'Foreman', 'Легенда пустошей': 'Wasteland Legend', 'Положить 1000 мутантов за все забеги': 'Take down 1000 mutants across all runs', 'Собрать суперорудие': 'Build a super weapon', 'Положить 500 мутантов за один забег': 'Take down 500 mutants in one run', 'Победить босса Ржавого пригорода': 'Beat the Rusty Suburb boss', 'Победить босса Кислотных топей': 'Beat the Acid Swamp boss', 'Победить босса Мёртвого завода': 'Beat the Dead Factory boss', 'Победить босса Тёмной подземки': 'Beat the Dark Subway boss', 'Ник сохранён. Сыграй забег дня, и твой результат появится здесь': 'Name saved. Play the daily run and your score will show up here', 'Впиши ник и сыграй забег дня, чтобы попасть в таблицу': 'Enter a name and play the daily run to get on the board', 'Впиши ник, и твой результат появится в таблице': 'Enter a name and your score will appear on the board', 'Этот ник не подходит, придумай другой': 'That name won’t do, pick another',
    'Таблица не отвечает. Твой рекорд сохранён, отправим позже': 'The board is not responding. Your best is saved and will be sent later', 'Ник: от 2 до 16 букв и цифр': 'Name: 2 to 16 letters or digits', 'Этот результат не прошёл проверку и в таблицу не засчитан': 'This result failed the check and was not added to the board',
    'Поделиться результатом': 'Share result', 'Скопировано. Вставь в любой чат': 'Copied. Paste it into any chat',
    'Веди пальцем по экрану, чтобы ходить': 'Drag your finger to walk', 'Ходи стрелками, WASD или мышью': 'Move with arrows, WASD or the mouse',
    'Оружие бьёт само. Не давай себя окружить': 'Weapons fire on their own. Don’t get surrounded', 'Собирай кристаллы: за уровень дают новое умение': 'Pick up crystals: each level gives a new skill',
    'Ульта снизу сработает сама, когда зарядится': 'Your ultimate fires by itself once charged',
    'Вперёд': 'Next', 'Эта карта пока закрыта': 'This map is still locked',
    'есть': 'got it', 'нет': 'none', 'Пара к твоему!': 'Pairs with yours!', 'Суперорудие: прокачай оружие до 8, возьми его пару и подбери ящик с большого мутанта': 'Super weapon: get a weapon to 8, take its pair, then grab a big mutant’s crate',
    'Бери новое оружие, когда растёт уровень: всего до четырёх': 'Take new weapons when you level up: four at most', 'В этом забеге только эти пары: в следующем будут другие': 'Only these pairs this run: the next one brings others', 'В каждом забеге свои шесть пар из этого списка': 'Every run draws six pairs from this list', 'Прокачай оружие до 8 и возьми его пару из этого списка': 'Get a weapon to 8 and take its pair from this list',
    'Победи большого мутанта и подбери ящик: оружие станет суперорудием': 'Beat a big mutant and grab the crate: the weapon becomes a super weapon', 'Прокачивай оружие и бери его пару: получится суперорудие': 'Upgrade a weapon and take its pair to make a super weapon',
    'Таблицы': 'Ranks', 'По картам': 'By map', 'Забег дня': 'Daily run', 'Таблица карты': 'Map ranks', 'Мутанты за один обычный забег, лучший результат за всё время': 'Mutants in one normal run, all-time best',
    'Сыграй на этой карте, и твой результат появится здесь': 'Play this map and your score will show up here', 'Впиши ник и сыграй на этой карте, чтобы попасть в таблицу': 'Enter a name and play this map to get on the board',
    'Вылазок': 'Runs', 'Боссов повержено': 'Bosses beaten', 'Мутантов': 'Mutants', 'Время в бою': 'Time in battle', 'Лучшее время': 'Best time',
    'Больше всего за вылазку': 'Most kills in a run', 'Лучший уровень': 'Best level', 'Суперорудий собрано': 'Superweapons built', 'Гаек заработано': 'Nuts earned', 'Гаек в копилке': 'Nuts banked',
  };
  const KN = { 'дробящее': 'blunt', 'режущее': 'cutting', 'колющее': 'piercing', 'огонь': 'fire', 'кислота': 'acid', 'ток': 'shock', 'взрыв': 'blast', 'холод': 'cold' };
  const kn = s => s.split(', ').map(x => KN[x] || x).join(', ');
  // шаблоны со вставками
  const PAT = [
    [/^Сеть остывает: (\d+) с$/, m => `Grid cooling: ${m[1]} s`], [/^Генератор запущен: (\d) из 3$/, m => `Generator running: ${m[1]} of 3`],
    [/^Новое звание: (.+)$/, m => `New title: ${tr(m[1])}`],
    [/^Достижение: (.+)$/, m => `Achievement: ${m[1]}`],
    [/^Получено: (\d+) из (\d+)$/, m => `Earned: ${m[1]} of ${m[2]}`],
    [/^Уровень (\d+)$/, m => `Level ${m[1]}`],
    [/^Забег дня: (.+)$/, m => `Daily run: ${tr(m[1])}`],
    [/^Сегодня: (\d+)$/, m => `Today: ${m[1]}`],
    [/^(\d+) с$/, m => `${m[1]} s`],
    [/^Карта (\d+) из (\d+)$/, m => `Map ${m[1]} of ${m[2]}`],
    [/^Вчера первое место: (.+), мутантов: (\d+)$/, m => `Yesterday’s winner: ${m[1]}, mutants: ${m[2]}`],
    [/^Вчера твоё место: (\d+) из (\d+)$/, m => `Your place yesterday: ${m[1]} of ${m[2]}`],
    [/^([−+]) (.+)$/, m => m[1] + ' ' + (UI[m[2]] || m[2])],
    [/^Твоё место: (\d+) из (\d+)$/, m => `Your place: ${m[1]} of ${m[2]}`],
    [/^Оружие (\d+) из (\d+) · снаряжение (\d+) из (\d+)$/, m => `Weapons ${m[1]}/${m[2]} · gear ${m[3]}/${m[4]}`],
    [/^Другие карточки \((\d+)\)$/, m => `Other cards (${m[1]})`],
    [/^Ур\. (\d+) из (\d+)(.*)$/, m => `Lv ${m[1]} of ${m[2]}` + tr(m[3])],
    [/^ · (.+)$/, m => ' · ' + kn(m[1])],
    [/^(Новое оружие) · (.+)$/, m => `New weapon · ${kn(m[2])}`],
    [/^(.+): сразу до ур\. (\d+)(.*)$/, m => `${tr(m[1])}: straight to lv ${m[2]}` + tr(m[3])],
    [/^Для суперорудия: (.+)$/, m => `Superweapon: ${m[1]}`],
    [/^Суперорудие: \+ (.+)$/, m => `Superweapon: + ${m[1]}`],
    [/^Суперорудие: (.+)$/, m => `Superweapon: ${m[1]}`],
    [/^Чертёж: (.+)$/, m => `Blueprint: ${m[1]}`],
    [/^Нужен чертёж: (.+)$/, m => `Blueprint needed: ${m[1]}`],
    [/^(.+) 8 ур\. \+ (.+)$/, m => `${m[1]} lv 8 + ${m[2]}`],
    [/^(.+) (\d)\/8 · (.+) (есть|нет)$/, m => `${m[1]} ${m[2]}/8 · ${m[3]} ${m[4] === 'есть' ? '✓' : '✗'}`],
    [/^Готово — вскрой ящик элиты$/, () => 'Ready — open an elite crate'],
    [/^(.+) готов — вскрой ящик элиты$/, m => `${m[1]} ready — open an elite crate`],
    [/^Уровень (\d+)\. Брать нечего — держи 25 гаек$/, m => `Level ${m[1]}. Nothing left to take — have 25 nuts`],
    [/^Угроза (\d+)\. Мутанты звереют$/, m => `Threat ${m[1]}. Mutants are getting angrier`],
    [/^(.+) карточка: \+(\d) уровня$/, m => `${tr(m[1])} card: +${m[2]} levels`],
    [/^(.+) в ярости$/, m => `${m[1]} is enraged`],
    [/^(.+) вернулся — сильнее$/, m => `${m[1]} is back — stronger`],
    [/^(.+) вышел на охоту$/, m => `${m[1]} is on the hunt`],
    [/^(.+) поднимается из топи$/, m => `${m[1]} rises from the marsh`],
    [/^(.+) мутант$/, m => `${m[1].charAt(0).toUpperCase() + m[1].slice(1)} mutant`],
    [/^(.+) повержена?$/, m => `${m[1]} defeated`],
    [/^Открыта новая карта: (.+)$/, m => `New map unlocked: ${m[1]}`],
    [/^Точно\? Получишь (\d+) гаек$/, m => `Sure? You’ll get ${m[1]} nuts`],
    [/^\+(\d+) гаек$/, m => `+${m[1]} nuts`],
    [/^(.+) — уровень (\d+)$/, m => `${m[1]} — level ${m[2]}`],
    [/^Рекорд (.+) · вылазок (\d+)(?: · боссов (\d+))?$/, m => `Best ${m[1]} · runs ${m[2]}` + (m[3] ? ` · bosses ${m[3]}` : '')],
    [/^(.+) · боятся: (.+?)(?: · плевать на: (.+))?$/, m => `${m[1]} · weak to: ${kn(m[2])}` + (m[3] ? ` · shrug off: ${kn(m[3])}` : '')],
    [/^(.+) · плевать на: (.+)$/, m => `${m[1]} · shrug off: ${kn(m[2])}`],
    [/^Контракт выполнен: (.+) — \+(\d+) гаек$/, m => `Job done: ${m[1]} — +${m[2]} nuts`],
    [/^Сбой: (.+)\. Обнови страницу$/, m => `Error: ${m[1]}. Reload the page`],
    [/^(\d+) мин$/, m => `${m[1]} min`], [/^(\d+) ч (\d+) мин$/, m => `${m[1]} h ${m[2]} min`],
    [/^(\d+) м$/, m => `${m[1]} m`],
  ];
  function tr(s) {
    if (I.lang !== 'en' || !s) return s;
    const t = s.trim(); if (!t || !/[А-Яа-яЁё]/.test(t)) return s;
    if (UI[t] !== undefined) return s.replace(t, UI[t]);
    for (const [re, f] of PAT) { const m = t.match(re); if (m) return s.replace(t, f(m)); }
    return s;
  }
  // снимок русских данных, чтобы вернуться обратно
  let RU = null;
  function snapshot() {
    const pick = (o, keys) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Object.fromEntries(keys.filter(x => x in v).map(x => [x, v[x]]))]));
    RU = {
      heroes: pick(DATA.heroes, ['name', 'title', 'role', 'giftName', 'giftDesc', 'ultName', 'ultDesc', 'lore']),
      weapons: pick(DATA.weapons, ['name', 'base', 'up']), passives: pick(DATA.passives, ['name', 'desc']),
      evolutions: pick(DATA.evolutions, ['name', 'desc']), pickups: pick(DATA.pickups, ['name', 'tag', 'desc']),
      maps: pick(DATA.maps, ['name', 'desc', 'bossName', 'unlock']),
      elitePerks: Object.fromEntries(DATA.elitePerks.map(p => [p.id, p.name])),
      meta: Object.fromEntries(DATA.meta.map(m => [m.id, { name: m.name, desc: m.desc }])),
      rarity: Object.fromEntries(DATA.rarity.map(r => [r.id, r.name])),
      contracts: Object.fromEntries(DATA.contracts.map(c => [c.t, c.text])),
      achievements: Object.fromEntries(DATA.achievements.map(a => [a.id, { name: a.name, how: a.how }])),
    };
  }
  function setData(src) {
    for (const sec of ['heroes', 'weapons', 'passives', 'evolutions', 'pickups', 'maps']) for (const id in src[sec]) Object.assign(DATA[sec][id], src[sec][id]);
    for (const p of DATA.elitePerks) p.name = src.elitePerks[p.id];
    for (const m of DATA.meta) Object.assign(m, src.meta[m.id]);
    for (const r of DATA.rarity) r.name = src.rarity[r.id];
    for (const c of DATA.contracts) c.text = src.contracts[c.t];
    for (const a of DATA.achievements) Object.assign(a, src.achievements[a.id]);
  }
  // перевод DOM: текстовые узлы и подписи
  function walk(root) {
    if (I.lang !== 'en') return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) { const v = tr(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; }
    if (root.querySelectorAll) for (const el of root.querySelectorAll('[placeholder],[aria-label],[title]')) for (const a of ['placeholder', 'aria-label', 'title']) { const v = el.getAttribute(a); if (v) { const t = tr(v); if (t !== v) el.setAttribute(a, t); } }
  }
  let obs = null;
  const I = {
    lang: 'ru', tr,
    init() {
      snapshot();
      let l = (SAVE.data && SAVE.data.lang) || window.PLATFORM_LANG || ((navigator.language || 'ru').toLowerCase().startsWith('ru') ? 'ru' : 'en');
      this.set(l, true);
    },
    set(l, first) {
      this.lang = l; document.documentElement.lang = l;
      setData(l === 'en' ? EN_DATA : RU);
      if (!first) SAVE.commit({ lang: l });
      if (l === 'en') {
        walk(document.body);
        if (!obs) { obs = new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') { const v = tr(m.target.nodeValue); if (v !== m.target.nodeValue) m.target.nodeValue = v; } else for (const n of m.addedNodes) n.nodeType === 3 ? (n.nodeValue = tr(n.nodeValue)) : n.nodeType === 1 && walk(n); } }); obs.observe(document.body, { childList: true, subtree: true, characterData: true }); }
      } else if (!first) { location.reload(); }
    },
  };
  return I;
})();
