import path from "node:path";
import { ValidationError, type Access, type CollectionConfig, type Field, type GlobalConfig } from "payload";
import { profileErrors, profileSlug } from "../profiles/editor";
import { normalizePhone } from "../profiles/format";
import { formats, hairRemoval, publications, services } from "../profiles/mock";
import { defaultSiteSettings } from "./defaults";
import { toCatalogProfile } from "./mapping";
import type { ManagedProfile } from "./payload-types";

const staff: Access = ({ req }) => Boolean(req.user);
const owner: Access = ({ req }) => req.user?.role === "owner";
const account: Access = ({ req }) => req.user?.role === "owner" || (req.user ? { id: { equals: req.user.id } } : false);
const options = (values: Record<string, string>) => Object.entries(values).map(([value, label]) => ({ value, label }));

export const Staff: CollectionConfig = {
  slug: "cms-users",
  labels: { singular: "Сотрудник", plural: "Сотрудники" },
  auth: { maxLoginAttempts: 7, lockTime: 5 * 60_000, tokenExpiration: 8 * 60 * 60 },
  admin: { useAsTitle: "email", group: "Управление", hidden: ({ user }) => user?.role !== "owner" },
  access: {
    read: account, create: owner, update: account,
    delete: ({ req }) => req.user?.role === "owner" ? { id: { not_equals: req.user.id } } : false,
  },
  fields: [{
    name: "role", label: "Роль", type: "select", required: true, defaultValue: "editor",
    options: options({ owner: "Владелец", editor: "Редактор" }),
    access: {
      create: ({ req }) => req.user?.role === "owner",
      update: ({ req, id }) => req.user?.role === "owner" && id != null && id !== req.user.id,
    },
  }],
};

const publishedImage: Access = async ({ req }) => {
  if (req.user) return true;
  const filename = req.routeParams?.filename;
  if (typeof filename !== "string") return false;
  const { docs: [image] } = await req.payload.find({
    collection: "cms-media", where: { filename: { equals: filename } }, depth: 0,
    limit: 1, select: { filename: true }, overrideAccess: true,
  });
  if (!image) return false;
  const result = await req.payload.count({
    collection: "profiles", overrideAccess: true,
    where: { and: [{ publication: { equals: "published" } }, { "photos.image": { equals: image.id } }] },
  });
  return result.totalDocs > 0;
};

export const Media: CollectionConfig = {
  slug: "cms-media",
  labels: { singular: "Фотография", plural: "Фотографии" },
  typescript: { interface: "ManagedImage" },
  admin: { group: "Содержимое" },
  access: { read: publishedImage, create: staff, update: staff, delete: owner },
  hooks: {
    beforeDelete: [async ({ id, req }) => {
      const { totalDocs } = await req.payload.count({
        collection: "profiles", where: { "photos.image": { equals: id } }, overrideAccess: true, req,
      });
      if (totalDocs) throw new ValidationError({ errors: [{ path: "filename", message: "Сначала уберите фото из анкет." }] });
    }],
  },
  upload: {
    staticDir: path.join(process.cwd(), "payload-media"),
    mimeTypes: ["image/jpeg", "image/png", "image/webp", "image/avif"],
    formatOptions: { format: "webp", options: { quality: 87 } },
    resizeOptions: { width: 1600, height: 2000, fit: "inside", withoutEnlargement: true },
  },
  fields: [
    { type: "text", name: "alt", label: "Описание фото", required: true, maxLength: 150 },
    { type: "text", name: "legacyKey", unique: true, admin: { hidden: true } },
  ],
};

const defaultRates = [{ label: "Час" }, { label: "2 часа" }, { label: "Ночь" }];
const prices: Field[] = [
  { type: "text", name: "label", label: "Период", required: true, maxLength: 60 },
  { type: "number", name: "apartment", label: "Апартаменты, ₽", min: .01, max: 1_000_000 },
  { type: "number", name: "outcall", label: "Выезд, ₽", min: .01, max: 1_000_000 },
];

