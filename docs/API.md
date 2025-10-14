# 🔌 API Documentation - МестоСлов

## Обзор

REST API для платформы МестоСлов. Все эндпоинты возвращают JSON.

### Base URL

```
Development: http://localhost:3000/api
Production: https://api.mestoslov.ru/api
```

### Аутентификация

Большинство эндпоинтов требуют JWT токен в заголовке:

```http
Authorization: Bearer <jwt_token>
```

### Коды Ответов

| Код | Значение                                |
| --- | --------------------------------------- |
| 200 | OK - Успешный запрос                    |
| 201 | Created - Ресурс создан                 |
| 400 | Bad Request - Некорректные данные       |
| 401 | Unauthorized - Требуется аутентификация |
| 403 | Forbidden - Недостаточно прав           |
| 404 | Not Found - Ресурс не найден            |
| 409 | Conflict - Конфликт данных              |
| 429 | Too Many Requests - Rate limit          |
| 500 | Internal Server Error                   |

### Пагинация

Эндпоинты со списками поддерживают пагинацию:

```
GET /api/routes?page=1&limit=20
```

Ответ:

```json
{
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "totalPages": 8
  }
}
```

---

## 📍 Эндпоинты

## 1. Аутентификация

### POST /api/auth/register

Регистрация нового пользователя.

**Request Body:**

```json
{
  "email": "user@example.com",
  "password": "SecurePass123!",
  "firstName": "Иван",
  "lastName": "Иванов",
  "role": "user"
}
```

**Response (201):**

```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "firstName": "Иван",
    "lastName": "Иванов",
    "role": "user",
    "createdAt": "2025-10-11T10:00:00Z"
  },
  "tokens": {
    "accessToken": "eyJhbGc...",
    "refreshToken": "eyJhbGc...",
    "expiresIn": 604800
  }
}
```

**Validation:**

- Email: валидный формат
- Password: минимум 8 символов, буквы и цифры
- Role: 'user' | 'author'

---

### POST /api/auth/login

Вход в систему.

**Request Body:**

```json
{
  "email": "user@example.com",
  "password": "SecurePass123!"
}
```

**Response (200):**

```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "firstName": "Иван",
    "lastName": "Иванов",
    "role": "user",
    "avatarUrl": "https://..."
  },
  "tokens": {
    "accessToken": "eyJhbGc...",
    "refreshToken": "eyJhbGc...",
    "expiresIn": 604800
  }
}
```

---

### POST /api/auth/refresh

Обновление access token.

**Request Body:**

```json
{
  "refreshToken": "eyJhbGc..."
}
```

**Response (200):**

```json
{
  "accessToken": "eyJhbGc...",
  "expiresIn": 604800
}
```

---

### POST /api/auth/logout

Выход из системы (инвалидация токенов).

**Headers:** `Authorization: Bearer <token>`

**Response (200):**

```json
{
  "message": "Logged out successfully"
}
```

---

## 2. Маршруты (Routes)

### GET /api/routes

Получить список маршрутов с фильтрацией.

**Query Parameters:**

```
?page=1
&limit=20
&city=Москва
&theme=история
&difficulty=легкий
&minPrice=0
&maxPrice=1000
&sortBy=rating|popularity|newest
&search=кремль
```

**Response (200):**

```json
{
  "data": [
    {
      "id": "uuid",
      "title": "Тайны Московского Кремля",
      "description": "Откройте для себя...",
      "coverImageUrl": "https://...",
      "city": "Москва",
      "theme": "история",
      "difficulty": "легкий",
      "durationMinutes": 120,
      "distanceKm": 3.5,
      "pointsCount": 8,
      "price": 499.0,
      "rating": 4.85,
      "reviewsCount": 142,
      "purchasesCount": 856,
      "author": {
        "id": "uuid",
        "firstName": "Мария",
        "lastName": "Гидова",
        "avatarUrl": "https://..."
      },
      "publishedAt": "2025-09-15T10:00:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "totalPages": 8
  }
}
```

---

### GET /api/routes/:id

