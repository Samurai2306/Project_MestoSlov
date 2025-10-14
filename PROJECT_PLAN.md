# МестоСлов - План Проекта MVP

## 📋 Обзор Проекта

**МестоСлов** - Progressive Web Application для аудиоэкскурсий с геолокацией, позволяющая авторам монетизировать маршруты, а путешественникам - открывать Россию через аутентичные истории местных жителей.

### Ключевые Бизнес-цели

- Монетизация контента авторов (70% от продаж)
- Автономная работа без гидов
- Доступ к малоизвестным местам
- Офлайн-навигация с аудиосопровождением

---

## 🏗 Архитектура Системы

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      PWA Frontend                            │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   Catalog    │  │ Audio Player │  │ GPS Service  │      │
│  │   & Search   │  │ + MediaAPI   │  │ + Geoloc API │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │  YandexMap   │  │   Payment    │  │ Offline      │      │
│  │  Integration │  │   Interface  │  │ Cache (SW)   │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
                              ↕
                        REST API / WebSocket
                              ↕
┌─────────────────────────────────────────────────────────────┐
│                    Backend Services                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   Auth       │  │   Routes     │  │   Payment    │      │
│  │   Service    │  │   Service    │  │   Service    │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   User       │  │   Admin      │  │   Payout     │      │
│  │   Service    │  │   Service    │  │   Service    │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
                              ↕
┌─────────────────┐  ┌──────────────┐  ┌──────────────┐
│   PostgreSQL    │  │    Redis     │  │   AWS S3     │
│   + PostGIS     │  │   (Cache)    │  │   (Media)    │
└─────────────────┘  └──────────────┘  └──────────────┘
                              ↕
                    ┌──────────────────┐
                    │   ЮKassa API     │
                    │   (Payments)     │
                    └──────────────────┘
