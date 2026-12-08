export const formats = { apartment: "Апартаменты", outcall: "Выезд" } as const;
export const services = {
  classic: "Секс классический",
  unprotected: "Секс без презерватива",
  masturbationForYou: "Мастурбация вам",
  masturbationForMe: "Мастурбация мне",
  toys: "Секс-игрушки",
  throat: "Горловой минет",
  deep: "Минет глубокий",
  finishChest: "Окончание на грудь",
  finishMouth: "Окончание в рот",
  stripPro: "Стриптиз профи",
  strip: "Стриптиз не профи",
  massage: "Массаж классический",
  massagePro: "Массаж профессиональный",
  massageRelax: "Массаж расслабляющий",
  massagePoint: "Массаж точечный",
  massageErotic: "Массаж эротический",
  massageSakura: "Массаж ветка сакуры",
  massageProstate: "Массаж простаты",
  squirt: "Сквирт",
  goldenGive: "Золотой дождь выдача",
  goldenReceive: "Золотой дождь приём",
  fisting: "Фистинг вам",
  spanking: "Порка",
  submission: "Рабыня",
  fetish: "Фетиш",
  trampling: "Трамплинг",
  lingerie: "Красивое бельё",
  escort: "Эскорт",
  media: "Интимные фото и видео",
  foot: "Футфетиш",
  mutual: "Обоюдный",
} as const;
export const hairRemoval = { full: "Полная депиляция", partial: "Частичная депиляция" } as const;
export const publications = { published: "Опубликована", draft: "Черновик", archived: "В архиве" } as const;

export type Format = keyof typeof formats;
export type Service = keyof typeof services;
export type Publication = keyof typeof publications;

export type ProfilePhoto = {
  id: string;
  src: string;
  alt: string;
  width: number;
  height: number;
};

export type Rate = { id: string; label: string; apartment: number | null; outcall: number | null };
export type Profile = {
  id: string;
  slug: string;
  name: string;
  age: number;
  district: string;
  landmark: string;
  height: number;
  weight: number;
  measurements: string;
  hair: string;
  tattoos: boolean;
  description: string;
  schedule: string;
  phone: string;
  hairRemoval?: keyof typeof hairRemoval;
  publication: Publication;
  formats: Format[];
  services: Service[];
  rates: Rate[];
  photos: ProfilePhoto[];
  coverId: string;
  createdAt: string;
};

type MockEntry = {
  slug: string; name: string; age: number; district: string; landmark: string; height: number; weight: number;
  measurements: string; hair: string; tattoos: boolean; description: string; schedule: string;
  price: number; formats: Format[]; services: Service[];
};

