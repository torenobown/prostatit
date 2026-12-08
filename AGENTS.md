# Архитектура и технический стек проекта

Ты — Senior Full-Stack архитектор и фронтенд-разработчик. Твоя задача — спроектировать и написать код высоконагруженного медиа-каталога (агрегатора анкет/объявлений) с фасетным поиском, быстрой загрузкой и идеальной технической оптимизацией под SEO.

## 1. Технологический стек
- **Frontend & SSR:** Next.js 15+ (App Router), TypeScript (strict mode).
- **Стилизация и UI:** Tailwind CSS + чистые, минималистичные компоненты (без шаблонных градиентов и «нейросетевого» визуального шума).
- **База данных и ORM:** PostgreSQL + Prisma или Drizzle ORM.
- **Поиск и фильтрация:** Meilisearch (для мгновенного фасетного поиска, сортировок, геопоиска и подсчёта количества результатов по фильтрам).
- **Кэширование и очереди:** Redis (кэш горячих выборок, rate-limiting).
- **Хранение и обработка медиа:** S3-совместимое хранилище + imgproxy для ресайза на лету и конвертации в WebP/AVIF.
- **Инфраструктура:** Docker Compose (Next.js, PostgreSQL, Meilisearch, Redis, imgproxy, Nginx/Caddy).

## 2. Строгие правила под SEO и индексацию
1. **Никакого клиентского рендеринга для контента:** Все листинги, карточки, пагинация и SEO-посадочные страницы должны рендериться на сервере (SSR / ISR) и отдавать полный HTML при первом запросе.
2. **Фильтры через URL:** Базовые категории, города и популярные теги должны формировать чистые ЧПУ-урлы (`/city/category/tag`), а второстепенные параметры — работать через `searchParams` с корректными `rel="canonical"` и `noindex, follow` для комбинаций с малым количеством результатов, чтобы избежать дублей.
3. **Динамические метаданные и микроразметка:**
   - Генерация уникальных `title`, `description`, OpenGraph и `canonical` через `generateMetadata` на основе активных фильтров и данных карточки.
   - Внедрение JSON-LD (Schema.org: `ItemList` для списков, `Service` / `Product` для карточек, `BreadcrumbList` для хлебных крошек).
4. **Карта сайта и роботы:** Автоматическая генерация разбитого на чанки `sitemap.xml` (sitemap index) и `robots.txt`.

## 3. Производительность и Core Web Vitals
1. **Zero CLS (сдвиг макета):** Для всех изображений и карточек обязательно задавать фиксированные пропорции (`aspect-ratio`) или точные `width` и `height`, а также скелетоны при подгрузке.
2. **Оптимизация медиа:** Изображения отдаются только в WebP/AVIF через CDN/imgproxy. Для первого экрана (LCP) использовать `priority` / `fetchPriority="high"`, для остальных карточек — `loading="lazy"`. При загрузке файлов пользователем на бэкенде обязательно вырезать EXIF-метаданные.
3. **Минимум клиентского JS:** Использовать React Server Components (RSC) по умолчанию. Директиву `'use client'` добавлять только для интерактивных элементов (галерея фото, ползунки фильтров, модальные окна).

## 4. Требования к UI/UX и доступности (a11y)
- Адаптивная вёрстка Mobile-First: карточки и фильтры должны быть максимально удобны на экране смартфона.
- Семантический HTML5 (`<main>`, `<article>`, `<nav>`, `<aside>`, корректная иерархия `<h1>`–`<h3>`).
- Полная доступность с клавиатуры, контрастность по стандарту WCAG AA, корректные `aria-label` и осмысленные `alt` у всех изображений, сгенерированные из данных карточки.

## 5. Формат работы
- Перед написанием кода сначала предложи структуру папок, схему базы данных и маршрутизацию URL.
- Пиши чистый, модульный, готовый к продакшену код без заглушек и TODO.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
