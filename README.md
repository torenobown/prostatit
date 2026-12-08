# Медиа-каталог

SSR-каталог на Next.js App Router, TypeScript (strict) и Tailwind CSS. PostgreSQL хранит исходные данные, а Meilisearch обслуживает полнотекстовый и фасетный поиск. Страницы каталога, GET-форма и пагинация работают с отключённым JavaScript.

## Запуск

Для локального запуска нужны Node.js 22.23.5 или актуальный выпуск Node.js 24 LTS (от 24.22.3), а также Docker Engine с Compose V2.

На Windows, если `docker` не распознаётся, установите [Docker Desktop для Windows](https://docs.docker.com/desktop/setup/install/windows-install/) с движком WSL 2. Если WSL отсутствует, выполните `wsl --install --no-distribution` в терминале от имени администратора и перезагрузите компьютер. Запустите Docker Desktop, дождитесь запуска движка и откройте новый терминал. Команда `docker info` должна показать раздел `Server`.

В корне проекта выполните команды запуска.

```sh
npm run env:init
npm run cms:env
docker compose up --build -d
```

Откройте [http://localhost:8080](http://localhost:8080). Сервис `bootstrap` применит миграции, подготовит Payload и настроит индекс поиска до старта приложения. В новый каталог добавляются демонстрационные анкеты. Caddy принимает запросы на адресе из `HTTP_BIND` и порте из `HTTP_PORT`.

Для импорта используйте PostgreSQL. После записи городов, категорий и объявлений со статусом `published` пересоберите индекс:

```sh
docker compose run --rm bootstrap npm run search:reindex
```

Команда читает опубликованные записи из согласованного снимка PostgreSQL пакетами по 500, ждёт завершения задач Meilisearch и атомарно заменяет рабочий индекс. Изменения публикаций становятся видны в поиске после пересборки. При импорте обновляйте `updated_at` для корректного `lastmod`.

Для изображений задайте существующий S3-совместимый бакет и его параметры в `.env`. Поле `listing_images.object_key` содержит ключ объекта в этом бакете. imgproxy получает доступ к одному бакету и отдаёт подписанные варианты в WebP через `/media/`. `SITE_URL` задаёт публичный адрес для метаданных и sitemap. Для публикации укажите HTTPS-адрес за TLS-прокси. В каркасе Redis поднят отдельным сервисом с паролем и постоянным томом.

Локальные проверки:

```sh
npm ci
npm run lint
npm run build
npm run typecheck
```

## Структура

```text
src/
  app/(frontend)/           публичный сайт и прежняя админка
  app/(payload)/cms/        панель Payload
  app/api/cms/             API Payload
  app/sitemap.xml/           индекс карты сайта
  app/sitemaps/[file]/       XML-чанки карточек
  app/robots.ts              robots.txt
  catalog/                   запросы PostgreSQL, поиск, URL и подпись медиа
  components/                серверные компоненты и GET-форма фильтров
  db/                        схема Drizzle и пул PostgreSQL
  search/                    модель документа и настройки Meilisearch
drizzle/                     SQL-миграция и снимок схемы
infra/                       Caddyfile
scripts/                     генерация .env, миграция и переиндексация
Dockerfile
docker-compose.yml
```

| URL | Назначение |
|---|---|
| `/` | Все объявления и переходы по городам |
| `/{city}` | Объявления города и категории |
| `/{city}/{category}` | Категория в городе и её фасеты |
| `/{city}/{category}/{tag}` | Посадочная страница тега |
| `/listing/{city}/{slug}` | Карточка |
| `?q=…&min=…&max=…&sort=…&f=format:visit&page=2` | Фильтры и пагинация |

У страниц с вторичными фильтрами canonical ведёт на чистую посадочную и выставляется `noindex, follow`. У чистой пагинации свой canonical. У посадочных с менее чем тремя результатами тоже стоит `noindex, follow`. Карточки и листинги отдают JSON-LD в HTML. Sitemap разбит на XML-чанки по 1000 карточек.

## PostgreSQL

```mermaid
erDiagram
  CITIES ||--o{ LISTINGS : city
  CATEGORIES ||--o{ LISTINGS : category
  CATEGORIES ||--o{ TAGS : defines
  CATEGORIES ||--o{ FACETS : defines
  FACETS ||--o{ FACET_VALUES : offers
  LISTINGS ||--o{ LISTING_TAGS : has
  TAGS ||--o{ LISTING_TAGS : labels
  LISTINGS ||--o{ LISTING_FACET_VALUES : has
  FACET_VALUES ||--o{ LISTING_FACET_VALUES : classifies
  LISTINGS ||--o{ LISTING_IMAGES : contains
```

| Таблица | Основные поля и ограничения |
|---|---|
| `cities`, `categories` | UUID, уникальный `slug`, имя |
| `listings` | UUID, город, категория, уникальный `(city_id, slug)`, тип `service/product`, статус, заголовок, описание, цена в копейках, пара координат и даты |
| `tags` | Категория, `slug` и имя. На тег можно вести отдельной ссылкой |
| `facets`, `facet_values` | Фасет внутри категории и его варианты, например формат услуги и «С выездом» |
| `listing_tags`, `listing_facet_values` | Связи многие ко многим. Составные внешние ключи проверяют, что карточка и значение принадлежат одной категории |
| `listing_images` | Ключ объекта, alt, размер оригинала и позиция в карточке |

## Meilisearch

Индекс `listings` хранит один документ на опубликованную карточку. Первичный ключ `id` совпадает с UUID в PostgreSQL.

| Назначение | Поля |
|---|---|
| Полнотекстовый поиск | `title`, `categoryName`, `cityName`, `description` |
| Фильтрация | `citySlug`, `categorySlug`, `tags[]`, `facetValues[]`, `priceMinor`, `_geo` |
| Сортировка | `publishedAt` (Unix, мс), `priceMinor`, `id`, `_geo` |
| Данные для выдачи | `id`, `slug`, `title`, `citySlug`, `cityName`, `categoryName`, `priceMinor`, `cover` |

`facetValues` хранит пары вида `format:visit`. Несколько значений одного фасета объединяются через OR, разные фасеты через AND. Счётчики относятся к текущей выборке. По умолчанию поиск ранжирует по релевантности, затем по дате публикации. Выбранная сортировка по цене или дате получает приоритет. `_geo` имеет форму `{ lat, lng }` и поддерживает `_geoRadius` и сортировку по `_geoPoint`. Выдача ограничена первыми 1000 результатами.

Справка по используемым настройкам: [Next.js standalone](https://nextjs.org/docs/app/api-reference/config/next-config-js/output), [Meilisearch geo search](https://specs.meilisearch.dev/specifications/text/0059-geo-search.html), [imgproxy и S3](https://docs.imgproxy.net/latest/image_sources/amazon_s3).
## Панель управления

Откройте [Панель Payload](http://localhost:8080/cms). Для первого входа используются `CMS_OWNER_EMAIL` и `CMS_OWNER_PASSWORD` из локального `.env`. Перед передачей сайта смените пароль в профиле владельца. Редактора можно добавить в разделе «Сотрудники».

- В «Анкетах» можно менять описание, услуги, тарифы, статус публикации и порядок фото. Цены вводятся в рублях. Отметьте нужное фото как обложку.
- В «Настройках сайта» владелец может менять название, общий телефон, график, текст контактов и SEO главной.

### Перенос существующего каталога

Payload хранит данные в отдельной базе `catalog_cms` в том же PostgreSQL. Первый запуск создаёт её, применяет миграции и подготавливает учётную запись владельца. Существующий каталог работает из исходной базы до переключения.

```sh
docker compose run --rm bootstrap npm run cms:import
docker compose run --rm bootstrap npm run cms:import -- --activate
```

Первая команда копирует анкеты, фотографии и тарифы в Payload для проверки. Вторая повторно сверяет исходные данные и переключает каталог на CMS. Адреса публичных анкет сохраняются. После переключения `/admin` ведёт в `/cms`.

Для переноса на сервер сохраните обе базы PostgreSQL и том `payload-media`, если фото хранятся локально. При настройке S3 до переноса фотографии загружаются в бакет с префиксом `payload`. Для публичного сайта задайте HTTPS-адрес в `SITE_URL` и сохраните `PAYLOAD_SECRET` в конфигурации сервера.

