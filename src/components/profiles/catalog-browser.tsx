"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent, type MouseEvent } from "react";
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from "lucide-react";
import { formatPrice } from "@/catalog/format";
import {
  catalogPath, catalogQuery, catalogUrl, districtGroups, filterProfiles, initialFilters, pageSize, parseCatalogQuery, sorting, type CatalogProfile, type Filters,
} from "@/profiles/catalog";
import { formatPeople } from "@/profiles/format";
import { formats, services } from "@/profiles/mock";
import { Dialog } from "./dialog";
import { ProfileGrid } from "./profile-grid";

type Options = { districts: string[]; landmarks: string[] };

function DistrictPicker({ districts, counts, initial }: { districts: string[]; counts: Map<string, number>; initial: string[] }) {
  const [picked, setPicked] = useState(initial);
  const groups: { title: string; districts: string[] }[] = districtGroups.map((group) => ({
    title: group.title, districts: group.districts.filter((district) => districts.includes(district)),
  }));
  const known = new Set<string>(groups.flatMap((group) => group.districts));
  const remaining = districts.filter((district) => !known.has(district));
  if (remaining.length) groups.push({ title: "Другие районы", districts: remaining });

  function choose(group: readonly string[], active: boolean) {
    setPicked((previous) => active ? [...new Set([...previous, ...group])] : previous.filter((district) => !group.includes(district)));
  }

  return (
    <details className="district-picker" open>
      <summary>Районы Белгорода{picked.length ? <span>{picked.length} выбрано</span> : null}</summary>
      {groups.filter((group) => group.districts.length).map(({ title, districts }) => {
        const total = districts.reduce((count, district) => count + (counts.get(district) ?? 0), 0);
        const checked = districts.every((district) => picked.includes(district));
        return <fieldset className="district-group" aria-label={title} key={title}>
          <label className="district-group-title">
            <input type="checkbox" checked={checked}
              name={districts.length === 1 ? "district" : undefined} value={districts.length === 1 ? districts[0] : undefined}
              ref={(input) => {
              if (input) input.indeterminate = !checked && districts.some((district) => picked.includes(district));
            }} onChange={(event) => choose(districts, event.target.checked)} />
            <span>{title}</span><small aria-hidden="true">{total}</small>
          </label>
          {districts.length > 1 ? districts.map((district) => <label className="district-option" key={district}>
            <input type="checkbox" name="district" value={district} checked={picked.includes(district)}
              onChange={(event) => choose([district], event.target.checked)} />
            <span>{district}</span><small aria-hidden="true">{counts.get(district) ?? 0}</small>
          </label>) : null}
        </fieldset>;
      })}
    </details>
  );
}

