
# TaskFlow REST API

## 1. Загальна інформація

Сервер: Cloudflare Workers.
Локальний запуск: npx wrangler dev.
Базова адреса: http://localhost:8787.
Формат обміну даними: JSON.

API використовує демонстраційний масив завдань.
Постійне серверне збереження поки не реалізовано.

## 2. Маршрути API

| Метод | URL | Призначення |
|---|---|---|
| GET | /api/health | Перевірка сервера |
| GET | /api/tasks | Список завдань |
| GET | /api/tasks/{id} | Завдання за ID |
| POST | /api/tasks/validate | Валідація завдання |
| GET | /api/stats | Статистика |
| OPTIONS | /api/... | CORS preflight |

## 3. Параметри GET /api/tasks

| Параметр | Значення |
|---|---|
| status | todo, progress, done |
| priority | low, medium, high |
| q | Пошук за назвою та описом |
| limit | Максимальна кількість записів |
| offset | Кількість пропущених записів |

limit та offset повинні бути невід'ємними цілими числами.

Параметри можна комбінувати.

Приклад:

GET /api/tasks?status=progress&priority=high

Приклад відповіді:

```json
{
  "data": [
    {
      "id": 2,
      "title": "Реалізувати Kanban-дошку",
      "description": "Налаштувати колонки за статусами",
      "status": "progress",
      "priority": "high"
    }
  ],
  "total": 1
}
```

## 4. Перевірка доступності

GET /api/health

HTTP 200:

```json
{
  "status": "ok",
  "service": "taskflow-api"
}
```

## 5. Отримання завдання

GET /api/tasks/1

HTTP 200: об'єкт data із завданням.

GET /api/tasks/999

HTTP 404:

```json
{
  "error": "Not Found",
  "message": "Завдання не знайдено."
}
```

## 6. Валідація завдання

POST /api/tasks/validate

Content-Type: application/json

Приклад запиту:

```json
{
  "title": "Перевірити API",
  "description": "Тестування сервера",
  "status": "todo",
  "priority": "high"
}
```

Приклад відповіді HTTP 200:

```json
{
  "valid": true,
  "normalized": {
    "title": "Перевірити API",
    "description": "Тестування сервера",
    "status": "todo",
    "priority": "high"
  },
  "message": "Дані перевірено. Збереження до D1 буде в роботі № 10."
}
```

Правила валідації:

- Назва: від 1 до 120 символів.
- Опис: не більше 500 символів.
- Статус: todo, progress або done.
- Пріоритет: low, medium або high.
- Статус за замовчуванням: todo.
- Пріоритет за замовчуванням: medium.

POST перевіряє дані без створення нового запису.

Приклад помилки HTTP 422:

```json
{
  "error": "Validation Error",
  "fields": {
    "title": "Назва повинна містити від 1 до 120 символів."
  }
}
```

## 7. Пагінація

GET /api/tasks?limit=2&offset=1

Повертаються завдання з ID 2 та 3.

Поля відповіді:

- data — масив повернених завдань;
- total — загальна кількість після фільтрації;
- limit — обмеження кількості;
- offset — зміщення;
- count — фактична кількість повернених записів.

## 8. Серверна статистика

GET /api/stats

HTTP 200:

```json
{
  "total": 3,
  "todo": 1,
  "progress": 1,
  "done": 1
}
```

Статистика формується незалежно від Pinia та IndexedDB.

## 9. HTTP-коди

| Код | Значення |
|---|---|
| 200 | Успішний запит |
| 204 | Успішний CORS preflight |
| 400 | Некоректний JSON або формат тіла |
| 403 | Заборонений origin для preflight |
| 404 | Ресурс або маршрут не знайдено |
| 405 | Метод не підтримується |
| 422 | Помилка валідації |

## 10. CORS

Дозволені origins:

- http://localhost:5173
- http://127.0.0.1:5173

Дозволені методи: GET, POST, OPTIONS.
Дозволений заголовок: Content-Type.
Access-Control-Max-Age: 600.
Cache-Control: no-store для JSON-відповідей.

## 11. Клієнтський модуль

Файл: src/services/taskflowApi.js

Доступні функції:

- apiRequest()
- getHealth()
- getTasks()
- getTask()
- validateTask()
- getStats()

Тайм-аут за замовчуванням: 5000 мс.
Для скасування запиту використовується AbortController.
При перевищенні часу повертається помилка TIMEOUT.

Адреса API налаштовується через VITE_TASKFLOW_API_URL.

## 12. Обмеження

API не використовує Cloudflare D1.
Автентифікація відсутня.
Дані демонстраційні.
Синхронізація з Pinia та IndexedDB не виконується.