Получить детальную информацию о маршруте.

**Response (200):**

```json
{
  "id": "uuid",
  "title": "Тайны Московского Кремля",
  "description": "Полное описание маршрута...",
  "coverImageUrl": "https://...",
  "city": "Москва",
  "theme": "история",
  "difficulty": "легкий",
  "durationMinutes": 120,
  "distanceKm": 3.5,
  "pointsCount": 8,
  "price": 499.0,
  "rating": 4.85,
  "reviewsCount": 142,
  "purchasesCount": 856,
  "author": {
    "id": "uuid",
    "firstName": "Мария",
    "lastName": "Гидова",
    "bio": "Профессиональный гид...",
    "avatarUrl": "https://...",
    "authorVerified": true
  },
  "publishedAt": "2025-09-15T10:00:00Z",
  "isPurchased": false,
  "previewPoints": [
    {
      "sequence": 1,
      "title": "Спасская башня",
      "lat": 55.752,
      "lng": 37.6175
    }
  ]
}
```

**Notes:**

- `previewPoints` показываются всем (первые 2-3 точки)
- Полный контент доступен только после покупки

---

### GET /api/routes/:id/content

Получить полный контент маршрута (все точки с аудио).

**Headers:** `Authorization: Bearer <token>`

**Response (200):**

```json
{
  "id": "uuid",
  "title": "Тайны Московского Кремля",
  "points": [
    {
      "id": "uuid",
      "sequenceNumber": 1,
      "lat": 55.752,
      "lng": 37.6175,
      "title": "Спасская башня",
      "description": "История башни...",
      "audioUrl": "https://s3.../signed-url?expires=...",
      "audioDurationSeconds": 180,
      "transcript": "Текст расшифровки...",
      "triggerRadiusMeters": 50
    }
  ]
}
```

**Errors:**

- 403: Пользователь не купил маршрут

**Notes:**

- `audioUrl` - signed URL с TTL 1 час
- При каждом запросе генерируются новые signed URLs

---

### GET /api/routes/:id/reviews

Получить отзывы о маршруте.

**Query Parameters:**

```
?page=1&limit=10&sortBy=newest|rating
```

**Response (200):**

```json
{
  "data": [
    {
      "id": "uuid",
      "rating": 5,
      "comment": "Потрясающий маршрут!",
      "user": {
        "firstName": "Иван",
        "lastName": "И.",
        "avatarUrl": "https://..."
      },
      "createdAt": "2025-10-10T15:30:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 142,
    "totalPages": 15
  },
  "summary": {
    "averageRating": 4.85,
    "totalReviews": 142,
    "distribution": {
      "5": 98,
      "4": 32,
      "3": 8,
      "2": 3,
      "1": 1
    }
  }
}
```

---

### POST /api/routes/:id/reviews

Оставить отзыв о маршруте.

**Headers:** `Authorization: Bearer <token>`

**Request Body:**

```json
{
  "rating": 5,
  "comment": "Потрясающий маршрут!"
}
```

**Response (201):**

```json
{
  "id": "uuid",
  "rating": 5,
  "comment": "Потрясающий маршрут!",
  "createdAt": "2025-10-11T12:00:00Z"
}
```

**Errors:**

- 403: Пользователь не купил маршрут
- 409: Отзыв уже существует (можно только обновить)

---

## 3. Платежи (Payments)

### POST /api/payments/create

Создать платеж для покупки маршрута.

**Headers:** `Authorization: Bearer <token>`

**Request Body:**

```json
{
  "routeId": "uuid",
  "returnUrl": "https://mestoslov.ru/routes/uuid?payment=success"
}
```

**Response (201):**

```json
{
  "purchaseId": "uuid",
  "payment": {
    "id": "payment-id-from-yookassa",
    "status": "pending",
    "amount": 499.0,
    "currency": "RUB",
    "confirmationUrl": "https://yoomoney.ru/checkout/..."
  }
}
```

**Process:**

