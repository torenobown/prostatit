"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ArrowLeft, Plus, Save, Trash2 } from "lucide-react";
import { normalizePhone } from "@/profiles/format";
import { blankProfile, profileErrors, profileSlug } from "@/profiles/editor";
import { formats, hairRemoval, publications, services, type Profile, type Rate } from "@/profiles/mock";
import { Dialog } from "@/components/profiles/dialog";
import { Toast, useToast } from "@/components/profiles/toast";
import { PhotoEditor } from "./photo-editor";
import { AdminLoading, useAdmin } from "./store";

export function ProfileEditor({ id }: { id: string }) {
  const { profiles, error, retry } = useAdmin();
  if (!profiles) return <><h1 className="admin-page-heading">Редактор анкеты</h1><AdminLoading error={error} retry={retry} /></>;
  const profile = profiles.find((item) => item.id === id);
  if (!profile && id !== "new") return <div className="admin-empty">
    <h1>Анкета не найдена</h1><Link href="/admin/ankety" className="inline-action">К списку анкет</Link>
  </div>;
  return <EditorForm key={id} profile={profile} profiles={profiles} />;
}

function FormField({ id, label, error, children }: { id: string; label: string; error?: string; children: ReactNode }) {
  return <div className="edit-field">
    <label htmlFor={`edit-${id}`}>{label}</label>{children}
    {error ? <p id={`error-${id}`} className="field-error">{error}</p> : null}
  </div>;
}