```

---

## 📁 Структура Проекта

```
mestoslov/
├── backend/                      # Node.js Backend
│   ├── src/
│   │   ├── config/              # Конфигурация (DB, Redis, S3, YooKassa)
│   │   ├── models/              # TypeORM модели
│   │   ├── services/            # Бизнес-логика
│   │   │   ├── auth.service.ts
│   │   │   ├── route.service.ts
│   │   │   ├── payment.service.ts
│   │   │   ├── payout.service.ts
│   │   │   ├── user.service.ts
│   │   │   └── admin.service.ts
│   │   ├── controllers/         # HTTP контроллеры
│   │   ├── middleware/          # Auth, validation, error handling
│   │   ├── utils/               # Helpers (distance calc, S3 signed URLs)
│   │   ├── types/               # TypeScript типы
│   │   └── index.ts             # Entry point
│   ├── migrations/              # DB миграции
│   ├── tests/
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/                     # React PWA
│   ├── public/
│   │   ├── manifest.json        # PWA манифест
│   │   ├── icons/               # Иконки для разных устройств
│   │   └── service-worker.js    # Service Worker (сгенерирован)
│   ├── src/
│   │   ├── components/          # React компоненты
│   │   │   ├── catalog/
│   │   │   │   ├── RouteCatalog.tsx
│   │   │   │   ├── RouteCard.tsx
│   │   │   │   ├── RouteFilters.tsx
│   │   │   │   └── RoutePage.tsx
│   │   │   ├── player/
│   │   │   │   ├── AudioPlayer.tsx
│   │   │   │   ├── PlayerControls.tsx
│   │   │   │   └── Transcript.tsx
│   │   │   ├── map/
│   │   │   │   ├── RouteMap.tsx
│   │   │   │   ├── POIMarker.tsx
│   │   │   │   └── UserLocation.tsx
│   │   │   ├── payment/
│   │   │   │   ├── PricingPlans.tsx
│   │   │   │   └── PaymentModal.tsx
│   │   │   ├── author/
│   │   │   │   ├── AuthorDashboard.tsx
│   │   │   │   ├── RouteCreator.tsx
│   │   │   │   └── SalesChart.tsx
│   │   │   ├── admin/
│   │   │   │   ├── ModerationTable.tsx
│   │   │   │   └── RouteChecklist.tsx
│   │   │   ├── common/
│   │   │   │   ├── Header.tsx
│   │   │   │   ├── Footer.tsx
│   │   │   │   └── ProtectedRoute.tsx
│   │   │   └── offline/
│   │   │       └── OfflineIndicator.tsx
│   │   ├── services/            # Frontend сервисы
│   │   │   ├── api.service.ts
│   │   │   ├── gps-navigation.service.ts
│   │   │   ├── offline-cache.service.ts
│   │   │   └── media-session.service.ts
│   │   ├── store/               # State management (Zustand)
│   │   │   ├── usePlayerStore.ts
│   │   │   ├── useAuthStore.ts
│   │   │   └── useNavigationStore.ts
│   │   ├── hooks/               # Custom React hooks
│   │   ├── utils/               # Helper functions
│   │   ├── types/               # TypeScript типы
│   │   ├── App.tsx
│   │   └── index.tsx
│   ├── package.json
│   ├── tsconfig.json
│   ├── tailwind.config.js
│   └── vite.config.ts           # Vite + PWA plugin
│
├── docker/
│   ├── Dockerfile.backend
│   ├── Dockerfile.frontend
│   └── docker-compose.yml
│
├── docs/
│   ├── API.md                   # API документация
│   ├── DATABASE.md              # Схема БД
│   ├── DEPLOYMENT.md            # Инструкции по деплою
│   └── ARCHITECTURE.md          # Детальная архитектура
│
├── .env.example
├── .gitignore
└── README.md
```

---

## 🗄 База Данных - Основные Сущности

### Users (Пользователи)

- id, email, password_hash, role (user/author/admin)
- created_at, updated_at

### Routes (Маршруты)

- id, title, description, author_id
- city, theme, duration_minutes, difficulty
- price, status (draft/pending/published/rejected)
- rating, purchases_count
- created_at, updated_at

### RoutePoints (Точки маршрута)

- id, route_id, sequence_number
- lat, lng (PostGIS Point)
- title, description
- audio_url, audio_duration_seconds
- transcript
- trigger_radius_meters

### Purchases (Покупки)

- id, user_id, route_id, amount
- payment_provider_id (YooKassa payment ID)
- status (pending/completed/failed)
- created_at

### Payouts (Выплаты авторам)

- id, author_id, amount, period_start, period_end
- status (pending/completed)
- completed_at

### Reviews (Отзывы)

- id, user_id, route_id, rating, comment
- created_at

---

## 🔌 Ключевые API Эндпоинты

### Публичные

- `GET /api/routes` - Список маршрутов (фильтры, пагинация)
- `GET /api/routes/:id` - Детали маршрута
- `POST /api/auth/register` - Регистрация
- `POST /api/auth/login` - Вход

### Защищенные (User)

- `POST /api/payments/create` - Создание платежа
- `POST /api/payments/webhook` - Webhook от ЮKassa
- `GET /api/users/me/purchases` - Купленные маршруты
- `GET /api/routes/:id/content` - Полный контент (для владельцев)
- `POST /api/routes/:id/reviews` - Оставить отзыв
- `POST /api/routes/:id/download` - Подготовка офлайн-кэша

### Защищенные (Author)

- `POST /api/author/routes` - Создать маршрут
- `PUT /api/author/routes/:id` - Редактировать
- `GET /api/author/dashboard` - Статистика продаж
- `POST /api/author/upload-audio` - Загрузка аудио (S3)

### Защищенные (Admin)

- `GET /api/admin/routes/pending` - Маршруты на модерации
- `POST /api/admin/routes/:id/approve` - Одобрить
- `POST /api/admin/routes/:id/reject` - Отклонить
- `GET /api/admin/analytics` - Аналитика платформы

---

## 🎯 Приоритеты Реализации (MVP)

### Phase 1: Инфраструктура (Week 1)

1. ✅ Setup Backend (Express + TypeScript + PostgreSQL)
2. ✅ Setup Frontend (React + TypeScript + Tailwind + Vite)
3. ✅ Базовая аутентификация (JWT)
4. ✅ DB миграции и seed данные

### Phase 2: Ядро Функциональности (Week 2-3)

5. ✅ Каталог маршрутов (backend + frontend)
6. ✅ Страница маршрута с картой
7. ✅ AudioPlayer с MediaSession API
8. ✅ GPS Navigation Service
9. ✅ Интеграция Яндекс.Карт

### Phase 3: Монетизация (Week 4)

10. ✅ ЮKassa интеграция
11. ✅ Система покупок
12. ✅ Распределение доходов (70/30)
13. ✅ Генерация signed URLs для аудио

### Phase 4: PWA & Offline (Week 5)

14. ✅ Service Worker настройка
15. ✅ Офлайн-кэширование аудио и карт
16. ✅ Синхронизация данных

### Phase 5: Контент и Управление (Week 6)

17. ✅ Личный кабинет автора
18. ✅ Route Creator с редактором карты
19. ✅ Админ-панель с модерацией

### Phase 6: Полировка и Деплой (Week 7)

20. ✅ Performance оптимизация (Code splitting, lazy loading)
21. ✅ Docker setup
22. ✅ CI/CD pipeline
23. ✅ Документация деплоя

---

## 🚀 Технические Решения и Обоснования

### 1. Выбор Vite вместо CRA

**Почему**: Значительно быстрее HMR, нативный ESM, лучше поддержка TypeScript, встроенный PWA plugin.

### 2. Zustand для State Management

**Почему**: Минималистичный, TypeScript-friendly, нет boilerplate как у Redux. Идеален для небольшого MVP.

### 3. PostGIS расширение PostgreSQL

**Почему**: Эффективные геопространственные запросы, индексация координат, встроенные функции расчета расстояний.

### 4. Redis для сессий и кэша

**Почему**: Быстрый доступ к часто запрашиваемым данным (детали маршрутов), управление JWT токенами в blacklist.

### 5. AWS S3 с Signed URLs

**Почему**: Защита контента от прямого доступа, масштабируемость, CDN интеграция для быстрой загрузки.

### 6. Workbox для Service Worker

**Почему**: Проверенное решение от Google, стратегии кэширования из коробки, precaching манифест.

### 7. MediaSession API

**Почему**: Нативные элементы управления на lock screen, интеграция с Bluetooth устройствами, улучшенный UX.

---

## 📊 Метрики Успеха MVP

### Производительность

- LCP < 2.5s
- FID < 100ms
- CLS < 0.1
- Time to Interactive < 3.5s

### Функциональность

- GPS точность < 10 метров
- Офлайн работа без ошибок
- Аудио воспроизведение в фоне
- Успешные платежи 99%+

### Бизнес

- Конверсия просмотр → покупка > 5%
- Время на платформе > 30 мин
- Повторные покупки > 20%

---

## 🔒 Безопасность

1. **Аутентификация**: JWT с refresh tokens, HTTP-only cookies
2. **Авторизация**: Role-based access control (RBAC)
3. **Контент**: Signed URLs с TTL 1 час
4. **Платежи**: Webhook verification с секретным ключом
5. **SQL Injection**: Parameterized queries (TypeORM)
6. **XSS**: Content Security Policy headers
7. **CORS**: Whitelist доменов
8. **Rate Limiting**: Express rate limiter

---

## 📝 Следующие Шаги

1. ✅ Создание детальной схемы БД (DATABASE.md)
2. ✅ API спецификация (API.md)
3. ✅ Backend реализация
4. ✅ Frontend реализация
5. ✅ Интеграция сервисов
6. ✅ Тестирование
7. ✅ Документация деплоя (DEPLOYMENT.md)

---

**Дата создания**: 2025-10-11  
**Версия**: 1.0.0  
**Статус**: В разработке
