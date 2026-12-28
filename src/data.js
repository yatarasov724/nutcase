// Баланс и описания Nutcase. Всё, что хочется крутить, — здесь.
const DATA = {
  // видна мелко на заставке: по ней понятно, не открылась ли у игрока старая копия. Менять при каждой выкладке
  version: '26.12.28.2',

  heroes: {
    bulldozer: { name: 'Бульдозер', title: 'Громила', role: 'Танк', hp: 140, spd: 158, weapon: 'mace', fem: false,
                 gift: 'stone', giftName: 'Толстая шкура', giftDesc: 'Когда здоровья меньше половины, броня +3',
                 ult: 'slam', ultName: 'Землетряс', ultDesc: 'Удар кувалдой о землю подбрасывает и оглушает всех вокруг', ultCd: 22,
                 lore: 'Сварил себе броню из кузова грузовика. Говорит мало.' },
    acid:      { name: 'Кислота', title: 'Химик', role: 'Контроль', hp: 100, spd: 150, weapon: 'potion', fem: true,
                 gift: 'eye', giftName: 'Разъедание', giftDesc: 'Враги в кислотных лужах получают +15% урона',
                 ult: 'mire', ultName: 'Токсичное облако', ultDesc: 'Ядовитое облако вокруг замедляет и разъедает всех внутри', ultCd: 24,
                 lore: 'Варит в противогазе то, от чего мутанты плавятся.' },
    soyka:     { name: 'Сойка', title: 'Разведчица', role: 'Ловкость', hp: 85, spd: 186, weapon: 'bow', fem: true,
                 gift: 'instinct', giftName: 'Глаз снайпера', giftDesc: 'Первый выстрел по каждому врагу — всегда крит',
                 ult: 'wolves', ultName: 'Рой дронов', ultDesc: 'Три боевых дрона охотятся 8 секунд', ultCd: 20,
                 lore: 'Знает каждую крышу в округе. Стреляет раньше, чем её заметят.' },
    tesla:     { name: 'Тесла', title: 'Инженер', role: 'Энергия', hp: 95, spd: 146, weapon: 'staff', fem: false,
                 gift: 'wisdom', giftName: 'Старая школа', giftDesc: '+25% к получаемому опыту',
                 ult: 'storm', ultName: 'Перегрузка', ultDesc: 'Дюжина разрядов бьёт по мутантам на экране', ultCd: 26,
                 lore: 'Собрал катушку из трансформатора подстанции. Она ещё работает.' },
    baryga:    { name: 'Барыга', title: 'Торговец', role: 'Хаос', hp: 90, spd: 158, weapon: 'revolver', fem: false,
                 gift: 'luck', giftName: 'Выгодная сделка', giftDesc: 'Иногда улучшение достаётся дважды (10%)',
                 ult: 'balagan', ultName: 'Приманка', ultDesc: 'Мутанты 5 секунд грызут друг друга', ultCd: 24,
                 lore: 'Продаст что угодно кому угодно. Даже мутантам. Стартует с револьвером и случайным вторым оружием.' },
  },
  heroR: 14,
  currency: 'гайки',

  weapons: {
    mace:   { name: 'Кувалда', base: 'Круговой удар вокруг героя', up: 'Сильнее, шире и чаще', max: 8 },
    runes:  { name: 'Пилы', base: 'Диски-пилы кружат вокруг', up: '+пила, быстрее вращение', max: 8 },
    sickle: { name: 'Бумеранг', locked: true, base: 'Летит и режет насквозь', up: 'Больше урон, +бумеранг каждые 3 уровня', max: 8 },
    bell:   { name: 'Сирена', locked: true, base: 'Звуковая волна отбрасывает врагов', up: 'Шире волна, сильнее удар', max: 8 },
    potion: { name: 'Кислота', base: 'Банка разбивается в едкую лужу', up: 'Больше луж, дольше действуют', max: 8 },
    bow:    { name: 'Арбалет', base: 'Болты в ближайшего врага насквозь', up: 'Чаще, больше болтов', max: 8 },
    revolver: { name: 'Револьвер', base: 'Меткий выстрел в ближайшего врага', up: 'Чаще и больнее, пули пробивают', max: 8 },
    staff:  { name: 'Разрядник', base: 'Молния скачет между врагами', up: '+прыжки, сильнее разряд', max: 8 },
    flamer: { name: 'Паяльная лампа', locked: true, base: 'Струя огня в ближайших, поджигает', up: 'Длиннее струя, жарче огонь', max: 8 },
    mines:  { name: 'Мины', locked: true, base: 'Оставляет мины позади, взрыв по области', up: '+мина, мощнее взрыв', max: 8 },
    nailer: { name: 'Гвоздомёт', base: 'Веер гвоздей по ходу бега, стоя целится сам', up: 'Чаще, больше гвоздей', max: 8 },
    drone:  { name: 'Квадрокоптер', base: 'Летает над тобой и стреляет сам', up: 'Чаще и больнее', max: 8 },
    hook:   { name: 'Крюк', base: 'Бьёт по линии и подтягивает мутантов', up: 'Длиннее цепь, сильнее удар', max: 8 },
    cryo:   { name: 'Криопушка', base: 'Ледяной заряд в гущу: вмораживает мутантов в лёд', up: 'Шире взрыв, дольше лёд', max: 8 },
  },

  passives: {
    shkura: { name: 'Бронепластины', desc: '+1 броня: каждый удар по тебе слабее', max: 5, apply: h => h.armor += 1 },
    obereg: { name: 'Аптечка', desc: '+20 к здоровью', max: 5, apply: h => { h.max += 20; h.hp += 20; } },
    boots:  { name: 'Беговые кроссовки', desc: '+10% скорости', max: 5, apply: h => h.spd *= 1.1 },
    klubok: { name: 'Магнит', desc: 'Осколки летят к тебе издалека', max: 5, apply: h => h.mag *= 1.4 },
    svecha: { name: 'Стимулятор', desc: '+12% урона', max: 5, apply: h => h.dmg += .12 },
    lunny:  { name: 'Усилитель', desc: '+10% площадь атак', max: 5, apply: h => h.area += .1 },
    voda:   { name: 'Нанобинты', desc: '+0.4 здоровья в секунду', max: 5, apply: h => h.regen += .4 },
    canister: { name: 'Канистра', desc: 'Всё оружие перезаряжается на 8% быстрее', max: 5, apply: h => h.cd *= .92 },
    scope:  { name: 'Оптика', desc: '+8% шанс критического удара (крит — двойной урон)', max: 5, apply: h => h.crit += .08 },
    spikes: { name: 'Шипы', desc: 'Мутант, задевший тебя, получает урон', max: 5, apply: h => h.thorns += 15 },
    spring: { name: 'Пружина', desc: 'Удары отбрасывают мутантов на 20% дальше', max: 5, apply: h => h.knock += .2 },
    notes:  { name: 'Блокнот', desc: '+8% опыта', max: 5, apply: h => h.xpm += .08 },
    leech:  { name: 'Пиявка', desc: '+4% шанс вернуть 2 здоровья за убитого мутанта', max: 5, apply: h => h.leech += .04 },
    thermos: { name: 'Термос', desc: 'Замедление, горение и лужи держатся на 15% дольше', max: 5, apply: h => h.dur += .15 },
  },

  // суперорудия: оружие на 8 уровне + нужное улучшение → вскрыть ящик элитного мутанта
  evolutions: {
    mace:   { needs: 'shkura', name: 'Сейсмомолот', desc: 'Каждый удар — ударная волна, враги оглушены' },
    potion: { needs: 'lunny', name: 'Кислотный дождь', desc: '+2 банки, лужи в полтора раза больше и злее' },
    bow:    { needs: 'boots', name: 'Скорострел', desc: 'Стреляет вдвое чаще, +2 болта, болты прошивают всех' },
    staff:  { needs: 'svecha', name: 'Шаровая молния', desc: 'Вдвое больше прыжков, разряд на 60% сильнее' },
    runes:  { needs: 'obereg', name: 'Циркулярка', desc: '+2 пилы, шире круг, урон на 60% выше' },
    sickle: { needs: 'klubok', name: 'Возвращенец', desc: '+2 бумеранга, урон в полтора раза выше' },
    bell:   { needs: 'voda', name: 'Звуковой удар', desc: 'Двойной урон, оглушает и лечит тебя на 5 за волну' },
    flamer: { needs: 'canister', name: 'Напалм', desc: 'Струя вдвое длиннее, урон +40%, огонь оставляет горящие лужи' },
    mines:  { needs: 'spikes', name: 'Минное поле', desc: '+3 мины за раз, взрыв шире, урон +25%, оглушает' },
    nailer: { needs: 'spring', name: 'Гвоздепад', desc: 'Гвозди летят во все стороны и прошивают насквозь' },
    drone:  { needs: 'notes', name: 'Эскадрилья', desc: 'Три квадрокоптера вместо одного, бьют сильнее' },
    hook:   { needs: 'leech', name: 'Жнец', desc: 'Три крюка разом, каждый удар может лечить' },
    cryo:   { needs: 'thermos', name: 'Вечная мерзлота', desc: 'Два ледяных заряда разом, взрыв шире, лёд держит дольше' },
    revolver: { needs: 'scope', name: 'Шестизарядник', desc: 'Стреляет сразу в трёх врагов, пули рикошетят, урон +50%' },
  },

  // зелья и находки: подбираются касанием
  pickups: {
    heal:   { name: 'Аптечка', tag: 'Аптечка', desc: '+40 здоровья', chance: .02, col: '#ff6a5a' , cd: 15 },
    speed:  { name: 'Адреналин', tag: 'Адреналин', desc: '8 секунд: быстрее бег и атаки', chance: .006, col: '#5fb8ff', buff: 8 , cd: 40 },
    rage:   { name: 'Боевой стим', tag: 'Стим', desc: '8 секунд: +50% урона', chance: .006, col: '#ff4a2a', buff: 8 , cd: 40 },
    magnet: { name: 'Магнитная мина', tag: 'Магнит', desc: 'Все осколки на карте летят к тебе', chance: .004, col: '#e8e2d0' , cd: 50 },
    bomb:   { name: 'Самодельная бомба', tag: 'Бомба', desc: 'Взрывается при подборе и бьёт всех мутантов на экране', chance: .003, col: '#ffb347' , cd: 70 },
  },

  enemies: {
    gul:      { r: 12, hp: 14, spd: 52, dmg: 9, xp: 1, col: '#d6ff6a', mods: { fire: 1.3 } },
    rat:      { r: 10, hp: 8, spd: 108, dmg: 7, xp: 1, col: '#ff4a3a', mods: { fire: 1.5, blunt: 1.3 } },
    marauder: { r: 12, hp: 30, spd: 76, dmg: 12, xp: 2, col: '#ff5a3a', heal: true, mods: { pierce: .6, acid: 1.5 } },
    slime:    { r: 22, hp: 95, spd: 34, dmg: 18, xp: 5, col: '#9dff4a', mud: true, mods: { blunt: .5, acid: .2, fire: 1.6 } },
    frost:    { r: 12, hp: 16, spd: 54, dmg: 9, xp: 1, col: '#9fd8ff', mods: { fire: 1.6, blunt: 1.2 } },
    docker:   { r: 13, hp: 32, spd: 74, dmg: 12, xp: 2, col: '#cfeaff', mods: { fire: 1.3, pierce: .7 } },
    walrus:   { r: 21, hp: 90, spd: 36, dmg: 17, xp: 5, col: '#d8b48a', mods: { blunt: .5, cut: 1.3, fire: 1.4 } },
    icerat:   { r: 10, hp: 9, spd: 108, dmg: 7, xp: 1, col: '#bfe8ff', mods: { fire: 1.7, blunt: 1.3 } },
    captain:  { r: 52, hp: 3200, spd: 50, dmg: 26, xp: 80, col: '#8fc8ff', boss: true, mods: { fire: 1.4, shock: 1.2, blunt: .8 } },
    lurker:   { r: 12, hp: 18, spd: 60, dmg: 10, xp: 1, col: '#ffe27a', mods: { fire: 1.3, blunt: 1.2 } },
    stalker:  { r: 12, hp: 28, spd: 100, dmg: 12, xp: 2, col: '#d8a0ff', mods: { cut: 1.4, blunt: .8 } },
    sparker:  { r: 20, hp: 100, spd: 40, dmg: 18, xp: 5, col: '#7ad8ff', mods: { shock: .2, pierce: 1.4, acid: 1.3 } },
    hound:    { r: 11, hp: 11, spd: 118, dmg: 8, xp: 1, col: '#ffcf7a', mods: { fire: 1.5, blunt: 1.2 } },
    dispatcher: { r: 54, hp: 3500, spd: 46, dmg: 28, xp: 90, col: '#ffe27a', boss: true, mods: { shock: .4, pierce: 1.3, acid: 1.2 } },
    cyclops:  { r: 46, hp: 3200, spd: 50, dmg: 26, xp: 80, col: '#ffcf3a', boss: true, mods: { pierce: 1.25, blunt: .8 } },
    toad:     { r: 14, hp: 22, spd: 62, dmg: 7, xp: 2, col: '#d6ff3a', ranged: true, mods: { shock: 1.6, acid: .2 } },
    leech:    { r: 10, hp: 8, spd: 105, dmg: 4, xp: 1, col: '#ff5ab0', heal: true, mods: { fire: 1.6, cut: 1.4, acid: .5 } },
    drowned:  { r: 13, hp: 34, spd: 44, dmg: 10, xp: 3, col: '#cfeaff', emerge: true, mods: { shock: 1.7, fire: .5 } },
    mother:   { r: 50, hp: 3000, spd: 34, dmg: 20, xp: 100, col: '#9dff4a', boss: true, mods: { fire: 1.3, acid: .3 } },
    robot:    { r: 15, hp: 30, spd: 40, dmg: 10, xp: 3, col: '#ffb060', armor: 3, mods: { shock: 1.8, acid: 1.4, pierce: .5, cut: .6 } },
    welder:   { r: 13, hp: 30, spd: 56, dmg: 9, xp: 3, col: '#ffd23a', welder: true, mods: { fire: .1, blast: .6, pierce: 1.5 } },
    bomber:   { r: 11, hp: 12, spd: 128, dmg: 0, xp: 2, col: '#ff5a3a', bomber: true, mods: { fire: 2, pierce: 1.3 } },
    xbarrel:  { r: 14, hp: 1, spd: 0, dmg: 0, xp: 0, col: '#ff6a1f', barrel: true },
    shade:    { r: 12, hp: 26, spd: 70, dmg: 10, xp: 3, col: '#7af0ff', shade: true, mods: { pierce: .4, cut: .6, shock: 1.6, fire: 1.4 } },
    lineman:  { r: 13, hp: 36, spd: 50, dmg: 10, xp: 3, col: '#ff9a3a', trapper: true, mods: { shock: 1.4, fire: 1.3, blunt: .7 } },
    blind:    { r: 17, hp: 70, spd: 92, dmg: 16, xp: 5, col: '#ffb0c0', blind: true, mods: { blunt: 1.5, acid: 1.3, cut: .6 } },
    driver:   { r: 58, hp: 6400, spd: 36, dmg: 26, xp: 170, col: '#ffd23a', boss: true, mods: { shock: 1.5, pierce: .7, blunt: .8 } },
    jester:    { r: 12, hp: 24, spd: 64, dmg: 10, xp: 2, col: '#ffd23a', mods: { fire: 1.4, cut: 1.2 } },
    juggler:   { r: 13, hp: 26, spd: 60, dmg: 8, xp: 3, col: '#c9a0ff', ranged: true, ball: true, mods: { pierce: 1.3, shock: 1.3, blunt: .8 } },
    strongman: { r: 22, hp: 115, spd: 36, dmg: 20, xp: 5, col: '#e8b08a', mods: { blunt: .5, cut: 1.3, acid: 1.4 } },
    director:  { r: 52, hp: 3600, spd: 44, dmg: 28, xp: 100, col: '#ff6a5a', boss: true, mods: { fire: 1.4, blunt: 1.2, shock: .7 } },
    crane:    { r: 56, hp: 5200, spd: 30, dmg: 24, xp: 140, col: '#ffd23a', boss: true, mods: { shock: 1.4, pierce: .7, cut: .7 } },
  },
  // карты: тайлы, декор, кто спавнится, босс
  maps: {
    suburb: { name: 'Ржавый пригород', desc: 'Асфальт, руины, ржавые машины', boss: 'cyclops', bossName: 'Циклоп',
      tiles: ['tile_asphalt', 'tile_dirt'], props: ['barrel', 'radbarrel', 'crystal', 'wreck', 'lamp', 'tires', 'block'],
      base: 'gul', mid: 'marauder', late: 'slime', pack: 'rat', elites: ['gul', 'marauder', 'slime'] },
    swamp: { name: 'Кислотные топи', desc: 'Вода чуть замедляет, лёгкий туман, жабы и утопленники', boss: 'mother', bossName: 'Болотная матка',
      tiles: ['tile_mud', 'tile_water'], props: ['tree', 'pipe', 'sunkcar', 'reeds', 'wbarrel', 'logshroom', 'sign'],
      base: 'drowned', mid: 'toad', late: 'slime', pack: 'leech', elites: ['drowned', 'toad', 'slime'],
      water: true, fog: true, unlock: 'Победи Циклопа в Ржавом пригороде' },
    factory: { name: 'Мёртвый завод', desc: 'Конвейеры, прессы и бочки, которым только дай повод', boss: 'crane', bossName: 'Главный механик',
      tiles: ['tile_concrete', 'tile_plate'], props: ['lathe', 'pipes', 'cabinet', 'pallets', 'lathe', 'pipes', 'cabinet'],
      base: 'robot', mid: 'welder', late: 'bomber', pack: 'rat', packMul: 2.2, elites: ['robot', 'welder', 'bomber'],
      factory: true, unlock: 'Победи Болотную матку в Кислотных топях' },
    metro: { name: 'Тёмная подземка', desc: 'Темнота, поезд-призрак и те, кто живёт в тоннелях', boss: 'driver', bossName: 'Машинист',
      tiles: ['tile_metro', 'tile_concrete'], props: ['slamp', 'bench', 'turnstile', 'pillar', 'junk', 'slamp', 'pillar'],
      base: 'lineman', mid: 'blind', late: 'shade', pack: 'rat', elites: ['lineman', 'blind', 'shade'],
      metro: true, dark: true, unlock: 'Победи Главного механика на Мёртвом заводе' },
    port: { name: 'Мёрзлый порт', desc: 'Лёд скользит, холод копится. Грейся у горящих бочек', boss: 'captain', bossName: 'Капитан льдов',
      tiles: ['tile_snow', 'tile_ice'], props: ['wreck', 'block', 'pallets', 'tires', 'lamp', 'pillar', 'tree'],
      base: 'frost', mid: 'docker', late: 'walrus', pack: 'icerat', elites: ['frost', 'docker', 'walrus'],
      ice: true, snow: true, hpMul: 1.5, dmgMul: 1.22, xpMul: 1.25, bossHp: 2.1, unlock: 'Победи Машиниста в Тёмной подземке' },
    night: { name: 'Блэкаут', desc: 'Город без света. Запусти три генератора, чтобы выманить хозяина', boss: 'dispatcher', bossName: 'Диспетчер',
      tiles: ['tile_asphalt', 'tile_concrete'], props: ['wreck', 'block', 'bench', 'tires', 'pillar', 'junk', 'wreck'],
      base: 'lurker', mid: 'stalker', late: 'sparker', pack: 'hound', elites: ['lurker', 'stalker', 'sparker'],
      gens: true, dark: true, hpMul: 1.65, dmgMul: 1.28, xpMul: 1.3, bossHp: 2.3, unlock: 'Победи Капитана льдов в Мёрзлом порту' },
    park: { name: 'Заброшенный луна-парк', desc: 'Дёрни рубильник, и аттракцион пойдёт косить всех под собой', boss: 'director', bossName: 'Директор парка',
      tiles: ['tile_park', 'tile_sawdust'], props: ['booth', 'tent', 'popcorn', 'bumper', 'stall', 'garland'],
      base: 'jester', mid: 'juggler', late: 'strongman', pack: 'rat', elites: ['jester', 'juggler', 'strongman'],
      park: true, dailyFrom: '2026-12-28', hpMul: 1.85, dmgMul: 1.35, xpMul: 1.4, bossHp: 2.5, unlock: 'Победи Диспетчера в Блэкауте' },
  },
  bossName: 'Циклоп',
  zoneName: 'Ржавый пригород',

  elitePerks: [
    { id: 'fire', name: 'радиоактивный', col: '#9dff4a' },
    { id: 'fast', name: 'бешеный', col: '#5ff5e0' },
    { id: 'tough', name: 'бронированный', col: '#c9a0ff' },
  ],

  // мастерская: постоянные улучшения за гайки между забегами
  // цены растут по кривой: первые уровни доступны сразу, последние — цель на десятки забегов
  meta: [
    { id: 'hp',     name: 'Броня',        desc: '+8 к здоровью',                 icon: 'obereg', max: 10, base: 60,  k: 1.45 },
    { id: 'dmg',    name: 'Сила',         desc: '+5% урона',                     icon: 'svecha', max: 10, base: 80,  k: 1.5 },
    { id: 'spd',    name: 'Скорость',     desc: '+3% бега',                      icon: 'boots',  max: 5,  base: 120, k: 1.6 },
    { id: 'mag',    name: 'Магнит',       desc: '+12% радиуса сбора',            icon: 'klubok', max: 5,  base: 70,  k: 1.55 },
    { id: 'luck',   name: 'Удача',        desc: '+25% шанс зелий, находок и редких карт', icon: 'chest', max: 5, base: 150, k: 1.6 },
    { id: 'xp',     name: 'Опыт',         desc: '+5% опыта',                     icon: 'gem1',   max: 8,  base: 90,  k: 1.5 },
    { id: 'reroll', name: 'Перевыбор',    desc: '+1 переброс карточек за забег', icon: 'gold',   max: 3,  base: 300, k: 2.2 },
    { id: 'revive', name: 'Второй шанс',  desc: 'Одно воскрешение за забег',     icon: 'p_heal', max: 2,  base: 1500, k: 2.5 },
  ],

  // мастерство героя: три ступени меняют его ульту или талант, покупаются по порядку
  masteryCost: [1000, 2500, 5000],
  mastery: {
    bulldozer: [['Трещины', 'Землетряс оставляет горящие трещины'], ['Второй толчок', 'Через мгновение после удара идёт вторая волна'], ['Каменная шкура', 'Броня таланта +5 и включается при здоровье ниже 70%']],
    acid: [['Шлейф', 'Токсичное облако движется за героем'], ['Едкий состав', 'Враги в кислоте получают +30% урона вместо +15%'], ['Взрыв облака', 'Когда облако рассеивается, оно взрывается']],
    soyka: [['Большой рой', 'Дронов пять вместо трёх'], ['Запас заряда', 'Дроны летают 12 секунд вместо 8'], ['Смертельный выстрел', 'Первый удар по врагу бьёт втрое, а не вдвое']],
    tesla: [['Гроза', 'Двадцать разрядов вместо двенадцати'], ['Паралич', 'Разряды оглушают на полторы секунды вместо половины'], ['Быстрая зарядка', 'Перегрузка готова на 30% раньше']],
    baryga: [['Долгая приманка', 'Мутанты грызутся 8 секунд вместо 5'], ['Проценты', 'С одурманенных мутантов падают гайки'], ['Жирная сделка', 'Двойное улучшение в 15% случаев вместо 10%']],
  },
  // внешний вид: только красота, силы не добавляет
  cosmetics: [
    { id: 'pirate', slot: 'skin_baryga', hero: 'baryga', name: 'Пират-торговец', desc: 'Треуголка с пером, алый камзол и повязка на глазу', cost: 5000 },
    { id: 'knight', slot: 'skin_bulldozer', hero: 'bulldozer', name: 'Рыцарь из металлолома', desc: 'Рогатый шлем, латы из кусков машин и синяя накидка', cost: 5000 },
    { id: 'doctor', slot: 'skin_acid', hero: 'acid', name: 'Чумной доктор', desc: 'Шляпа, клювастая маска и чёрный плащ с лиловой подкладкой', cost: 5000 },
    { id: 'ninja', slot: 'skin_soyka', hero: 'soyka', name: 'Ниндзя пустошей', desc: 'Тёмный капюшон, алый шарф и клинок за спиной', cost: 5000 },
    { id: 'cosmo', slot: 'skin_tesla', hero: 'tesla', name: 'Космонавт', desc: 'Залатанный оранжевый скафандр и железные перчатки', cost: 5000 },
    { id: 'sparks', desc: 'Пока бежишь, за героем тянутся огненные искры',   slot: 'trail', name: 'Огненный след',     cost: 2000, cols: ['#ffb347', '#ff6a1f', '#ffe08a'] },
    { id: 'snow', desc: 'Пока бежишь, за героем кружат снежинки',     slot: 'trail', name: 'Снежный след',      cost: 2000, cols: ['#ffffff', '#bfe4ff'] },
    { id: 'slime', desc: 'Пока бежишь, за героем остаются кислотные брызги',    slot: 'trail', name: 'Кислотный след',    cost: 2000, cols: ['#9dff4a', '#d6ff3a'] },
    { id: 'confetti', desc: 'Убитые мутанты взрываются разноцветным конфетти', slot: 'kill',  name: 'Конфетти',          cost: 2500, cols: ['#ff5ab0', '#ffd23a', '#5fb8ff', '#7dff8a'] },
    { id: 'bolts', desc: 'Убитые мутанты искрят голубым током',    slot: 'kill',  name: 'Искры тока',        cost: 2500, cols: ['#e8f8ff', '#7ad8ff'] },
    { id: 'coins', desc: 'Из убитых мутантов летят золотые блёстки. Гаек это не добавляет',    slot: 'kill',  name: 'Звон монет',        cost: 2500, cols: ['#ffd23a', '#fff1a8'] },
  ],

  // контракты: задания между забегами, за них — гайки
  contracts: [
    { t: 'kills', text: n => `Положи ${n} мутантов за вылазку`, steps: [300, 600, 1000, 1600, 2500], reward: [120, 220, 380, 600, 900] },
    { t: 'time',  text: n => `Протяни ${n / 60} мин`,       steps: [180, 300, 420, 600, 900], reward: [100, 200, 350, 550, 900] },
    { t: 'lvl',   text: n => `Вырасти до ${n} уровня`,          steps: [12, 18, 25, 32, 40], reward: [100, 200, 320, 500, 800] },
    { t: 'evo',   text: n => n > 1 ? `Собери ${n} суперорудия за одну вылазку` : 'Собери любое суперорудие', steps: [1, 2, 3], reward: [250, 500, 900] },
    { t: 'boss',  text: () => 'Завали босса', steps: [1], reward: [400] },
    { t: 'hero',  text: (n, h) => `Протяни ${n / 60} мин за героя ${h}`, steps: [240, 360, 480], reward: [200, 350, 550] },
  ],
  // достижения: даются один раз в момент события, награда — гайки
  achievements: [
    { id: 'nightmare', name: 'Конец кошмара', how: 'Победить на «Кошмаре»', reward: 700 },
    { id: 'untouched', name: 'Неуязвимость', how: 'Продержаться 3 минуты без урона', reward: 300 },
    { id: 'edge', name: 'На волоске', how: 'Добить босса, когда здоровья меньше 10%', reward: 300 },
    { id: 'nomeds', name: 'Без таблеток', how: 'Победить босса, не подобрав ни одной аптечки', reward: 300 },
    { id: 'blast', name: 'Подрывник', how: 'Мёртвый завод: 10 мутантов одним взрывом бочки', reward: 100 },
    { id: 'supply', name: 'Снабжение', how: 'Ржавый пригород: 5 ящиков снабжения за вылазку', reward: 100 },
    { id: 'electric', name: 'Электрик', how: 'Блэкаут: запустить три генератора за первые 4 минуты', reward: 300 },
    { id: 'hot', name: 'Горячая кровь', how: 'Победить в Мёрзлом порту, ни разу не замёрзнув', reward: 300 },
  ],
  // забег дня: герой, карта и правило одни на всех и меняются раз в сутки
  daily: [
    { id: 'horde',  name: 'Толпа',           bad: 'Мутантов в стаях вдвое больше',       good: 'Гаек за подбор вдвое больше' },
    { id: 'glass',  name: 'Хрупкий, но злой', bad: 'Здоровья вдвое меньше',              good: 'Бьёшь в полтора раза сильнее' },
    { id: 'elite',  name: 'Большие мутанты', bad: 'Огромные мутанты приходят втрое чаще', good: 'С каждого падает ящик с улучшениями' },
    { id: 'frenzy', name: 'Быстрые мутанты', bad: 'Мутанты бегают на четверть быстрее',  good: 'Уровни растут в полтора раза быстрее' },
    { id: 'noheal', name: 'Без аптечек',     bad: 'Аптечки не выпадают',                 good: 'Оружие бьёт чаще' },
  ],
  // редкость карточек улучшений
  rarity: [{ id: 'leg', name: 'Легендарная', lv: 3, ch: .015 }, { id: 'rare', name: 'Редкая', lv: 2, ch: .07 }],
  // выравнивание урона оружия: множитель на 1, 4 и 8 уровне и у суперорудия (между уровнями — плавно).
  // Бьющим по толпе и бьющим по одному цель разная: вторые слабее в давке, но сильнее против боссов
  tune: {
    mace:     [.65, .7, .68, .95],  runes:  [1.2, 1.6, 2.3, 3],     sickle: [1.6, 1.3, 1.85, 2.2],
    bell:     [.8, .87, 1.1, 1.2],  potion: [1.2, .62, .34, .16],   bow:    [1.9, 1.36, 1, .5],
    staff:    [2.4, 2.25, 1.85, 1.35], revolver: [1.9, 1.9, 2, .8], flamer: [.36, .55, .68, 1.15],
    mines:    [.5, .34, .31, .6],   nailer: [1.75, 1.75, 1.1, .56],   drone:  [1.17, 1.41, 1.47, .89],
    hook:     [.73, 1, 1.2, .7],    cryo:   [1.27, 1.29, 1.2, 1.25],
  },

  single: ['bow', 'revolver', 'staff', 'nailer', 'drone'],   // бьют по одной цели; остальные по толпе
  pool: 6,   // столько пар «оружие + предмет» бывает в одном забеге
  slots: 4,  // максимум 4 вида оружия и 4 вида снаряжения за забег
  bossAt: 300,
  // сложности: во сколько раз крепче и злее враги (hp, dmg нарастают со 2-й минуты), сколько их, насколько живуч босс и сколько гаек
  levels: [
    { name: 'Обычная', hp: 1.25, dmg: 1.25, spawn: 1, boss: 1.8, gold: 1 },
    { name: 'Жёсткая', hp: 1.9, dmg: 1.8, spawn: 1.25, boss: 3.4, gold: 1.5 },
    { name: 'Кошмар', hp: 2.8, dmg: 2.6, spawn: 1.5, boss: 5.5, gold: 2 },
  ],
  eliteEvery: 95,
  // после 5-й минуты каждая минута поднимает «угрозу»: враги крепче, бьют больнее, их больше
  threatFrom: 300, threatStep: 60, threatHp: .22, threatDmg: .18, bossRepeat: 150,
  // растёт квадратично: первые уровни быстрые, а полный набор оружия не должен собираться раньше босса
  xpNext: l => 5 + l * 4 + Math.floor(1.15 * l * l),
};

// Звания: даются по статистике и открытым картам, видны в таблице рядом с ником. Чем ниже в списке, тем почётнее.
const TITLES = [
  { id: 'cleaner', name: 'Чистильщик', how: 'Положить 1000 мутантов за все забеги', has: (st) => (st.kills || 0) >= 1000 },
  { id: 'smith', name: 'Кузнец', how: 'Собрать суперорудие', has: (st) => (st.evos || 0) >= 1 },
  { id: 'butcher', name: 'Мясорубка', how: 'Положить 500 мутантов за один забег', has: (st) => (st.bestKills || 0) >= 500 },
  { id: 'cyclops', name: 'Гроза Циклопа', how: 'Победить босса Ржавого пригорода', has: (st, un) => !!un.swamp },
  { id: 'swamp', name: 'Болотный волк', how: 'Победить босса Кислотных топей', has: (st, un) => !!un.factory },
  { id: 'foreman', name: 'Мастер цеха', how: 'Победить босса Мёртвого завода', has: (st, un) => !!un.metro },
  { id: 'legend', name: 'Легенда пустошей', how: 'Победить босса Тёмной подземки', has: (st) => !!(st.wins || {}).metro },
];
