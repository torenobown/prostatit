import Link from "next/link";
import { hasSecondaryFilters, type Filters } from "@/catalog/urls";

type Option = { slug: string; name: string; option: string; label: string };

export function CatalogFilters({ path, filters, options, counts }: {
  path: string;
  filters: Filters;
  options: Option[];
  counts: Record<string, number>;
}) {
  const groups = new Map<string, Option[]>();
  for (const option of options) {
    const siblings = groups.get(option.slug) ?? [];
    siblings.push(option);
    groups.set(option.slug, siblings);
  }
  const invalidRange = filters.min !== undefined && filters.max !== undefined && filters.min > filters.max;

  return (
    <aside aria-label="Фильтры каталога" className="min-w-0 rounded-xl bg-moss-light p-4 sm:p-5">
      <form method="get" action={path} className="grid gap-4">
        <label className="grid gap-1 text-sm font-medium">
          Поиск по каталогу
          <input type="search" name="q" maxLength={160} autoComplete="off" defaultValue={filters.q} className="control" />
        </label>
        <fieldset className="grid grid-cols-2 gap-2">
          <legend className="mb-1 text-sm font-medium">Цена, ₽</legend>
          <label className="grid gap-1 text-sm">
            От
            <input name="min" type="number" inputMode="numeric" min="0" max="21474836"
              aria-invalid={invalidRange || undefined} aria-describedby={invalidRange ? "price-error" : undefined}
              autoComplete="off" defaultValue={filters.min} className="control" />
          </label>
          <label className="grid gap-1 text-sm">
            До
            <input name="max" type="number" inputMode="numeric" min="0" max="21474836"
              aria-invalid={invalidRange || undefined} aria-describedby={invalidRange ? "price-error" : undefined}
              autoComplete="off" defaultValue={filters.max} className="control" />
          </label>
          {invalidRange ? <p id="price-error" className="col-span-2 text-sm text-red-800">
            В поле «До» укажите число не меньше значения в поле «От».
          </p> : null}
        </fieldset>
        <label className="grid gap-1 text-sm font-medium">
          Сортировка
          <select name="sort" defaultValue={filters.sort ?? ""} className="control">
            <option value="">По умолчанию</option>
            <option value="newest">Сначала новые</option>
            <option value="price-asc">Сначала дешевле</option>
            <option value="price-desc">Сначала дороже</option>
          </select>
        </label>
        {[...groups.values()].map((options) => (
          <fieldset key={options[0].slug} className="min-w-0 border-t border-control/30 pt-1">
            <legend className="pr-2 text-sm font-semibold">{options[0].name}</legend>
            {options.map(({ slug, option, label }) => {
              const value = `${slug}:${option}`;
              return (
                <label key={value} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
                  <input className="size-4 shrink-0 accent-moss" type="checkbox" name="f" value={value}
                    defaultChecked={filters.facets.includes(value)} />
                  <span className="min-w-0 flex-1 wrap-anywhere">{label}</span>
                  {counts[value] === undefined ? null : <span className="shrink-0 tabular-nums text-muted">{counts[value]}</span>}
                </label>
              );
            })}
          </fieldset>
        ))}
        <button type="submit" className="button">Показать объявления</button>
        {hasSecondaryFilters(filters)
          ? <Link href={path} className="text-link inline-flex min-h-8 items-center justify-center text-sm">Сбросить фильтры</Link>
          : null}
      </form>
    </aside>
  );
}
