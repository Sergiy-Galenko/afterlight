export const zones = [
  "Покинуте місто|Abandoned City",
  "Мертвий ліс|Dead Forest",
  "Затоплене метро|Flooded Metro",
  "Лікарня|Hospital",
  "Промзона|Industrial Zone",
  "Військова база|Military Base",
  "Пустка|Wasteland",
  "Крижана долина|Ice Valley",
  "Лабораторія X-17|Lab X-17",
  "Епіцентр|Epicenter",
];
export const colors = [
  "#203d40",
  "#234436",
  "#193847",
  "#344956",
  "#534330",
  "#394641",
  "#4a5329",
  "#69849b",
  "#263957",
  "#492342",
];
export const roles = [
  "Інженер|Engineer",
  "Мисливець|Hunter",
  "Медик|Medic",
  "Воїн|Warrior",
  "Мандрівник|Explorer",
  "Науковець|Scientist",
  "Технік|Technician",
  "Шукач|Scavenger",
];
export const perks = [
  "Будівництво за пів ціни|Half building cost",
  "+12 проти мисливців|+12 against hunters",
  "Аптечка +75|Medkit +75",
  "+9 до сили|+9 power",
  "+20% швидкості|+20% speed",
  "Захист від радіації|Radiation immunity",
  "Подвійний заряд|Double battery life",
  "Подвійний збір|Double harvest",
];
export const creatures = [
  "Shadow",
  "Stalker",
  "Whisperer",
  "Crawler",
  "Leech",
  "Mimic",
  "Wraith",
  "Broodmother",
  "Hollow",
  "Devourer",
  "The Watcher",
  "The Hollow King",
  "Mother of Shadows",
  "The Last Machine",
  "The Eclipse",
];
export const events = [
  "Blood Night",
  "Blackout",
  "Radiation Storm",
  "Supply Drop",
  "Lost Expedition",
  "Monster Invasion",
  "Solar Echo",
  "Frozen Night",
  "Merchant Arrival",
  "World Boss",
];
export const factions = [
  "The Keepers",
  "Black Circuit",
  "The Lost",
  "Children of Eclipse",
  "Aurora Initiative",
];
export const endings = [
  "Dawn",
  "Eternal Night",
  "Ascension",
  "Sacrifice",
  "Rebirth",
];
export const pets = [
  "Собака|Dog",
  "Кіт|Cat",
  "Ворон|Raven",
  "Робот|Robot",
  "Дрон|Drone",
  "Химера|Chimera",
];
export const rides = [
  "Велосипед|Bike",
  "Мотоцикл|Motorcycle",
  "Автомобіль|Car",
  "Вантажівка|Truck",
  "Човен|Boat",
  "Вагонетка|Minecart",
  "Електрокар|Electric car",
];
export const resources = [
  "Дерево|Wood",
  "Брухт|Scrap",
  "Кристал|Crystal",
  "Ягоди|Berries",
  "Вода|Water",
  "Тканина|Cloth",
  "Трави|Herbs",
  "Руда|Ore",
  "Риба|Fish",
  "Сира вода|Raw water",
  "М’ясо|Meat",
  "Схема|Circuit",
  "Злиток|Ingot",
  "Їжа|Meal",
  "Фільтр|Filter",
  "Антирад|Antirad",
  "Насіння|Seeds",
  "Пальне|Fuel",
  "Факел|Torch",
  "УФ-лампа|UV lamp",
  "Набір ремонту|Repair kit",
  "Свічка|Candle",
  "Маячок|Flare",
  "Сироватка|Serum",
  "Кабель|Cable",
];
export const buildings = [
  "Вогнище|Campfire",
  "Стіна|Wall",
  "Двері|Door",
  "Ліжко|Bed",
  "Скриня|Chest",
  "Теплиця|Greenhouse",
  "Генератор|Generator",
  "Ліхтар|Lamp",
  "Збирач води|Collector",
  "Верстат|Workbench",
  "Піч|Furnace",
  "Кухня|Kitchen",
  "Лабораторія|Laboratory",
  "Медстанція|Clinic",
  "Електроніка|Electronics",
  "Переробник|Recycler",
  "Зарядна станція|Charger",
  "Дослідний стіл|Research",
  "Фундамент|Foundation",
  "Вікно|Window",
  "Паркан|Fence",
  "Ворота|Gate",
  "Підлога|Floor",
  "Дах|Roof",
  "Стіл|Table",
  "Стілець|Chair",
  "Сонячна панель|Solar panel",
];
export const grades = [
  "Common",
  "Uncommon",
  "Rare",
  "Epic",
  "Legendary",
  "Mythic",
  "Anomalous",
];
export const rarity = [
  "#c1c8cb",
  "#82df98",
  "#72bbff",
  "#c692ff",
  "#ffca52",
  "#ff7373",
  "#ff9132",
];
export const slots = [
  "Захист|Armor",
  "Рюкзак|Pack",
  "Чоботи|Boots",
  "Оптика|Optics",
  "Рукавиці|Gloves",
  "Ізоляція|Insulation",
];
const gear = [
  "Куртка|Jacket",
  "Наплічник|Satchel",
  "Кеди|Sneakers",
  "Окуляри|Glasses",
  "Рукавиці|Gloves",
  "Шарф|Scarf",
  "Жилет|Vest",
  "Ранець|Rucksack",
  "Чоботи|Boots",
  "Монокуляр|Monocular",
  "Краги|Gauntlets",
  "Плащ|Cloak",
  "Панцир|Shell",
  "Каркас|Frame pack",
  "Екзоботи|Exoboots",
  "Сканер|Scanner",
  "Маніпулятор|Manipulator",
  "Термокостюм|Thermosuit",
];
export const names = [
  ...resources,
  ...grades.flatMap((g) =>
    gear.map((n) =>
      n
        .split("|")
        .map((s) => s + " · " + g)
        .join("|"),
    ),
  ),
];
export const tier = (id: number) =>
  Math.floor((id - resources.length) / gear.length);