function EditorForm({ profile, profiles }: { profile?: Profile; profiles: Profile[] }) {
  const router = useRouter();
  const { update } = useAdmin();
  const { message, notify } = useToast();
  const [draft, setDraft] = useState(() => profile ?? blankProfile());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function change<K extends keyof Profile>(key: K, value: Profile[K]) {
    setDraft((old) => ({ ...old, [key]: value }));
    setErrors((old) => old[key] ? { ...old, [key]: "" } : old);
    setDirty(true);
  }

  const fieldProps = (key: string) => ({
    id: `edit-${key}`, name: key, className: "control", autoComplete: "off",
    "aria-invalid": errors[key] ? true : undefined,
    "aria-describedby": errors[key] ? `error-${key}` : undefined,
  });

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = {
      ...draft, name: draft.name.trim(), slug: draft.slug.trim() || profileSlug(draft.name),
      phone: normalizePhone(draft.phone),
      photos: draft.photos.map((photo, i) => ({ ...photo, alt: `${draft.name.trim()}, фото ${i + 1}` })),
    };
    const found = profileErrors(next, profiles);
    setErrors(found);
    if (Object.keys(found).length) {
      requestAnimationFrame(() => form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
      return;
    }
    setSaving(true);
    try {
      const items = await update((items) => {
        const [issue] = Object.values(profileErrors(next, items));
        if (issue) throw new Error(issue);
        return items.some((item) => item.id === next.id)
          ? items.map((item) => item.id === next.id ? next : item)
          : [next, ...items];
      });
      setDraft(items.find(({ id }) => id === next.id) ?? next);
      setDirty(false);
      notify("Анкета сохранена");
      if (!profile) router.replace(`/admin/ankety/${next.id}`);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Не удалось сохранить анкету. Повторите попытку.");
    } finally {
      setSaving(false);
    }
  }

  function changeRate(id: string, patch: Partial<Rate>) {
    change("rates", draft.rates.map((rate) => rate.id === id ? { ...rate, ...patch } : rate));
  }

  return (
    <>
      <button type="button" className="inline-action" onClick={() => {
        if (dirty) setConfirmExit(true); else router.push("/admin/ankety");
      }}><ArrowLeft size={17} aria-hidden="true" />К списку анкет</button>
      <header className="admin-page-heading"><h1>{profile ? `Анкета · ${profile.name}` : "Новая анкета"}</h1></header>
      <form className="editor-form" ref={form} noValidate onSubmit={save}>
        <section className="editor-block" aria-labelledby="main-fields">
          <h2 id="main-fields">Основное</h2>
          <div className="editor-fields">
            {([
              ["name", "Имя", 50], ["slug", "Адрес анкеты", 80], ["phone", "Телефон", 30],
              ["district", "Район", 70], ["landmark", "Ориентир", 70], ["schedule", "График", 70],
              ["measurements", "Параметры", 50], ["hair", "Цвет волос", 50],
            ] as const).map(([key, label, max]) =>
              <FormField key={key} id={key} label={label} error={errors[key]}>
                <input {...fieldProps(key)} type={key === "phone" ? "tel" : "text"} maxLength={max}
                  placeholder={key === "slug" ? "По имени…" : undefined}
                  value={draft[key]} onChange={(event) => change(key, event.target.value)} />
              </FormField>)}
            {([["age", "Возраст", 18, 99], ["height", "Рост, см", 100, 240], ["weight", "Вес, кг", 30, 250]] as const).map(([key, label, min, max]) =>
              <FormField key={key} id={key} label={label} error={errors[key]}>
                <input {...fieldProps(key)} type="number" inputMode="numeric" min={min} max={max}
                  value={draft[key] || ""} onChange={(event) => change(key, Math.trunc(Number(event.target.value)))} />
              </FormField>)}
            <FormField id="publication" label="Публикация"><select {...fieldProps("publication")} value={draft.publication}
              onChange={(event) => change("publication", event.target.value as Profile["publication"])}>
              {Object.entries(publications).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select></FormField>
            <FormField id="hairRemoval" label="Депиляция"><select {...fieldProps("hairRemoval")} value={draft.hairRemoval ?? ""}
              onChange={(event) => change("hairRemoval", (event.target.value || undefined) as Profile["hairRemoval"])}>
              <option value="">Не указана</option>
              {Object.entries(hairRemoval).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select></FormField>
            <div className="checkbox-options">
              <label><input type="checkbox" checked={draft.tattoos} onChange={(event) => change("tattoos", event.target.checked)} />Татуировки</label>
            </div>
          </div>
          <FormField id="description" label="Описание" error={errors.description}>
            <textarea {...fieldProps("description")} rows={4} maxLength={2000}
              value={draft.description} onChange={(event) => change("description", event.target.value)} />
          </FormField>
        </section>
        <section className="editor-block" aria-labelledby="edit-services">
          <h2 id="edit-services">Услуги и формат</h2>
          <fieldset className="checkbox-options editor-checks">
            <legend>Формат</legend>
            {(Object.keys(formats) as Profile["formats"]).map((key) => <label key={key}>
              <input type="checkbox" checked={draft.formats.includes(key)}
                aria-invalid={Boolean(errors.formats)} aria-describedby={errors.formats ? "error-formats" : undefined}
                onChange={(event) => change("formats", event.target.checked ? [...draft.formats, key] : draft.formats.filter((format) => format !== key))} />
              {formats[key]}
            </label>)}
            {errors.formats ? <p className="field-error" id="error-formats">{errors.formats}</p> : null}
          </fieldset>
          <fieldset className="checkbox-options editor-checks">
            <legend>Услуги</legend>
            {(Object.keys(services) as Profile["services"]).map((key) => <label key={key}>
              <input type="checkbox" checked={draft.services.includes(key)}
                onChange={(event) => change("services", event.target.checked ? [...draft.services, key] : draft.services.filter((service) => service !== key))} />
              {services[key]}
            </label>)}
          </fieldset>
        </section>
        <section className="editor-block" aria-labelledby="edit-price">
          <div className="editor-section-head"><h2 id="edit-price">Прайс</h2>
            <button type="button" className="action" onClick={() => change("rates", [
              ...draft.rates, { id: crypto.randomUUID(), label: "", apartment: null, outcall: null },
            ])}><Plus size={16} aria-hidden="true" />Добавить строку</button>
          </div>
          {draft.rates.map((rate, index) => <div key={rate.id} className="rate-row">
            <label className="filter-field">Время<input className="control" name={`rate-${index}-label`} maxLength={60}
              aria-invalid={Boolean(errors.rates)} aria-describedby={errors.rates ? "error-rates" : undefined}
              autoComplete="off" value={rate.label} onChange={(event) => changeRate(rate.id, { label: event.target.value })} /></label>
            {(["apartment", "outcall"] as const).map((format) => <label key={format} className="filter-field">{formats[format]}, ₽
              <input className="control" name={`rate-${index}-${format}`} type="number" inputMode="decimal" max="1000000" min="0.01" step="0.01"
                autoComplete="off" aria-invalid={Boolean(errors.rates)} aria-describedby={errors.rates ? "error-rates" : undefined}
                value={rate[format] === null ? "" : rate[format] / 100}
                onChange={(event) => changeRate(rate.id, { [format]: event.target.value ? Math.round(Number(event.target.value) * 100) : null })} />
            </label>)}
            <button type="button" className="icon-action danger" aria-label={`Удалить строку прайса ${index + 1}`}
              onClick={() => change("rates", draft.rates.filter(({ id }) => id !== rate.id))}><Trash2 size={17} aria-hidden="true" /></button>
          </div>)}
          {errors.rates ? <p className="field-error" id="error-rates" role="alert">{errors.rates}</p> : null}
        </section>
        <section className="editor-block" aria-labelledby="edit-gallery">
          <h2 id="edit-gallery">Фотографии</h2>
          <PhotoEditor photos={draft.photos} coverId={draft.coverId} error={errors.photos} onProcessing={setProcessing}
            onChange={(photos, coverId) => { change("photos", photos); change("coverId", coverId); }} />
        </section>
        <div className="editor-save">
          <button type="submit" className="action primary" disabled={saving || processing}>
            <Save size={17} aria-hidden="true" />{saving ? "Сохраняем…" : "Сохранить анкету"}
          </button>
        </div>
      </form>
      {confirmExit ? <Dialog onDismiss={() => setConfirmExit(false)} className="admin-dialog" aria-labelledby="leave-title">
        <div className="dialog-content"><h2 id="leave-title">Выйти из редактора?</h2><p>Несохранённые изменения пропадут.</p>
          <div className="dialog-actions">
            <button type="button" autoFocus className="action" onClick={() => setConfirmExit(false)}>Продолжить правки</button>
            <button type="button" className="action danger" onClick={() => { setDirty(false); router.push("/admin/ankety"); }}>Выйти</button>
          </div>
        </div>
      </Dialog> : null}
      <Toast message={message} />
    </>
  );
}
