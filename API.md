# TaskFlow REST API — КП 2-13

Cloudflare Worker + D1 (SQLite). Серверні проєкти й завдання зберігаються окремо від локальних Pinia та IndexedDB.

## Локальний запуск

```sh
npm install
npx wrangler d1 migrations apply taskflow-db --local
npx wrangler dev --port 8787
```

Базова адреса: `http://localhost:8787/api`. У `wrangler.jsonc` налаштовано D1 binding `DB` для `taskflow-db`. Міграції `0001_initial.sql` та `0002_add_due_date.sql` створюють таблиці та додають дедлайн. Локальний стан Wrangler не входить до репозиторію.

## Маршрути

| Метод | Шлях | Результат |
|---|---|---|
| GET | /api/health | 200, перевірка D1 |
| GET | /api/projects | 200, список проєктів |
| GET | /api/projects/:id | 200, один проєкт |
| POST | /api/projects | 201, створення |
| PUT | /api/projects/:id | 200, оновлення |
| DELETE | /api/projects/:id | 204, видалення |
| GET | /api/tasks | 200, список завдань |
| GET | /api/tasks/:id | 200, одне завдання |
| POST | /api/tasks | 201, створення |
| PUT | /api/tasks/:id | 200, оновлення |
| DELETE | /api/tasks/:id | 204, видалення |
| GET | /api/statistics (або /api/stats) | 200, статистика GROUP BY |
| OPTIONS | API | 204, CORS preflight |

POST та PUT приймають `Content-Type: application/json`. PUT приймає повний об'єкт редагованих полів; пропущені необов'язкові поля набувають значень за замовчуванням. Ідентифікатори UUID, createdAt та updatedAt формує сервер.

Проєкт:
```json
{"name":"Навчальний проєкт","description":"Практична робота"}
```

Завдання (projectId може бути null або ідентифікатором наявного проєкту):
```json
{"title":"Перевірити D1","description":"CRUD","status":"todo","priority":"high","projectId":null,"dueDate":"2026-12-20"}
```

Назва проєкту: 1–100 символів, назва завдання: 1–150, опис: до 2000. Статуси: `todo`, `in_progress`, `done`; пріоритети: `low`, `medium`, `high`. За замовчуванням статус `todo`, пріоритет `medium`, опис порожній, projectId та dueDate — null. Дедлайн має формат YYYY-MM-DD і повинен бути реальною календарною датою.

## Фільтрація, пошук, пагінація

`GET /api/tasks?status=done&priority=high&q=D1&limit=5&offset=0`

Параметри необов'язкові; `q` (або `search`) — пошук частини назви через параметризований LIKE. `limit`: 1–100, типово 50; `offset`: 0–100000, типово 0. Список впорядковано за createdAt та id у спадному порядку. Відповідь містить `data`, `total`, `limit`, `offset`, `count`. Окремі записи та список проєктів повертаються у полі `data`.

Статистика повертає `total`, `todo`, `in_progress`, `done`, сумісний псевдонім `progress` та `data` (групи статусів із кількістю).

## База та цілісність

`projects`: id (PK), name, description, createdAt, updatedAt.

`tasks`: id (PK), title, description, status, priority, projectId (FK), createdAt, updatedAt, dueDate.

`projectId REFERENCES projects(id) ON DELETE SET NULL`: завдання не видаляються разом із проєктом. SQL-значення передаються через `prepare().bind()`. Індекси створено для projectId, status та dueDate.

## Помилки та CORS

Помилки мають формат `{"error":"повідомлення"}`. Коди: 400 — неправильні дані/JSON; 403 — неприпустимий Origin; 404 — маршрут або запис відсутній; 405 — метод не підтримується; 415 — неправильний Content-Type; 500 — внутрішня помилка. 204 не містить тіла.

Дозволені origin: `http://localhost:5173`, `http://127.0.0.1:5173`. Методи GET, POST, PUT, DELETE, OPTIONS; заголовок Content-Type. Відповіді не кешуються (`Cache-Control: no-store`).

## Перевірка

```sh
curl http://localhost:8787/api/health
curl http://localhost:8787/api/tasks
curl http://localhost:8787/api/statistics
npx wrangler deploy --dry-run
```

Локальне тестування включає CRUD, валідацію, зовнішній ключ, SQL-фільтри, пошук, дедлайн, статистику, пагінацію, некоректний JSON та видалення відсутнього запису. API не має автентифікації; CORS не замінює контроль доступу. Публічне розгортання не передбачено. Синхронізація D1 з IndexedDB не реалізована.