export const slot = (id: number) => (id - resources.length) % 6;
export const bonus = (id: number) =>
  id < resources.length
    ? 0
    : 1 + tier(id) + Math.floor(((id - resources.length) % 18) / 6);
export type Stock = Record<number, number>;
export type Recipe = { id: number; cost: Stock; station: number };
export const recipes: Recipe[] = [
  { id: 4, cost: { 9: 1, 14: 1 }, station: -1 },
  { id: 14, cost: { 5: 1, 0: 1 }, station: -1 },
  { id: 13, cost: { 3: 2 }, station: 0 },
  { id: 13, cost: { 8: 1 }, station: 11 },
  { id: 13, cost: { 10: 1 }, station: 11 },
  { id: 11, cost: { 1: 2, 2: 1 }, station: 14 },
  { id: 12, cost: { 7: 2 }, station: 10 },
  { id: 15, cost: { 6: 2 }, station: 13 },
  { id: 16, cost: { 3: 1 }, station: -1 },
  { id: 17, cost: { 0: 2, 7: 1 }, station: 10 },
  { id: 18, cost: { 0: 1, 5: 1 }, station: -1 },
  { id: 19, cost: { 11: 1, 2: 2 }, station: 14 },
  { id: 20, cost: { 1: 2 }, station: -1 },
  { id: 21, cost: { 5: 1 }, station: -1 },
  { id: 22, cost: { 2: 1 }, station: -1 },
  { id: 23, cost: { 6: 2, 2: 1 }, station: 12 },
  { id: 24, cost: { 1: 1 }, station: 14 },
  { id: -1, cost: { 6: 2, 5: 1 }, station: -1 },
  { id: -2, cost: { 1: 2, 2: 1 }, station: -1 },
  ...names.slice(resources.length).map((_, i) => ({
    id: i + resources.length,
    cost: {
      5: 1 + Math.floor((i % 18) / 6),
      1: 1 + (i % 3),
      2: Math.floor(i / 18),
    },
    station: i >= 18 ? 17 : 9,
  })),
];
export const label = (s: string, en: boolean) => s?.split("|")[en ? 1 : 0] ?? s;
export const itemName = (id: number, en: boolean) =>
  label(
    id === -1 ? "Аптечка|Medkit" : id === -2 ? "Батарея|Cell" : names[id],
    en,
  );
