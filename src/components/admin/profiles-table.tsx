"use client";

import Link from "next/link";
import { useState } from "react";
import { Edit3, Plus, Search, Trash2 } from "lucide-react";
import { formatPrice } from "@/catalog/format";
import { coverPhoto, formatPeople, startingRate } from "@/profiles/format";
import { publications, type Profile, type Publication } from "@/profiles/mock";
import { Dialog } from "@/components/profiles/dialog";
import { Photo } from "@/components/profiles/photo";
import { Toast, useToast } from "@/components/profiles/toast";
import { AdminLoading, useAdmin } from "./store";

export function ProfilesTable({ initialPublication }: { initialPublication: Publication | "" }) {
  const { profiles, error, retry, update } = useAdmin();
  const { message, notify } = useToast();
  const [q, setQ] = useState("");
  const [publication, setPublication] = useState(initialPublication);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [deleting, setDeleting] = useState<string[]>([]);
  const [pending, setPending] = useState(false);
  const search = q.trim().toLocaleLowerCase("ru");
  const items = (profiles ?? []).filter((profile) =>
    (!publication || profile.publication === publication)
    && (!search || `${profile.name} ${profile.landmark} ${profile.district}`.toLocaleLowerCase("ru").includes(search)));
  const allSelected = items.length > 0 && items.every(({ id }) => selected.has(id));

  async function save(change: (previous: Profile[]) => Profile[], text: string) {
    setPending(true);
    try {
      await update(change);
      notify(text);
      return true;
    } catch (error) {
      notify(error instanceof Error ? error.message : "Изменения не сохранены. Попробуйте ещё раз.");
      return false;
    } finally {
      setPending(false);
    }
  }

  function setChecked(id: string, checked: boolean) {
    setSelected((previous) => {
      const next = new Set(previous);
      if (checked) next.add(id); else next.delete(id);
      return next;
    });
  }

  async function applyArchive() {
    if (await save((old) => old.map((p) => selected.has(p.id) ? { ...p, publication: "archived" } : p), "Анкеты перенесены в архив")) {
      setSelected(new Set());
    }
  }

  async function remove() {
    const ids = new Set(deleting);
    if (await save((old) => old.filter((p) => !ids.has(p.id)), "Анкеты удалены")) {
      setDeleting([]);
      setSelected(new Set());
    }
  }

  return (
    <>
      <header className="admin-page-heading"><h1>Анкеты</h1>
        <Link href="/admin/ankety/new" className="action primary"><Plus size={18} aria-hidden="true" />Новая анкета</Link>
      </header>
      {profiles ? <>
        <div className="admin-toolbar">
          <label className="search-field"><Search size={16} aria-hidden="true" /><span className="sr-only">Поиск по анкетам</span>
            <input type="search" name="q" value={q} autoComplete="off" placeholder="Имя, район или ориентир…" onChange={(event) => {
              setQ(event.target.value); setSelected(new Set());
            }} />
          </label>
          <label className="filter-field"><span className="sr-only">Публикация</span>
            <select className="control" value={publication} onChange={(event) => {
              setPublication(event.target.value as Publication | ""); setSelected(new Set());
            }}>
              <option value="">Все публикации</option>
              {Object.entries(publications).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
          </label>
        </div>
        <div className="bulk-toolbar">
          <p aria-live="polite">{selected.size ? `Выбрано: ${selected.size}` : formatPeople(items.length)}</p>
          {selected.size ? <div>
            <button type="button" className="action" disabled={pending} onClick={applyArchive}>В архив</button>
            <button type="button" className="action danger" disabled={pending} onClick={() => setDeleting([...selected])}>Удалить</button>
          </div> : null}
        </div>
        {items.length ? (
          <div className="table-scroll" tabIndex={0} role="region" aria-label="Список анкет">
            <table className="admin-table">
              <caption className="sr-only">Анкеты и статусы публикации</caption>
              <thead><tr>
                <th scope="col"><input type="checkbox" aria-label="Выбрать все анкеты" checked={allSelected}
                  ref={(input) => { if (input) input.indeterminate = !allSelected && selected.size > 0; }}
                  onChange={(event) => setSelected(new Set(event.target.checked ? items.map(({ id }) => id) : []))} /></th>
                <th scope="col">Анкета</th><th scope="col">Ориентир</th><th scope="col">Цена от</th>
                <th scope="col">Публикация</th><th scope="col">Действия</th>
              </tr></thead>
              <tbody>{items.map((profile) => <tr key={profile.id}>
                <td><input type="checkbox" aria-label={`Выбрать анкету «${profile.name}»`} checked={selected.has(profile.id)}
                  onChange={(event) => setChecked(profile.id, event.target.checked)} /></td>
                <th scope="row"><Link href={`/admin/ankety/${profile.id}`} className="table-profile">
                  <Photo photo={coverPhoto(profile)} decorative /><span>{profile.name}, {profile.age || "—"}</span>
                </Link></th>
                <td>{profile.landmark || "—"}</td><td>{formatPrice(startingRate(profile))}</td>
                <td><select className="control table-select" aria-label={`Публикация анкеты «${profile.name}»`} disabled={pending} value={profile.publication}
                  onChange={(event) => {
                    const publication = event.target.value as Publication;
                    if (publication === "published" && (!profile.photos.length || !profile.phone || profile.age < 18)) {
                      notify("Для публикации добавьте фото, телефон и возраст в редакторе.");
                      return;
                    }
                    void save((old) => old.map((p) => p.id === profile.id ? { ...p, publication } : p), "Статус изменён");
                  }}>
                  {Object.entries(publications).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                </select></td>
                <td><div className="table-actions">
                  <Link className="icon-action" href={`/admin/ankety/${profile.id}`} aria-label={`Редактировать анкету «${profile.name}»`}><Edit3 size={16} aria-hidden="true" /></Link>
                  <button type="button" className="icon-action danger" aria-label={`Удалить анкету «${profile.name}»`} disabled={pending} onClick={() => setDeleting([profile.id])}><Trash2 size={16} aria-hidden="true" /></button>
                </div></td>
              </tr>)}</tbody>
            </table>
          </div>
        ) : <div className="admin-empty"><p>По заданным условиям ничего не найдено.</p>
          <button type="button" className="action" onClick={() => { setQ(""); setPublication(""); }}>Сбросить фильтры</button></div>}
      </> : <AdminLoading error={error} retry={retry} />}
      {deleting.length ? <Dialog onDismiss={() => { if (!pending) setDeleting([]); }} aria-labelledby="delete-title" className="admin-dialog">
        <div className="dialog-content"><h2 id="delete-title">{deleting.length === 1 ? "Удалить анкету?" : `Удалить ${formatPeople(deleting.length)}?`}</h2>
          <p>Восстановить удалённые анкеты нельзя.</p>
          <div className="dialog-actions">
            <button autoFocus type="button" className="action" disabled={pending} onClick={() => setDeleting([])}>Отмена</button>
            <button type="button" className="action danger" disabled={pending} onClick={remove}>{pending ? "Удаляем…" : "Удалить"}</button>
          </div>
        </div>
      </Dialog> : null}
      <Toast message={message} />
    </>
  );
}
