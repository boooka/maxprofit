# MaxProfit Store

Vibe-coded интернет-магазин на React.

## Возможности

- 🏠 Лендинг с анимациями, каталог на главной (табличный вид), блок способов оплаты, «О нас»
- 📦 Каталог товаров (до 100 шт): на странице `/catalog` — переключение вида «Сетка» / «Таблица»
- 🛒 Корзина (сохраняется в `localStorage` при обновлении страницы) и оформление заказа
- 💳 Оплата: банковская карта (Stripe), USDT
- 🚚 Доставка: до двери (адрес с проверкой Nominatim) или постомат (Omniva / DPD) — выбор города и пункта выдачи, после выбора показывается карта
- 📞 Валидация телефона и адреса при оформлении
- 🌐 3 языка: русский, английский, литовский
- ⚙️ Админ-панель: доступ только по прямой ссылке `/admin` (в меню кнопки нет). Управление товарами (загрузка изображений на сервер), просмотр заказов и данных Stripe
- ✨ Плавная прокрутка с анимациями (Framer Motion)

## Шаги для запуска

### Шаг 1. Установка Node.js

- Скачайте [Node.js 18+](https://nodejs.org) (LTS)
- Или через winget: `winget install OpenJS.NodeJS.LTS`
- Проверка: `node -v` и `npm -v`

### Шаг 2. Установка зависимостей

```bash
cd maxprofit
npm install
```

### Шаг 3. Настройка (опционально)

- Скопируйте `.env.example` в `.env`
- Для оплаты картами: добавьте `STRIPE_SECRET_KEY=sk_test_...` из [Stripe Dashboard](https://dashboard.stripe.com/test/apikeys)
- В продакшене обязательно задайте в `.env`: `ADMIN_PASSWORD` (мин. 8 символов), `JWT_SECRET`, `CORS_ORIGIN`, `ALLOWED_ORIGINS` — см. `.env.example` и [SECURITY.md](SECURITY.md)

### Шаг 4. Запуск

```bash
npm run start
```

Откроются:
- **Сайт:** http://localhost:5173
- **API:** http://localhost:3001

### Шаг 5. Первый вход в админку

- Перейдите по прямой ссылке: http://localhost:5173/admin (в навигации сайта кнопки нет)
- Пароль по умолчанию: `admin123` (в продакшене задайте свой в `ADMIN_PASSWORD`)
- Товары: загрузка изображений на сервер (`server/uploads/`), либо используйте демо из `server/db.json`

---

## Дополнительно

### Запуск в отдельных терминалах

```bash
# Терминал 1 — фронтенд
npm run dev

# Терминал 2 — API
npm run server
```

### Если API возвращает 404

Убедитесь, что бэкенд запущен. Или добавьте в `.env`:
```
VITE_API_URL=http://localhost:3001
```
и перезапустите `npm run dev`.

### Сборка для продакшена

```bash
npm run build
```

Готовые файлы будут в папке `dist/`.

### Логирование ошибок

Ошибки пишутся в консоль и в файл `server/logs/error.log`. Уровни: ERROR, WARN, INFO.

### Обновление пунктов выдачи DPD

Пункты DPD хранятся в `server/dpd-points.json`. Список берётся из статического JSON DPD Baltics (авторизация не нужна):

```bash
node server/scripts/fetch-dpd-lockers.js
```

Скрипт загружает данные с https://dpdbaltics.com/PickupParcelShopData.json и сохраняет их в `server/dpd-points.json`. Опция `--raw` сохраняет сырой ответ в `server/dpd-lockers-raw.json`.

## Stripe (оплата картами)

Подробнее в **Шаге 3** выше. Тестовые карты: `4242 4242 4242 4242` (успех), `4000 0000 0000 9995` (отказ).

## Админ-панель

- URL: `/admin` (только по прямой ссылке)
- Пароль по умолчанию: `admin123`; в продакшене — из `ADMIN_PASSWORD`
- Изображения товаров хранятся на сервере в `server/uploads/`

## API (кратко)

- `GET /api/products`, `GET /api/products/:id` — каталог
- `POST /api/orders` — создание заказа (до двери или постомат)
- `GET /api/pickup-points?carrier=omniva|dpd&country=LT&city=...&search=...` — пункты выдачи (город и поиск — отдельные параметры)
- `GET /api/pickup-points/cities?carrier=...&country=LT` — список городов
- `GET /api/validate-address?address=...` — проверка адреса (Nominatim)
- `POST /api/upload` — загрузка изображения (требуется авторизация админа)
- Stripe: `POST /api/stripe/create-checkout-session`, `GET /api/stripe/verify-session`

## Безопасность

Перед выкладкой в продакшен см. [SECURITY.md](SECURITY.md): переменные окружения, HTTPS, CORS, редирект Stripe, рекомендации.

## Продвижение в поисковых системах (SEO)

### Что уже сделано

- В `index.html`: мета-теги `description`, `keywords`, Open Graph (`og:title`, `og:description`, `og:type`) для превью в соцсетях и поиске.
- В корне сайта: `robots.txt` и `sitemap.xml` (файлы лежат в `public/`, при сборке копируются в корень). **Важно:** перед выкладкой замените в обоих файлах `YOUR-DOMAIN.com` на ваш реальный домен.

### Что сделать для продвижения

1. **Регистрация в вебмастерах**
   - [Google Search Console](https://search.google.com/search-console) — добавьте сайт, отправьте sitemap (`https://ваш-домен.com/sitemap.xml`).
   - [Яндекс.Вебмастер](https://webmaster.yandex.ru) — то же: добавьте сайт, загрузите sitemap.

2. **Контент и структура**
   - Уникальные описания товаров и осмысленные заголовки (H1 на главной и в каталоге уже есть).
   - Стабильные URL: у вас уже лаконичные пути (`/`, `/catalog`, `/about`).

3. **Скорость и мобильная версия**
   - Сборка Vite уже даёт минификацию; для картинок используйте сжатие и при необходимости форматы WebP.
   - Сайт адаптивный — это полезно и для пользователей, и для поиска.

4. **Дополнительно (по желанию)**
   - **Структурированные данные (Schema.org):** разметка типа `Organization`, `WebSite` или `Product` в JSON-LD на главной/каталоге — улучшает сниппеты в выдаче.
   - **Яндекс.Метрика / Google Analytics:** счётчики для анализа трафика и поведения.
   - **Директ/Реклама:** таргетированная реклама после того, как сайт проиндексирован.

После публикации подождите несколько дней — поисковики подхватят sitemap и начнут индексировать страницы.

## Технологии

- React 18 + TypeScript
- Vite
- Tailwind CSS
- Framer Motion
- React Router
- i18next
- Express (backend)
- Файловая БД: `server/db.json`; пункты DPD: `server/dpd-points.json`; Omniva — запрос к публичному API
