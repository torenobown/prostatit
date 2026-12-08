import { formatPrice } from "@/catalog/format";
import type { Format, Rate } from "@/profiles/mock";

export function RateList({ format, rates }: { format: Format; rates: Rate[] }) {
  return <dl>{rates.map((rate) => (
    <div key={rate.id}><dt>{rate.label}</dt><dd>{formatPrice(rate[format])}</dd></div>
  ))}</dl>;
}