1. Backend создает запись в `purchases` со статусом 'pending'
2. Backend вызывает YooKassa API для создания платежа
3. Frontend перенаправляет пользователя на `confirmationUrl`
4. После оплаты YooKassa отправит webhook на `/api/payments/webhook`
5. Backend обновит статус покупки и даст доступ к контенту

---

### POST /api/payments/webhook

Webhook от YooKassa (обработка платежей).

**Headers:**

```
Content-Type: application/json
Idempotence-Key: <key-from-yookassa>
```

**Request Body (пример от YooKassa):**

```json
{
  "type": "notification",
  "event": "payment.succeeded",
  "object": {
    "id": "payment-id",
    "status": "succeeded",
    "amount": {
      "value": "499.00",
      "currency": "RUB"
    },
    "metadata": {
      "purchaseId": "uuid"
    }
  }
}
```

**Response (200):**

```json
{
  "received": true
}
```

**Process:**

1. Верификация подписи webhook
2. Обновление статуса покупки на 'completed'
3. Создание записи в `payouts` для автора (70% от суммы)
4. Отправка email-уведомления пользователю

---

### GET /api/payments/status/:purchaseId

Проверить статус платежа.

**Headers:** `Authorization: Bearer <token>`

**Response (200):**

```json
{
  "purchaseId": "uuid",
  "status": "completed",
  "amount": 499.0,
  "route": {
    "id": "uuid",
    "title": "Тайны Московского Кремля"
  },
  "createdAt": "2025-10-11T12:00:00Z",
  "completedAt": "2025-10-11T12:02:30Z"
}
```

---

## 4. Пользователь (User)

### GET /api/users/me

Получить информацию о текущем пользователе.

**Headers:** `Authorization: Bearer <token>`

**Response (200):**

```json
{
  "id": "uuid",
  "email": "user@example.com",
  "firstName": "Иван",
  "lastName": "Иванов",
  "avatarUrl": "https://...",
  "role": "user",
  "createdAt": "2025-01-15T10:00:00Z"
}
```

---

### PUT /api/users/me

Обновить профиль пользователя.

**Headers:** `Authorization: Bearer <token>`

**Request Body:**

```json
{
  "firstName": "Иван",
  "lastName": "Иванов",
  "bio": "Люблю путешествия",
  "avatarUrl": "https://..."
}
```

**Response (200):**

```json
{
  "id": "uuid",
  "email": "user@example.com",
  "firstName": "Иван",
  "lastName": "Иванов",
  "bio": "Люблю путешествия",
  "avatarUrl": "https://...",
  "updatedAt": "2025-10-11T12:30:00Z"
}
```

---

### GET /api/users/me/purchases

Получить список купленных маршрутов.

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:** `?page=1&limit=20`

**Response (200):**

```json
{
  "data": [
    {
      "id": "purchase-uuid",
      "route": {
        "id": "uuid",
        "title": "Тайны Московского Кремля",
        "coverImageUrl": "https://...",
        "city": "Москва"
      },
      "amount": 499.0,
      "purchasedAt": "2025-10-10T15:00:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 5,
    "totalPages": 1
  }
}
```

---

## 5. Автор (Author)

### POST /api/author/routes

Создать новый маршрут (черновик).

**Headers:** `Authorization: Bearer <token>`

**Request Body:**

```json
{
  "title": "Секреты Петербурга",
  "description": "Уникальный маршрут...",
  "city": "Санкт-Петербург",
  "theme": "архитектура",
  "difficulty": "средний",
  "durationMinutes": 180,
  "distanceKm": 5.2,
  "price": 599.0
}
```

**Response (201):**

```json
{
  "id": "uuid",
  "title": "Секреты Петербурга",
  "status": "draft",
  "createdAt": "2025-10-11T13:00:00Z"
}
```

---

### PUT /api/author/routes/:id

Обновить маршрут.

**Headers:** `Authorization: Bearer <token>`

**Request Body:** (аналогичен POST, все поля опциональны)

**Response (200):**

```json
{
  "id": "uuid",
  "title": "Секреты Петербурга (обновлено)",
  "status": "draft",
  "updatedAt": "2025-10-11T14:00:00Z"
}
```

