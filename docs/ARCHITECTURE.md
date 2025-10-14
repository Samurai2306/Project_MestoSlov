# 🏗 Архитектура МестоСлов

## Обзор

МестоСлов — это Progressive Web Application, построенная на современном стеке технологий с акцентом на производительность, масштабируемость и офлайн-функциональность.

---

## 🎯 Ключевые Архитектурные Решения

### 1. **Монолитный Backend с Модульной Структурой**

**Решение**: Единое Express-приложение с четким разделением на модули (сервисы, контроллеры, middleware).

**Почему**:

- Упрощает development и deployment для MVP
- Легче поддерживать целостность транзакций
- Меньше оверхеда на межсервисное взаимодействие
- При необходимости модули легко выделить в микросервисы

**Trade-offs**:

- ❌ Сложнее масштабировать отдельные компоненты
- ✅ Проще разрабатывать и отлаживать
- ✅ Меньше latency между модулями

---

### 2. **PostgreSQL + PostGIS для Геоданных**

**Решение**: Использование PostgreSQL с расширением PostGIS для хранения и запросов по геопространственным данным.

**Почему**:

- Встроенные функции для расчета расстояний на сфере
- GIST индексы для быстрого поиска ближайших точек O(log n)
- Транзакционность и ACID гарантии
- Единая БД для всех типов данных

**Альтернативы**:

- MongoDB (GeoJSON) — хуже для сложных транзакций
- ElasticSearch — избыточно для MVP, дороже

---

### 3. **Redis для Кэширования и Сессий**

**Решение**: Redis как in-memory store для горячих данных.

**Применение**:

- Кэш деталей маршрутов (TTL 1 час)
- Кэш каталога (TTL 5 минут)
- JWT blacklist
- Rate limiting counters

**Почему**:

- Снижает нагрузку на PostgreSQL
- Улучшает response time (< 10ms vs 50-100ms)
- Простой в настройке и использовании

---

### 4. **Service Worker + Workbox для Offline**

**Решение**: Workbox для управления кэшированием ресурсов.

**Стратегии**:

- **NetworkFirst** для API запросов (свежие данные приоритет)
- **CacheFirst** для аудио и изображений (быстрая загрузка)
- **StaleWhileRevalidate** для не критичных данных

**Почему**:

- Проверенное решение от Google
- Автоматическая генерация precache манифеста
- Гибкие стратегии кэширования

---

### 5. **S3 с Signed URLs для Защиты Контента**

**Решение**: Медиафайлы в S3, доступ только через подписанные URL с TTL.

**Как работает**:

1. Frontend запрашивает контент маршрута
2. Backend проверяет, куплен ли маршрут
3. Backend генерирует signed URLs (TTL 1 час)
4. Frontend получает временные ссылки на аудио

**Почему**:

- Защита от несанкционированного доступа
- Масштабируемость (S3 + CloudFront CDN)
- Не нагружает backend при скачивании медиа

**Альтернативы**:

- Прямой доступ — ❌ нет защиты контента
- Проксирование через backend — ❌ нагрузка на сервер

---

### 6. **Zustand для State Management**

**Решение**: Zustand вместо Redux для глобального состояния.

**Почему**:

- Минимальный boilerplate
- Нативная TypeScript поддержка
- Простая интеграция с React
- Меньше размер бандла (~1KB vs Redux ~20KB)

**Stores**:

- `useAuthStore` — аутентификация и профиль
- `usePlayerStore` — состояние аудиоплеера
- `useNavigationStore` — GPS и навигация

---

### 7. **MediaSession API для Фоновой Работы**

**Решение**: Native MediaSession API для управления аудио.

**Возможности**:

- Управление с lock screen
- Интеграция с Bluetooth устройствами
- Уведомления с обложкой и кнопками управления

**Почему**:

- Нативная поддержка в браузерах
- Не требует дополнительных библиотек
- Улучшенный UX для мобильных устройств

---

### 8. **GPS Navigation Service с Haversine**

**Решение**: Кастомный сервис навигации с формулой Haversine.

**Алгоритм**:

```
1. watchPosition с высокой точностью (enableHighAccuracy: true)
2. Каждые 2 секунды проверка расстояния до точек
3. Если distance <= triggerRadiusMeters → запуск аудио
4. Автоматическое переключение при приближении к следующей точке
```

**Оптимизация**:

- Проверка только текущей и следующей точки (не всех)
- Throttling обновлений location (2 сек)
- Динамическая подстройка triggerRadiusMeters в зависимости от accuracy

---

### 9. **ЮKassa для Платежей**

**Решение**: Прямая интеграция с ЮKassa API.

**Преимущества**:

- Поддержка всех популярных способов оплаты в РФ
- Автоматические выплаты (marketplace)
- Webhook notifications для асинхронной обработки

**Flow**:

```
User → Frontend → Backend (создает платеж) → ЮKassa
          ↓
ЮKassa (redirect) → User оплачивает → ЮKassa
          ↓
ЮKassa webhook → Backend (обновляет статус, начисляет доступ)
```

---

### 10. **TypeORM с Миграциями**

**Решение**: TypeORM для работы с БД.

**Почему**:

- Type-safe запросы
- Автоматическая генерация миграций
- Поддержка transactions и relations
- Active Record и Data Mapper patterns

**Альтернативы**:

