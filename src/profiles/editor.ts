import { normalizePhone } from "./format";
import type { Profile } from "./mock";

export function blankProfile(): Profile {
  return {
    id: crypto.randomUUID(), slug: "", name: "", age: 0, district: "", landmark: "", height: 0, weight: 0,
    measurements: "", hair: "", tattoos: false, description: "", schedule: "", phone: "",
    publication: "draft", formats: [], services: [], photos: [],
    coverId: "", createdAt: new Date().toISOString(),
    rates: [
      { id: "hour", label: "Час", apartment: null, outcall: null },
      { id: "two-hours", label: "2 часа", apartment: null, outcall: null },
      { id: "night", label: "Ночь", apartment: null, outcall: null },
    ],
  };
}

const roman = Object.fromEntries([...("абвгдеёжзийклмнопрстуфхцчшщъыьэюя")].map((letter, i) => [
  letter, ["a", "b", "v", "g", "d", "e", "yo", "zh", "z", "i", "y", "k", "l", "m", "n", "o", "p", "r", "s", "t", "u", "f", "kh", "ts", "ch", "sh", "shch", "", "y", "", "e", "yu", "ya"][i],
]));

export function profileSlug(name: string) {
  return [...name.toLowerCase()].map((letter) => roman[letter] ?? letter).join("")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 75).replace(/-$/g, "");
}

export function profileErrors(profile: Profile, others: Profile[]) {
  const errors: Record<string, string> = {};
  const publishing = profile.publication === "published";
  if (!profile.name.trim()) errors.name = "Введите имя.";
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(profile.slug) || profile.slug.length > 80) errors.slug = "Укажите адрес латиницей: имя, цифры и дефисы.";
  else if (others.some(({ id, slug }) => id !== profile.id && slug === profile.slug)) errors.slug = "Этот адрес занят.";
  if ((publishing || profile.age > 0) && (!Number.isInteger(profile.age) || profile.age < 18 || profile.age > 99)) errors.age = "Укажите возраст от 18 до 99.";
  if ((publishing || profile.phone.trim()) && !/^\+[1-9]\d{9,14}$/.test(normalizePhone(profile.phone))) errors.phone = "Введите телефон в международном формате.";
  if (publishing && !profile.district.trim()) errors.district = "Укажите район.";
  if (publishing && !profile.landmark.trim()) errors.landmark = "Укажите ориентир.";
  if (publishing && !profile.schedule.trim()) errors.schedule = "Укажите график.";
  if (publishing && !profile.height) errors.height = "Укажите рост.";
  if (publishing && !profile.weight) errors.weight = "Укажите вес.";
  if (profile.height && (profile.height < 100 || profile.height > 240)) errors.height = "Допустимый рост от 100 до 240 см.";
  if (profile.weight && (profile.weight < 30 || profile.weight > 250)) errors.weight = "Допустимый вес от 30 до 250 кг.";
  if (publishing && !profile.description.trim()) errors.description = "Добавьте описание.";
  if (publishing && !profile.formats.length) errors.formats = "Выберите хотя бы один формат.";
  if (publishing && !profile.photos.length) errors.photos = "Добавьте хотя бы одно фото.";
  for (const rate of profile.rates) {
    if (!rate.label.trim()) errors.rates = "У каждой строки прайса должно быть название.";
    if ([rate.apartment, rate.outcall].some((price) => price !== null && (!Number.isSafeInteger(price) || price <= 0 || price > 100_000_000))) {
      errors.rates = "Укажите цену от 0,01 до 1 000 000 ₽.";
    }
  }
  if (publishing && profile.formats.some((format) => !profile.rates.some((rate) => rate[format] !== null))) {
    errors.rates ??= "Добавьте хотя бы одну цену для каждого выбранного формата.";
  }
  return errors;
}
