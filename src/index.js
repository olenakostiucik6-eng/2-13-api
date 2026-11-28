
const DEMO_TASKS = [
  {
    id: 1,
    title: 'Підготувати макет інтерфейсу',
    description: 'Перевірити компоненти Framework7',
    status: 'done',
    priority: 'medium',
  },
  {
    id: 2,
    title: 'Реалізувати Kanban-дошку',
    description: 'Налаштувати колонки за статусами',
    status: 'progress',
    priority: 'high',
  },
  {
    id: 3,
    title: 'Перевірити роботу офлайн',
    description: 'Протестувати дані в IndexedDB',
    status: 'todo',
    priority: 'low',
  },
]

const STATUSES = ['todo', 'progress', 'done']
const PRIORITIES = ['low', 'medium', 'high']

const ALLOWED_ORIGINS = new Set([
  'http://localhost:5173',
  'http://127.0.0.1:5173',
])

// Формування CORS-заголовків.
function corsHeaders(origin) {
  const headers = {
    Vary: 'Origin',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '600',
  }

  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers['Access-Control-Allow-Origin'] = origin
  }

  return headers
}

// Формування JSON-відповіді.
function jsonResponse(data, status, cors, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...cors,
      ...extraHeaders,
    },
  })
}

// Помилка непідтримуваного HTTP-методу.
function methodNotAllowed(cors, allowed) {
  return jsonResponse(
    {
      error: 'Method Not Allowed',
      message: 'HTTP-метод не підтримується.',
    },
    405,
    cors,
    { Allow: allowed },
  )
}

// Серверна валідація завдання.
function validateTask(payload) {
  const errors = {}

  const title =
    typeof payload.title === 'string'
      ? payload.title.trim()
      : ''

  const description =
    typeof payload.description === 'string'
      ? payload.description.trim()
      : ''

  const status = payload.status ?? 'todo'
  const priority = payload.priority ?? 'medium'

  if (title.length === 0 || title.length > 120) {
    errors.title =
      'Назва повинна містити від 1 до 120 символів.'
  }

  if (
    payload.description != null &&
    typeof payload.description !== 'string'
  ) {
    errors.description = 'Опис повинен бути рядком.'
  } else if (description.length > 500) {
    errors.description =
      'Опис не може перевищувати 500 символів.'
  }

  if (!STATUSES.includes(status)) {
    errors.status = 'Недопустимий статус завдання.'
  }

  if (!PRIORITIES.includes(priority)) {
    errors.priority = 'Недопустимий пріоритет завдання.'
  }

  return {
    errors,
    normalized: {
      title,
      description,
      status,
      priority,
    },
  }
}

// Додаткове завдання №2.
// Перевірка параметрів пагінації.
function parsePagination(value, fallback) {
  if (value === null) return fallback

  if (!/^\d+$/.test(value)) return null

  const number = Number(value)

  if (!Number.isSafeInteger(number) || number < 0) {
    return null
  }

  return number
}