---

### POST /api/author/routes/:id/points

Добавить точку к маршруту.

**Headers:** `Authorization: Bearer <token>`

**Request Body:**

```json
{
  "sequenceNumber": 1,
  "lat": 59.9343,
  "lng": 30.3351,
  "title": "Дворцовая площадь",
  "description": "История площади...",
  "audioUrl": "https://s3.../audio.mp3",
  "audioDurationSeconds": 240,
  "transcript": "Расшифровка...",
  "triggerRadiusMeters": 50
}
```

**Response (201):**

```json
{
  "id": "uuid",
  "sequenceNumber": 1,
  "title": "Дворцовая площадь",
  "createdAt": "2025-10-11T14:30:00Z"
}
```

---

### POST /api/author/upload-audio

Загрузить аудиофайл в S3.

**Headers:**

```
Authorization: Bearer <token>
Content-Type: multipart/form-data
```

**Request Body (FormData):**

```
audio: <audio-file.mp3>
```

**Response (200):**

```json
{
  "audioUrl": "https://s3.amazonaws.com/.../uuid.mp3",
  "durationSeconds": 240,
  "fileSizeBytes": 3840000
}
```

**Validation:**

- Формат: MP3, M4A, OGG
- Максимальный размер: 50 MB
- Максимальная длительность: 10 минут

---

### POST /api/author/routes/:id/submit

Отправить маршрут на модерацию.

**Headers:** `Authorization: Bearer <token>`

**Response (200):**

```json
{
  "id": "uuid",
  "status": "pending",
  "submittedAt": "2025-10-11T15:00:00Z",
  "message": "Маршрут отправлен на модерацию. Ожидайте решения в течение 48 часов."
}
```

**Errors:**

- 400: Маршрут не готов (нет точек, нет аудио и т.д.)

---

### GET /api/author/dashboard

Получить статистику автора.

**Headers:** `Authorization: Bearer <token>`

**Response (200):**

```json
{
  "overview": {
    "totalRoutes": 12,
    "publishedRoutes": 8,
    "pendingRoutes": 2,
    "totalSales": 456,
    "totalRevenue": 227544.0,
    "authorEarnings": 159280.8,
    "averageRating": 4.72
  },
  "recentSales": [
    {
      "routeTitle": "Тайны Московского Кремля",
      "amount": 499.0,
      "authorAmount": 349.3,
      "purchasedAt": "2025-10-11T10:00:00Z"
    }
  ],
  "topRoutes": [
    {
      "id": "uuid",
      "title": "Тайны Московского Кремля",
      "sales": 856,
      "revenue": 427144.0,
      "rating": 4.85
    }
  ]
}
```

---

### GET /api/author/payouts

Получить историю выплат.

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:** `?page=1&limit=10`

**Response (200):**

```json
{
  "data": [
    {
      "id": "uuid",
      "amount": 45320.5,
      "periodStart": "2025-09-01",
      "periodEnd": "2025-09-30",
      "purchasesCount": 128,
      "status": "completed",
      "completedAt": "2025-10-05T10:00:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 5,
    "totalPages": 1
  }
}
```

---

## 6. Админ (Admin)

### GET /api/admin/routes/pending

Получить маршруты на модерации.

**Headers:** `Authorization: Bearer <token>` (role: admin)

**Response (200):**

```json
{
  "data": [
    {
      "id": "uuid",
      "title": "Секреты Петербурга",
      "author": {
        "id": "uuid",
        "firstName": "Мария",
        "lastName": "Гидова",
        "email": "author@example.com"
      },
      "city": "Санкт-Петербург",
      "pointsCount": 10,
      "submittedAt": "2025-10-11T15:00:00Z"
    }
  ]
}
```

---

### POST /api/admin/routes/:id/approve

Одобрить маршрут.

**Headers:** `Authorization: Bearer <token>` (role: admin)

**Response (200):**

```json
{
  "id": "uuid",
  "status": "published",
  "publishedAt": "2025-10-11T16:00:00Z",
  "message": "Маршрут успешно опубликован"
}
```