export const Profiles: CollectionConfig = {
  slug: "profiles",
  labels: { singular: "Анкета", plural: "Анкеты" },
  typescript: { interface: "ManagedProfile" },
  admin: {
    useAsTitle: "name", group: "Содержимое", defaultColumns: ["name", "publication", "district", "updatedAt"],
  },
  access: {
    read: ({ req }) => req.user ? true : { publication: { equals: "published" } },
    create: staff, update: staff, delete: staff,
  },
  hooks: {
    beforeValidate: [({ data, originalDoc }) => {
      if (!data) return;
      const row = { ...originalDoc, ...data } as Partial<ManagedProfile>;
      if (!row.slug?.trim() && row.name) row.slug = originalDoc?.slug ?? profileSlug(row.name);
      if (row.phone) row.phone = normalizePhone(row.phone);
      const errors = profileErrors(toCatalogProfile(row), []);
      if ((row.photos?.filter((photo) => photo.cover).length ?? 0) > 1) errors.photos = "Отметьте только одну обложку.";
      if (Object.keys(errors).length) {
        throw new ValidationError({ collection: "profiles", errors: Object.entries(errors).map(([path, message]) => ({ path, message })) });
      }
      return { ...data, slug: row.slug, phone: row.phone };
    }],
  },
  fields: [
    { type: "text", name: "legacyId", unique: true, admin: { hidden: true } },
    { type: "date", name: "listedAt", required: true, defaultValue: () => new Date().toISOString(), index: true, admin: { hidden: true } },
    {
      name: "publication", label: "Публикация", type: "select", required: true, defaultValue: "draft",
      options: options(publications), index: true, admin: { position: "sidebar" },
    },
    {
      type: "tabs",
      tabs: [
        { label: "Анкета", fields: [
          { type: "text", name: "name", label: "Имя", required: true, maxLength: 50 },
          { type: "text", name: "slug", label: "Адрес анкеты", required: true, unique: true, maxLength: 80,
            admin: { description: "Можно оставить пустым при создании. Адрес заполнится по имени." } },
          { type: "text", name: "phone", label: "Телефон", maxLength: 30 },
          { type: "row", fields: [
            { type: "text", name: "district", label: "Район", maxLength: 70 },
            { type: "text", name: "landmark", label: "Ориентир", maxLength: 70 },
            { type: "text", name: "schedule", label: "График", maxLength: 70 },
          ] },
          { type: "row", fields: [
            { type: "number", name: "age", label: "Возраст" },
            { type: "number", name: "height", label: "Рост, см" },
            { type: "number", name: "weight", label: "Вес, кг" },
          ] },
          { type: "row", fields: [
            { type: "text", name: "measurements", label: "Параметры", maxLength: 50 },
            { type: "text", name: "hair", label: "Цвет волос", maxLength: 50 },
            { type: "select", name: "hairRemoval", label: "Депиляция", options: options(hairRemoval) },
          ] },
          { type: "checkbox", name: "tattoos", label: "Есть татуировки" },
          { type: "textarea", name: "description", label: "Описание", maxLength: 2000 },
        ] },
        { label: "Услуги и цены", fields: [
          { type: "select", name: "formats", label: "Форматы встреч", hasMany: true, options: options(formats) },
          { type: "select", name: "services", label: "Услуги", hasMany: true, options: options(services) },
          { type: "array", name: "rates", label: "Прайс", defaultValue: defaultRates, fields: prices,
            labels: { singular: "Тариф", plural: "Тарифы" } },
        ] },
        { label: "Фотографии", fields: [
          { type: "array", name: "photos", label: "Галерея", maxRows: 10, labels: { singular: "Фото", plural: "Фотографии" },
            admin: { description: "Перетащите строки, чтобы изменить порядок. Если обложка не выбрана, в каталоге появится первое фото." },
            fields: [
              { type: "upload", name: "image", label: "Файл", relationTo: "cms-media", required: true },
              { type: "checkbox", name: "cover", label: "Обложка анкеты" },
            ] },
        ] },
      ],
    },
  ],
};

export const Settings: GlobalConfig = {
  slug: "site-settings",
  label: "Настройки сайта",
  typescript: { interface: "SiteSettings" },
  admin: { group: "Содержимое" },
  access: { read: staff, update: owner },
  fields: [
    { type: "text", name: "brandName", label: "Название сайта", defaultValue: defaultSiteSettings.brandName, required: true, maxLength: 40 },
    { type: "text", name: "agencyPhone", label: "Общий телефон", defaultValue: defaultSiteSettings.agencyPhone, required: true, maxLength: 30,
      validate: (value: string | null | undefined) => /^\+[1-9]\d{9,14}$/.test(normalizePhone(value ?? "")) || "Введите телефон в международном формате." },
    { type: "text", name: "schedule", label: "График работы", defaultValue: defaultSiteSettings.schedule, required: true, maxLength: 70 },
    { type: "textarea", name: "contactsIntro", label: "Текст на странице контактов", defaultValue: defaultSiteSettings.contactsIntro, required: true, maxLength: 400 },
    { type: "text", name: "catalogHeading", label: "Заголовок на главной", defaultValue: defaultSiteSettings.catalogHeading, required: true, maxLength: 90 },
    { type: "text", name: "seoTitle", label: "SEO-заголовок главной", defaultValue: defaultSiteSettings.seoTitle, required: true, maxLength: 100 },
    { type: "textarea", name: "seoDescription", label: "SEO-описание главной", defaultValue: defaultSiteSettings.seoDescription, required: true, maxLength: 250 },
  ],
};