function FilterForm({ filters, options, counts, apply }: {
  filters: Filters; options: Options; counts: Map<string, number>; apply: (filters: Filters) => void;
}) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = new URLSearchParams();
    for (const [key, value] of new FormData(event.currentTarget)) {
      if (typeof value === "string") query.append(key, value);
    }
    apply(parseCatalogQuery(query));
  }
  return (
    <form action={catalogPath} className="filters-form" onSubmit={submit}>
      <input type="hidden" name="sort" value={filters.sort} />
      <label className="filter-field">Имя
        <span className="filter-search">
          <Search size={16} aria-hidden="true" />
          <input type="search" className="control" name="q" maxLength={70} defaultValue={filters.q}
            autoComplete="off" placeholder="Поиск по имени" />
        </span>
      </label>
      <fieldset className="filter-section">
        <legend>Расположение</legend>
        <div className="filter-section-fields">
          <DistrictPicker districts={options.districts} counts={counts} initial={filters.districts} />
          <label className="filter-field">Ориентир
            <select className="control catalog-select" name="landmark" defaultValue={filters.landmark}>
              <option value="">Любой ориентир</option>{options.landmarks.map((landmark) => <option key={landmark}>{landmark}</option>)}
            </select>
          </label>
        </div>
      </fieldset>
      <fieldset className="filter-section">
        <legend>Условия встречи</legend>
        <div className="filter-section-fields">
          <label className="filter-field">Формат
            <select className="control catalog-select" name="format" defaultValue={filters.format}>
              <option value="">Любой формат</option>{Object.entries(formats).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
          </label>
          <label className="filter-field">Услуги
            <select className="control catalog-select" name="service" defaultValue={filters.service}>
              <option value="">Все услуги</option>{Object.entries(services).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
          </label>
        </div>
      </fieldset>
      <fieldset className="filter-section">
        <legend>Возраст и цена</legend>
        <div className="filter-section-fields">
          <div className="age-range">
            <label className="filter-field">Лет от<input className="control" name="ageFrom" type="number" inputMode="numeric" min="18" max="99"
              defaultValue={filters.ageFrom} autoComplete="off" /></label>
            <label className="filter-field">Лет до<input className="control" name="ageTo" type="number" inputMode="numeric" min="18" max="99"
              defaultValue={filters.ageTo} autoComplete="off" /></label>
          </div>
          <label className="filter-field">Цена до, ₽
            <input className="control" name="priceTo" type="number" inputMode="numeric" min="0" max="1000000" defaultValue={filters.priceTo} autoComplete="off" />
          </label>
        </div>
      </fieldset>
      <div className="filter-actions"><button type="submit" className="action primary">Показать анкеты</button></div>
    </form>
  );
}

function selectedFilters(filters: Filters): [Exclude<keyof Filters, "districts">, string][] {
  const result: [Exclude<keyof Filters, "districts">, string][] = [];
  if (filters.q) result.push(["q", `Имя: ${filters.q}`]);
  if (filters.landmark) result.push(["landmark", filters.landmark]);
  if (filters.format) result.push(["format", formats[filters.format]]);
  if (filters.service) result.push(["service", services[filters.service]]);
  if (filters.ageFrom) result.push(["ageFrom", `От ${filters.ageFrom} лет`]);
  if (filters.ageTo) result.push(["ageTo", `До ${filters.ageTo} лет`]);
  if (filters.priceTo) result.push(["priceTo", `До ${formatPrice(Number(filters.priceTo) * 100)}`]);
  return result;
}

export function CatalogBrowser({ profiles, options, initial }: { profiles: CatalogProfile[]; options: Options; initial: Filters }) {
  const [filters, setFilters] = useState(initial);
  const [sheet, setSheet] = useState({ open: false, visit: 0 });
  const matches = filterProfiles(profiles, filters);
  const totalPages = Math.max(1, Math.ceil(matches.length / pageSize));
  const page = Math.min(filters.page, totalPages);
  const current = matches.slice((page - 1) * pageSize, page * pageSize);
  const active = selectedFilters(filters);
  const selectionCount = active.length + filters.districts.length;
  const districtCounts = new Map<string, number>();
  for (const profile of filterProfiles(profiles, { ...filters, districts: [] })) {
    districtCounts.set(profile.district, (districtCounts.get(profile.district) ?? 0) + 1);
  }
  const panelKey = catalogQuery({ ...filters, page: 1 }).toString();

  useEffect(() => {
    const readLocation = () => setFilters(parseCatalogQuery(new URLSearchParams(window.location.search)));
    window.addEventListener("popstate", readLocation);
    return () => window.removeEventListener("popstate", readLocation);
  }, []);

  function closeSheet() {
    setSheet((current) => current.open ? { ...current, open: false } : current);
  }

  function update(next: Filters) {
    const href = catalogUrl(next);
    if (href !== window.location.pathname + window.location.search) {
      window.history.pushState(null, "", href);
      setFilters(next);
    }
    closeSheet();
  }

  function follow(event: MouseEvent<HTMLAnchorElement>, next: Filters) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    update(next);
  }

  return (
    <div className="catalog-layout">
      <aside className="catalog-sidebar" aria-label="Фильтры">
        <h2>Фильтры</h2>
        <FilterForm key={panelKey} filters={filters} options={options} counts={districtCounts} apply={update} />
      </aside>
      <section className="catalog-results" aria-labelledby="results-title">
        <div className="catalog-toolbar">
          <h2 id="results-title" aria-live="polite">{formatPeople(matches.length)}</h2>
          <button type="button" className="action show-filters" aria-haspopup="dialog" aria-expanded={sheet.open}
            onClick={() => setSheet((current) => ({ open: true, visit: current.visit + 1 }))}>
            <SlidersHorizontal size={16} aria-hidden="true" />Фильтры{selectionCount ? ` (${selectionCount})` : ""}
          </button>
          <form action={catalogPath} className="sort-form">
            {[...catalogQuery({ ...filters, sort: "newest", page: 1 })].map(([key, value], index) =>
              <input key={`${key}-${index}`} type="hidden" name={key} value={value} />)}
            <label>
              <span className="sr-only">Сортировка</span>
              <select name="sort" className="control catalog-select" value={filters.sort}
                onChange={(event) => update({ ...filters, page: 1, sort: event.target.value as Filters["sort"] })}>
                {Object.entries(sorting).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
            </label>
            <noscript><button className="action" type="submit">Применить</button></noscript>
          </form>
        </div>
        {selectionCount ? <ul className="active-filters" aria-label="Активные фильтры">
          {filters.districts.map((district) => {
            const next = { ...filters, districts: filters.districts.filter((value) => value !== district), page: 1 };
            return <li key={district}><Link className="filter-chip" prefetch={false} href={catalogUrl(next)} onClick={(event) => follow(event, next)}
              aria-label={`Снять фильтр «${district}»`}>{district}<X size={14} aria-hidden="true" /></Link></li>;
          })}
          {active.map(([key, label]) => {
            const next = { ...filters, [key]: initialFilters[key], page: 1 };
            return <li key={key}><Link className="filter-chip" prefetch={false} href={catalogUrl(next)} onClick={(event) => follow(event, next)}
              aria-label={`Снять фильтр «${label}»`}>{label}<X size={14} aria-hidden="true" /></Link></li>;
          })}
          <li><Link href={catalogPath} className="inline-action" onClick={(event) => follow(event, initialFilters)}>Сбросить всё</Link></li>
        </ul> : null}
        {current.length ? <ProfileGrid profiles={current} priority /> : (
          <div className="catalog-empty">
            <h3 className="display-heading">Анкеты не найдены</h3>
            <p>Попробуйте выбрать другой район, убрать часть фильтров или проверить имя.</p>
            <Link href={catalogPath} className="action primary" onClick={(event) => follow(event, initialFilters)}>Сбросить фильтры</Link>
          </div>
        )}
        {totalPages > 1 ? <nav className="pagination" aria-label="Страницы каталога">
          {[...(page > 1 ? [page - 1] : []), page, ...(page < totalPages ? [page + 1] : [])].map((number) => {
            const next = { ...filters, page: number };
            if (page === number) return <span key={number} className="action primary" aria-current="page">{page} из {totalPages}</span>;
            return <Link key={number} className="action" prefetch={false} href={catalogUrl(next)}
              aria-label={number < page ? "Предыдущая страница" : "Следующая страница"}
              onClick={(event) => { follow(event, next); if (event.defaultPrevented) document.getElementById("results-title")?.scrollIntoView(); }}>
              {number < page ? <ChevronLeft size={17} aria-hidden="true" /> : <ChevronRight size={17} aria-hidden="true" />}
            </Link>;
          })}
        </nav> : null}
      </section>
      <Dialog className="filter-sheet" active={sheet.open} aria-labelledby="sheet-title" onDismiss={closeSheet}>
        <div className="sheet-inner">
          <div className="sheet-head"><h2 id="sheet-title">Фильтры</h2>
            <button type="button" className="icon-action" aria-label="Закрыть фильтры" onClick={closeSheet}><X size={20} aria-hidden="true" /></button>
          </div>
          <FilterForm key={`${sheet.visit}:${panelKey}`} filters={filters} options={options} counts={districtCounts} apply={update} />
        </div>
      </Dialog>
    </div>
  );
}
