const rubles = new Intl.NumberFormat("ru-RU", {
  style: "currency", currency: "RUB", minimumFractionDigits: 0, maximumFractionDigits: 2,
});

export function formatPrice(priceMinor: number | null) {
  return priceMinor === null ? "Цена по запросу" : rubles.format(priceMinor / 100);
}