const entries: MockEntry[] = [
  { slug: "anya", name: "Аня", age: 23, district: "Центр", landmark: "Соборная площадь", height: 162, weight: 49, measurements: "85–60–89", hair: "Тёмно-каштановые", tattoos: false, description: "Невысокая, спортивная, без татуировок. На выезд по Белгороду и области обычно нужно около часа. Принимаю в центре. О свободном времени лучше спросить заранее.", schedule: "16:00–03:00", price: 8000, formats: ["apartment", "outcall"], services: ["classic", "massage", "mutual"] },
  { slug: "lera", name: "Лера", age: 27, district: "Харьковская гора", landmark: "улица Щорса", height: 170, weight: 56, measurements: "90–65–94", hair: "Каштановые", tattoos: true, description: "Принимаю на Харьковской горе. По будням доступна после пяти, в выходные могу встретиться раньше. Напиши, если нужен выезд за город.", schedule: "17:00–02:00", price: 10000, formats: ["apartment", "outcall"], services: ["classic", "massage"] },
  { slug: "nika", name: "Ника", age: 31, district: "Центр", landmark: "Парк Победы", height: 174, weight: 60, measurements: "92–66–95", hair: "Светлые", tattoos: false, description: "Принимаю недалеко от Парка Победы. Свободные окна чаще бывают днём. На ночь лучше договариваться за день.", schedule: "12:00–01:00", price: 12000, formats: ["apartment"], services: ["classic", "mutual"] },
  { slug: "mila", name: "Мила", age: 24, district: "Крейда", landmark: "улица Макаренко", height: 166, weight: 51, measurements: "86–61–90", hair: "Чёрные", tattoos: false, description: "Выезжаю в любой район Белгорода. Удобнее всего встретиться вечером. Сообщи район и время, чтобы я сразу сказала, когда смогу приехать.", schedule: "18:00–04:00", price: 9000, formats: ["outcall"], services: ["classic", "massage", "mutual"] },
  { slug: "sofia", name: "София", age: 26, district: "Свердловский район", landmark: "улица Мичурина", height: 168, weight: 55, measurements: "89–63–92", hair: "Чёрные", tattoos: true, description: "Принимаю в районе улицы Мичурина. Если не отвечаю на звонок, напиши в мессенджер. На выезд договариваюсь заранее.", schedule: "14:00–02:00", price: 7500, formats: ["apartment", "outcall"], services: ["classic", "massage"] },
  { slug: "eva", name: "Ева", age: 28, district: "Старый город", landmark: "улица Корочанская", height: 165, weight: 53, measurements: "87–62–91", hair: "Рыжие", tattoos: false, description: "Принимаю в Старом городе. Вечером отвечаю быстрее. Чтобы договориться на два часа, лучше написать заранее.", schedule: "15:00–00:00", price: 8500, formats: ["apartment"], services: ["classic", "massage", "mutual"] },
  { slug: "diana", name: "Диана", age: 32, district: "Левобережье", landmark: "улица Волчанская", height: 176, weight: 63, measurements: "92–68–97", hair: "Чёрные", tattoos: false, description: "Работаю на выезд по Белгороду, обычно до двух ночи. Дорогу за город согласуем до встречи. Напиши адрес и сколько времени планируешь.", schedule: "16:00–02:00", price: 14000, formats: ["outcall"], services: ["classic", "massage"] },
  { slug: "kira", name: "Кира", age: 25, district: "Вокзальный", landmark: "Железнодорожный вокзал", height: 171, weight: 54, measurements: "88–62–92", hair: "Русые", tattoos: true, description: "Апартаменты в районе вокзала. Могу принять днём или поздно вечером. Если хочешь на ночь, проверь свободное время по телефону.", schedule: "13:00–04:00", price: 9500, formats: ["apartment"], services: ["classic", "mutual"] },
  { slug: "alina", name: "Алина", age: 29, district: "Юго-Западный", landmark: "улица Есенина", height: 169, weight: 58, measurements: "90–66–95", hair: "Русые", tattoos: false, description: "Принимаю недалеко от улицы Есенина, выезжаю по Белгороду. Днём могу отвечать с задержкой. Укажи в сообщении время и район.", schedule: "15:00–03:00", price: 11000, formats: ["apartment", "outcall"], services: ["classic", "massage", "mutual"] },
  { slug: "lisa", name: "Лиза", age: 23, district: "Левобережье", landmark: "Белгородский пляж", height: 160, weight: 48, measurements: "84–59–88", hair: "Светлые", tattoos: false, description: "Спортивная, невысокая. Принимаю на левом берегу. По выходным могу выехать в центр. Вечером лучше писать, чем звонить.", schedule: "18:00–02:00", price: 7000, formats: ["apartment", "outcall"], services: ["classic", "massage"] },
  { slug: "irina", name: "Ирина", age: 34, district: "Центр", landmark: "Свято-Троицкий бульвар", height: 172, weight: 61, measurements: "94–68–98", hair: "Тёмно-рыжие", tattoos: true, description: "Апартаменты в центре. В прайсе есть час, два часа и ночь. Уточнить свободное окно можно в Telegram.", schedule: "13:00–01:00", price: 13000, formats: ["apartment"], services: ["classic", "massage", "mutual"] },
  { slug: "maya", name: "Майя", age: 27, district: "Восточная промзона", landmark: "Михайловское шоссе", height: 175, weight: 59, measurements: "90–65–94", hair: "Чёрные", tattoos: false, description: "Выезжаю по городу и принимаю в районе Михайловского шоссе. Встречи по предварительной договорённости. Напиши удобное время, сверимся с графиком.", schedule: "17:00–03:00", price: 10500, formats: ["apartment", "outcall"], services: ["classic", "mutual"] },
];

export const agency = { name: "Линия", city: "Белгород", phone: "+70000000100", schedule: "12:00–04:00" };

export const mockProfiles: Profile[] = entries.map((entry, index) => {
  const { price, ...details } = entry;
  const photos = Array.from({ length: 6 }, (_, index): ProfilePhoto => ({
    id: `photo-${index + 1}`,
    src: `/portraits/${entry.slug}-${index + 1}.webp`,
    alt: `${entry.name}, фото ${index + 1}`,
    width: 360,
    height: index % 2 === 0 ? 480 : 450,
  }));
  const rate = (id: string, label: string, multiplier: number): Rate => ({
    id, label,
    apartment: entry.formats.includes("apartment") ? Math.round(price * multiplier) * 100 : null,
    outcall: entry.formats.includes("outcall")
      ? Math.round((price + (entry.formats.includes("apartment") ? 2000 : 0)) * multiplier) * 100 : null,
  });
  return {
    ...details,
    ...(index === 0 ? { hairRemoval: "full", services: Object.keys(services) as Service[] } : {}),
    id: entry.slug, phone: `+700000001${String(index + 1).padStart(2, "0")}`,
    publication: "published", photos, coverId: photos[0].id,
    rates: [rate("hour", "Час", 1), rate("two-hours", "2 часа", 1.8), rate("night", "Ночь", 4)],
    createdAt: new Date(Date.UTC(2026, 11, 6 - (index + 4) % entries.length)).toISOString(),
  };
});