---

### POST /api/admin/routes/:id/reject

Отклонить маршрут.

**Headers:** `Authorization: Bearer <token>` (role: admin)

**Request Body:**

```json
{
  "reason": "Низкое качество аудио на точках 3 и 5. Пожалуйста, перезапишите."
}
```

**Response (200):**

```json
{
  "id": "uuid",
  "status": "rejected",
  "rejectionReason": "Низкое качество аудио...",
  "message": "Маршрут отклонен. Автор получит уведомление."
}
```

---

### GET /api/admin/analytics

Получить общую аналитику платформы.

**Headers:** `Authorization: Bearer <token>` (role: admin)

**Response (200):**

```json
{
  "overview": {
    "totalUsers": 15234,
    "totalAuthors": 342,
    "totalRoutes": 1456,
    "publishedRoutes": 1203,
    "totalSales": 45678,
    "totalRevenue": 22789456.0,
    "platformRevenue": 6836836.8
  },
  "periodStats": {
    "period": "last_30_days",
    "newUsers": 1234,
    "newRoutes": 89,
    "sales": 3456,
    "revenue": 1723456.0
  }
}
```

---

## 7. Офлайн-функциональность

### POST /api/routes/:id/prepare-offline

Подготовить маршрут для офлайн-использования.

**Headers:** `Authorization: Bearer <token>`

**Response (200):**

```json
{
  "manifestUrl": "https://api.mestoslov.ru/offline/manifest-uuid.json",
  "estimatedSize": 45678900,
  "expiresAt": "2025-10-12T12:00:00Z"
}
```

**Notes:**

- Возвращает манифест с signed URLs для всех ресурсов
- Service Worker использует этот манифест для кэширования

---

## 8. Поиск и Автодополнение

### GET /api/search/cities

Получить список доступных городов.

**Response (200):**

```json
{
  "cities": [
    { "name": "Москва", "routesCount": 456 },
    { "name": "Санкт-Петербург", "routesCount": 234 },
    { "name": "Казань", "routesCount": 89 }
  ]
}
```

---

### GET /api/search/themes

Получить список тем.

**Response (200):**

```json
{
  "themes": [
    { "name": "история", "routesCount": 567 },
    { "name": "архитектура", "routesCount": 234 },
    { "name": "природа", "routesCount": 123 }
  ]
}
```

---

## 📊 Rate Limiting

| Эндпоинт Type | Лимит                  |
| ------------- | ---------------------- |
| Auth          | 5 запросов / 15 минут  |
| Public Routes | 100 запросов / минуту  |
| Authenticated | 1000 запросов / минуту |
| Upload        | 10 запросов / час      |

---

## 🔒 Безопасность

### CORS

Разрешенные origins:

- `https://mestoslov.ru`
- `https://www.mestoslov.ru`
- `http://localhost:5173` (dev)

### Content Security Policy

```
Content-Security-Policy: default-src 'self';
  script-src 'self' 'unsafe-inline' https://api-maps.yandex.ru;
  img-src 'self' data: https:;
  media-src 'self' https://s3.amazonaws.com;
```

---

## 📝 Примеры Использования

### Пример: Покупка маршрута

```javascript
// 1. Создать платеж
const { payment } = await fetch("/api/payments/create", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    routeId: "route-uuid",
    returnUrl: window.location.href,
  }),
}).then((r) => r.json());

// 2. Перенаправить на страницу оплаты
window.location.href = payment.confirmationUrl;

// 3. После возврата проверить статус
const status = await fetch(`/api/payments/status/${payment.purchaseId}`, {
  headers: { Authorization: `Bearer ${token}` },
}).then((r) => r.json());

if (status.status === "completed") {
  // Доступ к контенту открыт
  const content = await fetch(`/api/routes/${routeId}/content`, {
    headers: { Authorization: `Bearer ${token}` },
  }).then((r) => r.json());
}
```

---

**Версия API**: 1.0.0  
**Последнее обновление**: 2025-10-11
