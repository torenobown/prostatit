import type { Profile } from "./mock";

export function phoneDigits(phone: string) {
  return phone.replace(/\D/g, "");
}

export function normalizePhone(phone: string) {
  const digits = phoneDigits(phone);
  if (digits.length === 10) return `+7${digits}`;
  if (digits.length === 11 && digits[0] === "8" && !phone.trim().startsWith("+")) return `+7${digits.slice(1)}`;
  return digits ? `+${digits}` : "";
}

export function formatPhone(phone: string) {
  const digits = phoneDigits(normalizePhone(phone));
  if (digits.length !== 11 || digits[0] !== "7") return normalizePhone(phone);
  return `+7 (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7, 9)}-${digits.slice(9)}`;
}

export function startingRate(profile: Pick<Profile, "rates">) {
  const rates = profile.rates.flatMap(({ apartment, outcall }) => [apartment, outcall])
    .filter((amount): amount is number => amount !== null);
  return rates.length ? Math.min(...rates) : null;
}

export function profileTariffs({ formats, rates }: Pick<Profile, "formats" | "rates">) {
  return formats.map((format) => ({ format, rates: rates.filter((rate) => rate[format] !== null) }))
    .filter(({ rates }) => rates.length > 0);
}

export function coverPhoto(profile: Pick<Profile, "photos" | "coverId">) {
  return profile.photos.find(({ id }) => id === profile.coverId) ?? profile.photos[0];
}

export function formatPeople(count: number, labels = ["анкета", "анкеты", "анкет"]) {
  const match = new Intl.PluralRules("ru").select(count);
  const word = match === "one" ? labels[0] : match === "few" ? labels[1] : labels[2];
  return `${count} ${word}`;
}