export default {
  async fetch(request) {
    const url = new URL(request.url)

    const path =
      url.pathname.replace(/\/+$/, '') || '/'

    const method = request.method.toUpperCase()
    const origin = request.headers.get('Origin')
    const cors = corsHeaders(origin)

    // CORS preflight.
    if (method === 'OPTIONS') {
      if (origin && !ALLOWED_ORIGINS.has(origin)) {
        return new Response(null, {
          status: 403,
          headers: cors,
        })
      }

      return new Response(null, {
        status: 204,
        headers: cors,
      })
    }

    // GET /api/health
    if (path === '/api/health') {
      if (method !== 'GET') {
        return methodNotAllowed(cors, 'GET, OPTIONS')
      }

      return jsonResponse(
        {
          status: 'ok',
          service: 'taskflow-api',
        },
        200,
        cors,
      )
    }

    // GET /api/tasks
    if (path === '/api/tasks') {
      if (method !== 'GET') {
        return methodNotAllowed(cors, 'GET, OPTIONS')
      }

      const status = url.searchParams.get('status')

      const search = (url.searchParams.get('q') ?? '')
        .trim()
        .toLowerCase()

      // Додаткове завдання №1.
      const priority = url.searchParams.get('priority')

      const errors = {}

      if (status && !STATUSES.includes(status)) {
        errors.status = 'Невідомий статус фільтра.'
      }

      if (priority !== null && !PRIORITIES.includes(priority)) {
        errors.priority = 'Невідомий пріоритет фільтра.'
      }

      // Додаткове завдання №2.
      const limit = parsePagination(
        url.searchParams.get('limit'),
        DEMO_TASKS.length,
      )

      const offset = parsePagination(
        url.searchParams.get('offset'),
        0,
      )

      if (limit === null) {
        errors.limit =
          'limit повинен бути невід’ємним цілим числом.'
      }

      if (offset === null) {
        errors.offset =
          'offset повинен бути невід’ємним цілим числом.'
      }

      if (Object.keys(errors).length > 0) {
        return jsonResponse(
          {
            error: 'Validation Error',
            fields: errors,
          },
          422,
          cors,
        )
      }

      const filtered = DEMO_TASKS.filter((task) => {
        const text =
          `${task.title} ${task.description}`.toLowerCase()

        return (
          (!status || task.status === status) &&
          (!priority || task.priority === priority) &&
          (!search || text.includes(search))
        )
      })

      const items = filtered.slice(offset, offset + limit)

      const result = {
        data: items,
        total: filtered.length,
      }

      // Інформація про пагінацію додається,
      // якщо передано відповідні параметри.
      if (
        url.searchParams.has('limit') ||
        url.searchParams.has('offset')
      ) {
        result.limit = limit
        result.offset = offset
        result.count = items.length
      }

      return jsonResponse(result, 200, cors)
    }

    // Додаткове завдання №3.
    // GET /api/stats
    if (path === '/api/stats') {
      if (method !== 'GET') {
        return methodNotAllowed(cors, 'GET, OPTIONS')
      }

      return jsonResponse(
        {
          total: DEMO_TASKS.length,
          todo: DEMO_TASKS.filter(
            (task) => task.status === 'todo'
          ).length,
          progress: DEMO_TASKS.filter(
            (task) => task.status === 'progress'
          ).length,
          done: DEMO_TASKS.filter(
            (task) => task.status === 'done'
          ).length,
        },
        200,
        cors,
      )
    }

    // GET /api/tasks/{id}
    const taskRoute = path.match(/^\/api\/tasks\/(\d+)$/)

    if (taskRoute) {
      if (method !== 'GET') {
        return methodNotAllowed(cors, 'GET, OPTIONS')
      }

      const task = DEMO_TASKS.find(
        (item) => item.id === Number(taskRoute[1])
      )

      if (!task) {
        return jsonResponse(
          {
            error: 'Not Found',
            message: 'Завдання не знайдено.',
          },
          404,
          cors,
        )
      }

      return jsonResponse(
        { data: task },
        200,
        cors,
      )
    }

    // POST /api/tasks/validate
    if (path === '/api/tasks/validate') {
      if (method !== 'POST') {
        return methodNotAllowed(cors, 'POST, OPTIONS')
      }

      let payload

      try {
        payload = await request.json()
      } catch {
        return jsonResponse(
          {
            error: 'Bad Request',
            message: 'Некоректний JSON.',
          },
          400,
          cors,
        )
      }

      if (
        !payload ||
        typeof payload !== 'object' ||
        Array.isArray(payload)
      ) {
        return jsonResponse(
          {
            error: 'Bad Request',
            message: 'Очікується JSON-об’єкт.',
          },
          400,
          cors,
        )
      }

      const result = validateTask(payload)

      if (Object.keys(result.errors).length > 0) {
        return jsonResponse(
          {
            error: 'Validation Error',
            fields: result.errors,
          },
          422,
          cors,
        )
      }

      return jsonResponse(
        {
          valid: true,
          normalized: result.normalized,
          message:
            'Дані перевірено. Збереження до D1 буде в роботі № 10.',
        },
        200,
        cors,
      )
    }

    // Невідомий маршрут.
    return jsonResponse(
      {
        error: 'Not Found',
        message: 'Маршрут не знайдено.',
      },
      404,
      cors,
    )
  },
}