- Prisma — хорош, но хуже для сложных запросов
- Sequelize — устаревший API
- raw SQL — ❌ нет type safety

---

## 🔄 Data Flow

### Пример: Покупка и Воспроизведение Маршрута

```
1. User открывает страницу маршрута
   ↓
2. Frontend запрашивает GET /api/routes/:id
   ↓
3. Backend:
   - Получает данные из Redis cache (если есть)
   - Или из PostgreSQL + кэширует
   - Возвращает preview (3 первые точки)
   ↓
4. User нажимает "Купить"
   ↓
5. Frontend: POST /api/payments/create
   ↓
6. Backend:
   - Создает Purchase (status: pending)
   - Вызывает YooKassa API
   - Возвращает confirmationUrl
   ↓
7. User перенаправляется на YooKassa → оплачивает
   ↓
8. YooKassa отправляет webhook на POST /api/payments/webhook
   ↓
9. Backend:
   - Обновляет Purchase (status: completed)
   - Создает Payout для автора (70%)
   - Инкрементирует purchases_count
   ↓
10. User возвращается на сайт
   ↓
11. Frontend: GET /api/routes/:id/content (с токеном)
   ↓
12. Backend:
   - Проверяет Purchase
   - Генерирует signed URLs для аудио
   - Возвращает полный контент
   ↓
13. Frontend:
   - Загружает данные в usePlayerStore
   - Запускает GPS Navigation Service
   - Отображает карту с маркерами
   ↓
14. User начинает движение
   ↓
15. GPS Navigation Service:
   - watchPosition обновляет координаты
   - При приближении к точке → usePlayerStore.play()
   ↓
16. AudioPlayer:
   - Воспроизводит аудио
   - Обновляет MediaSession
   - Синхронизирует с картой
```

---

## 🔐 Безопасность

### 1. **Authentication & Authorization**

- JWT токены (access + refresh)
- Access token TTL: 7 дней
- Refresh token TTL: 30 дней
- HTTP-only cookies (опционально)
- Role-based access control (RBAC)

### 2. **API Security**

- Helmet.js для security headers
- CORS whitelist
- Rate limiting (100 req/min public, 1000 req/min auth)
- Request validation (Joi)
- SQL injection protection (parameterized queries)

### 3. **Content Protection**

- S3 signed URLs (TTL 1 час)
- Проверка владения при запросе контента
- Watermarking аудио (TODO future)

---

## 📊 Performance Optimizations

### Frontend

1. **Code Splitting**

   - Lazy loading маршрутов
   - Dynamic imports для тяжелых компонентов

2. **Asset Optimization**

   - Image lazy loading
   - WebP формат для изображений
   - Audio compression (MP3 192kbps)

3. **Caching**
   - Service Worker для офлайн
   - Browser cache для статики (1 год)
   - React Query для API cache (5 мин)

### Backend

1. **Database**

   - Connection pooling (max 20)
   - Индексы на всех полях фильтрации
   - GIST индекс для геозапросов

2. **Caching**

   - Redis для горячих данных
   - Cache invalidation при обновлении

3. **Query Optimization**
   - Eager loading relations
   - Pagination везде
   - Select только нужные поля

---

## 🎯 Масштабирование

### Текущее Состояние (MVP)

- 1 backend instance
- 1 frontend instance
- 1 PostgreSQL instance
- 1 Redis instance

**Capacity**: ~1000 одновременных пользователей

### Scaling Path

#### Phase 1: Вертикальное масштабирование

- Увеличить CPU/RAM сервера
- **Capacity**: ~5000 users

#### Phase 2: Горизонтальное масштабирование Backend

- Load balancer (Nginx)
- 3+ backend instances
- Redis session sharing
- **Capacity**: ~20000 users

#### Phase 3: Database Scaling

- PostgreSQL read replicas
- PgBouncer connection pooler
- **Capacity**: ~50000 users

#### Phase 4: Microservices

- Отдельный сервис для аудиостриминга
- Отдельный сервис для платежей
- Message queue (RabbitMQ/Kafka)

---

## 🧪 Testing Strategy

### Backend

- **Unit tests**: Сервисы и утилиты (Jest)
- **Integration tests**: API endpoints (Supertest)
- **E2E tests**: Critical flows (Playwright)

### Frontend

- **Unit tests**: Компоненты и хуки (Vitest + Testing Library)
- **E2E tests**: User flows (Playwright)

---

## 📈 Мониторинг и Логирование

### Metrics

- Request rate
- Response time (P50, P95, P99)
- Error rate
- CPU/Memory usage
- Database query performance

### Logging

- Winston для структурированных логов
- Log levels: error, warn, info, debug
- Log aggregation (ELK stack - future)

---

## 🔮 Будущие Улучшения

1. **WebSocket для Real-time**

   - Уведомления о статусе платежа
   - Синхронизация между устройствами

2. **GraphQL вместо REST**

   - Гибкость запросов
   - Меньше overfetching

3. **Native Apps (React Native)**

   - Лучший доступ к GPS
   - Фоновая работа без ограничений

4. **AI Recommendations**

   - Персонализированные маршруты
   - ML модель для рекомендаций

5. **Social Features**
   - Друзья
   - Лента активности
   - Общие маршруты

---

**Версия**: 1.0.0  
**Дата**: 2025-10-11
