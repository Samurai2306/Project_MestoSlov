# 🗄️ База Данных - МестоСлов

## Обзор

База данных **МестоСлов** построена на **PostgreSQL 15+** с расширением **PostGIS** для эффективной работы с геопространственными данными.

### Ключевые Технологии

- **PostgreSQL 15+**: Основная СУБД
- **PostGIS**: Расширение для работы с геоданными
- **TypeORM**: ORM для Node.js
- **Redis**: Кэширование и сессии

---

## 📊 ER-Диаграмма

```
┌─────────────┐         ┌──────────────┐         ┌─────────────┐
│    Users    │─────────│   Routes     │─────────│ RoutePoints │
│             │ 1     * │              │ 1     * │             │
│ - id        │         │ - id         │         │ - id        │
│ - email     │         │ - author_id  │         │ - route_id  │
│ - role      │         │ - title      │         │ - lat, lng  │
└─────────────┘         │ - price      │         │ - audio_url │
       │                └──────────────┘         └─────────────┘
       │                       │
       │                       │
       │                ┌──────┴───────┐
       │                │              │
       │         ┌──────▼──────┐ ┌────▼────────┐
       │         │  Purchases  │ │   Reviews   │
       │         │             │ │             │
       └─────────│ - user_id   │ │ - user_id   │
                 │ - route_id  │ │ - route_id  │
                 │ - amount    │ │ - rating    │
                 └─────────────┘ └─────────────┘

┌──────────────┐
│   Payouts    │
│              │
│ - author_id  │
│ - amount     │
│ - status     │
└──────────────┘
```

---

## 📋 Детальная Схема Таблиц

### 1. Users (Пользователи)

Хранит информацию о всех пользователях системы: путешественники, авторы и администраторы.

```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,

    -- Роли: 'user', 'author', 'admin'
    role VARCHAR(50) NOT NULL DEFAULT 'user',

    -- Профиль
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    avatar_url VARCHAR(500),
    bio TEXT,

    -- Для авторов
    author_verified BOOLEAN DEFAULT FALSE,
    author_description TEXT,

    -- Системные поля
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_login_at TIMESTAMP WITH TIME ZONE,

    -- Индексы
    CONSTRAINT users_email_check CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$')
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_created_at ON users(created_at DESC);
```

**Обоснование**:

- `UUID` вместо integer ID для безопасности и распределенности
- `role` для RBAC (Role-Based Access Control)
- `author_verified` для процесса верификации авторов

---

### 2. Routes (Маршруты)

Основная сущность - аудиомаршруты, созданные авторами.

```sql
CREATE TABLE routes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    author_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

    -- Основная информация
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    cover_image_url VARCHAR(500),

    -- Категоризация
    city VARCHAR(100) NOT NULL,
    theme VARCHAR(100), -- 'история', 'архитектура', 'природа', 'еда' и т.д.
    difficulty VARCHAR(50), -- 'легкий', 'средний', 'сложный'

    -- Характеристики
    duration_minutes INTEGER NOT NULL, -- Примерная длительность прохождения
    distance_km DECIMAL(10, 2), -- Расстояние в километрах
    points_count INTEGER DEFAULT 0, -- Количество точек

    -- Ценообразование
    price DECIMAL(10, 2) NOT NULL, -- Цена в рублях
    pricing_type VARCHAR(50) DEFAULT 'one_time', -- 'one_time', 'subscription'

    -- Статус
    status VARCHAR(50) DEFAULT 'draft', -- 'draft', 'pending', 'published', 'rejected', 'archived'
    rejection_reason TEXT,

    -- Метрики
    rating DECIMAL(3, 2) DEFAULT 0.00, -- От 0 до 5
    reviews_count INTEGER DEFAULT 0,
    purchases_count INTEGER DEFAULT 0,
    views_count INTEGER DEFAULT 0,

    -- Временные метки
    published_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    -- Полнотекстовый поиск
    search_vector tsvector,

    CONSTRAINT routes_price_positive CHECK (price >= 0),
    CONSTRAINT routes_rating_range CHECK (rating >= 0 AND rating <= 5),
    CONSTRAINT routes_duration_positive CHECK (duration_minutes > 0)
);

-- Индексы
CREATE INDEX idx_routes_author_id ON routes(author_id);
CREATE INDEX idx_routes_city ON routes(city);
CREATE INDEX idx_routes_theme ON routes(theme);
CREATE INDEX idx_routes_status ON routes(status);
CREATE INDEX idx_routes_rating ON routes(rating DESC);
CREATE INDEX idx_routes_purchases_count ON routes(purchases_count DESC);
CREATE INDEX idx_routes_published_at ON routes(published_at DESC);
CREATE INDEX idx_routes_search_vector ON routes USING GIN(search_vector);

-- Триггер для автоматического обновления search_vector
CREATE TRIGGER routes_search_vector_update
BEFORE INSERT OR UPDATE ON routes
FOR EACH ROW EXECUTE FUNCTION
tsvector_update_trigger(search_vector, 'pg_catalog.russian', title, description, city);
```

**Обоснование**:

- `search_vector` для быстрого полнотекстового поиска на русском языке
- `pricing_type` для будущей поддержки подписок
- `status` workflow для модерации контента
- Индексы по всем полям фильтрации

---

### 3. RoutePoints (Точки маршрута)

Конкретные GPS-координаты и связанный с ними аудиоконтент.

```sql
-- Убедимся, что PostGIS установлен
CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE route_points (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    route_id UUID NOT NULL REFERENCES routes(id) ON DELETE CASCADE,

    -- Порядок точек на маршруте
    sequence_number INTEGER NOT NULL,

    -- Геолокация (PostGIS)
    location GEOGRAPHY(POINT, 4326) NOT NULL, -- WGS84

    -- Для удобства, дублируем lat/lng
    lat DECIMAL(10, 8) NOT NULL,
    lng DECIMAL(11, 8) NOT NULL,

    -- Контент точки
    title VARCHAR(255) NOT NULL,
    description TEXT,

    -- Аудио
    audio_url VARCHAR(500) NOT NULL,
    audio_duration_seconds INTEGER NOT NULL,
    audio_file_size_bytes BIGINT,

    -- Текстовая расшифровка для офлайн и SEO
    transcript TEXT,

    -- Параметры триггера
    trigger_radius_meters INTEGER DEFAULT 50, -- Радиус активации (метры)

    -- Временные метки
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    UNIQUE(route_id, sequence_number),
    CONSTRAINT route_points_lat_range CHECK (lat >= -90 AND lat <= 90),
    CONSTRAINT route_points_lng_range CHECK (lng >= -180 AND lng <= 180),
    CONSTRAINT route_points_trigger_radius_positive CHECK (trigger_radius_meters > 0)
);

-- Индексы
CREATE INDEX idx_route_points_route_id ON route_points(route_id);
CREATE INDEX idx_route_points_sequence ON route_points(route_id, sequence_number);

-- ВАЖНО: Пространственный индекс для быстрого поиска ближайших точек
CREATE INDEX idx_route_points_location ON route_points USING GIST(location);

-- Функция для расчета расстояния между точками (в метрах)
CREATE OR REPLACE FUNCTION calculate_distance_meters(
    lat1 DECIMAL, lng1 DECIMAL,
    lat2 DECIMAL, lng2 DECIMAL
) RETURNS DECIMAL AS $$
BEGIN
    RETURN ST_Distance(
        ST_MakePoint(lng1, lat1)::geography,
        ST_MakePoint(lng2, lat2)::geography
    );
END;
$$ LANGUAGE plpgsql IMMUTABLE;
```

**Обоснование**:

- **PostGIS GEOGRAPHY** тип для точных расчетов на сфере Земли
- **GIST индекс** для O(log n) поиска ближайших точек
- `trigger_radius_meters` конфигурируем на уровне точки
- `sequence_number` для определения порядка воспроизведения

---

### 4. Purchases (Покупки)

Транзакции покупок маршрутов пользователями.

```sql
CREATE TABLE purchases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    route_id UUID NOT NULL REFERENCES routes(id) ON DELETE CASCADE,

    -- Финансы
    amount DECIMAL(10, 2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'RUB',

    -- Интеграция с ЮKassa
    payment_provider VARCHAR(50) DEFAULT 'yookassa',
    payment_provider_id VARCHAR(255) UNIQUE, -- ID платежа в ЮKassa
    payment_method VARCHAR(50), -- 'bank_card', 'yoo_money', и т.д.

    -- Статус платежа
    status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'completed', 'failed', 'refunded'

    -- Метаданные
    metadata JSONB, -- Дополнительная информация о платеже

    -- Временные метки
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE,

    -- Ограничение: один пользователь не может купить маршрут дважды
    UNIQUE(user_id, route_id),
    CONSTRAINT purchases_amount_positive CHECK (amount > 0)
);

-- Индексы
CREATE INDEX idx_purchases_user_id ON purchases(user_id);
CREATE INDEX idx_purchases_route_id ON purchases(route_id);
CREATE INDEX idx_purchases_status ON purchases(status);
CREATE INDEX idx_purchases_created_at ON purchases(created_at DESC);
CREATE INDEX idx_purchases_payment_provider_id ON purchases(payment_provider_id);
```

**Обоснование**:

- `UNIQUE(user_id, route_id)` предотвращает дубликаты покупок
- `payment_provider_id` для сверки с webhook'ами ЮKassa
- `JSONB metadata` для гибкости хранения дополнительных данных

---

### 5. Payouts (Выплаты авторам)

Отслеживание выплат авторам за проданный контент (70% от суммы).

```sql
CREATE TABLE payouts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    author_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

    -- Финансы
    amount DECIMAL(10, 2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'RUB',

    -- Период выплаты
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,

    -- Детали
    purchases_count INTEGER DEFAULT 0, -- Количество продаж в периоде
    total_revenue DECIMAL(10, 2), -- Общая выручка (100%)
    platform_fee DECIMAL(10, 2), -- Комиссия платформы (30%)

    -- Статус
    status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'processing', 'completed', 'failed'

    -- Банковские реквизиты (зашифрованные)
    bank_details_encrypted TEXT,

    -- Временные метки
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE,

    -- Метаданные транзакции
    transaction_id VARCHAR(255),
    notes TEXT,

    CONSTRAINT payouts_amount_positive CHECK (amount > 0)
);

-- Индексы
CREATE INDEX idx_payouts_author_id ON payouts(author_id);
CREATE INDEX idx_payouts_status ON payouts(status);
CREATE INDEX idx_payouts_period ON payouts(period_start, period_end);
CREATE INDEX idx_payouts_created_at ON payouts(created_at DESC);
```

**Обоснование**:

- Хранение периода для ежемесячных/еженедельных выплат
- `purchases_count` и `total_revenue` для прозрачности
- `bank_details_encrypted` - чувствительные данные должны быть зашифрованы

---

### 6. Reviews (Отзывы)

Отзывы пользователей о пройденных маршрутах.

```sql
CREATE TABLE reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    route_id UUID NOT NULL REFERENCES routes(id) ON DELETE CASCADE,

    -- Оценка и отзыв
    rating INTEGER NOT NULL, -- 1-5 звезд
    comment TEXT,

    -- Модерация
    is_moderated BOOLEAN DEFAULT FALSE,
    is_visible BOOLEAN DEFAULT TRUE,

    -- Временные метки
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    -- Один пользователь может оставить только один отзыв на маршрут
    UNIQUE(user_id, route_id),
    CONSTRAINT reviews_rating_range CHECK (rating >= 1 AND rating <= 5)
);

-- Индексы
CREATE INDEX idx_reviews_route_id ON reviews(route_id);
CREATE INDEX idx_reviews_user_id ON reviews(user_id);
CREATE INDEX idx_reviews_created_at ON reviews(created_at DESC);
CREATE INDEX idx_reviews_visible ON reviews(is_visible) WHERE is_visible = TRUE;

-- Триггер для автоматического обновления рейтинга маршрута
CREATE OR REPLACE FUNCTION update_route_rating() RETURNS TRIGGER AS $$
BEGIN
    UPDATE routes SET
        rating = (
            SELECT COALESCE(AVG(rating), 0)
            FROM reviews
            WHERE route_id = NEW.route_id AND is_visible = TRUE
        ),
        reviews_count = (
            SELECT COUNT(*)
            FROM reviews
            WHERE route_id = NEW.route_id AND is_visible = TRUE
        ),
        updated_at = NOW()
    WHERE id = NEW.route_id;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER reviews_update_route_rating
AFTER INSERT OR UPDATE OR DELETE ON reviews
FOR EACH ROW EXECUTE FUNCTION update_route_rating();
```

**Обоснование**:

- Автоматический пересчет рейтинга через триггеры
- `is_visible` для модерации без удаления
- `UNIQUE(user_id, route_id)` - один отзыв от пользователя

---

### 7. RouteAnalytics (Аналитика)

Детальная аналитика просмотров и взаимодействий с маршрутами.

```sql
CREATE TABLE route_analytics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    route_id UUID NOT NULL REFERENCES routes(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,

    -- Тип события
    event_type VARCHAR(50) NOT NULL, -- 'view', 'play', 'complete', 'download_offline'

    -- Геолокация события (опционально)
    location GEOGRAPHY(POINT, 4326),

    -- Метаданные
    device_type VARCHAR(50), -- 'mobile', 'tablet', 'desktop'
    browser VARCHAR(100),

    -- Временная метка
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Индексы
CREATE INDEX idx_route_analytics_route_id ON route_analytics(route_id);
CREATE INDEX idx_route_analytics_event_type ON route_analytics(event_type);
CREATE INDEX idx_route_analytics_created_at ON route_analytics(created_at DESC);

-- Партиционирование по месяцам для оптимизации (опционально)
-- CREATE TABLE route_analytics_2025_10 PARTITION OF route_analytics
-- FOR VALUES FROM ('2025-10-01') TO ('2025-11-01');
```

**Обоснование**:

- Отдельная таблица для не блокирующей записи событий
- Подготовка к партиционированию для масштабирования
- `user_id` может быть NULL для анонимных пользователей

---

## 🔐 Дополнительные Таблицы для Безопасности

### 8. RefreshTokens (Токены обновления)

```sql
CREATE TABLE refresh_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token VARCHAR(500) UNIQUE NOT NULL,

    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    -- Информация об устройстве
    device_info JSONB
);

CREATE INDEX idx_refresh_tokens_user_id ON refresh_tokens(user_id);
CREATE INDEX idx_refresh_tokens_token ON refresh_tokens(token);
CREATE INDEX idx_refresh_tokens_expires_at ON refresh_tokens(expires_at);
```

---

## 📈 Представления (Views)

### AuthorDashboardStats (Статистика автора)

```sql
CREATE VIEW author_dashboard_stats AS
SELECT
    u.id AS author_id,
    u.first_name,
    u.last_name,
    COUNT(DISTINCT r.id) AS total_routes,
    COUNT(DISTINCT CASE WHEN r.status = 'published' THEN r.id END) AS published_routes,
    COALESCE(SUM(p.amount), 0) AS total_revenue,
    COALESCE(SUM(p.amount) * 0.70, 0) AS author_earnings,
    COUNT(DISTINCT p.id) AS total_sales,
    COALESCE(AVG(r.rating), 0) AS average_rating
FROM users u
LEFT JOIN routes r ON u.id = r.author_id
LEFT JOIN purchases p ON r.id = p.route_id AND p.status = 'completed'
WHERE u.role = 'author'
GROUP BY u.id, u.first_name, u.last_name;
```

---

## 🔄 Миграции

### Пример создания первой миграции

```typescript
// migrations/1697000000000-InitialSchema.ts
import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1697000000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Создание расширения PostGIS
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS postgis;`);

    // Создание таблиц (SQL из выше)
    await queryRunner.query(`
            CREATE TABLE users (
                -- ... весь SQL
            );
        `);

    // ... остальные таблицы
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS reviews CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS purchases CASCADE;`);
    // ... в обратном порядке
  }
}
```

---

## 🗃️ Redis Schema

Redis используется для кэширования и сессий:

### Структура ключей

```
# Кэш деталей маршрута (TTL: 1 час)
route:details:{route_id} -> JSON

# Кэш списка маршрутов (TTL: 5 минут)
routes:catalog:{filters_hash} -> JSON[]

# JWT Blacklist (TTL: время жизни токена)
jwt:blacklist:{token} -> 1

# Rate limiting
rate_limit:{ip}:{endpoint} -> counter (TTL: 1 минута)

# Сессии пользователей (TTL: 7 дней)
session:{session_id} -> JSON
```

---

## 🎯 Оптимизация Запросов

### 1. Поиск ближайших точек маршрута

```sql
-- Найти точки в радиусе 100 метров от текущей позиции
SELECT
    rp.*,
    ST_Distance(location, ST_MakePoint($1, $2)::geography) AS distance
FROM route_points rp
WHERE
    route_id = $3
    AND ST_DWithin(
        location,
        ST_MakePoint($1, $2)::geography,
        100 -- meters
    )
ORDER BY distance ASC
LIMIT 1;
```

### 2. Поиск маршрутов с фильтрами

```sql
SELECT
    r.*,
    u.first_name || ' ' || u.last_name AS author_name,
    u.avatar_url AS author_avatar
FROM routes r
JOIN users u ON r.author_id = u.id
WHERE
    r.status = 'published'
    AND r.city = $1 -- фильтр по городу
    AND r.price <= $2 -- максимальная цена
    AND r.difficulty = ANY($3) -- массив сложностей
ORDER BY
    CASE $4
        WHEN 'rating' THEN r.rating
        WHEN 'popularity' THEN r.purchases_count
        ELSE r.published_at
    END DESC
LIMIT $5 OFFSET $6;
```

---

## 🔒 Безопасность

### Row-Level Security (RLS)

Для дополнительной защиты можно включить RLS:

```sql
-- Пример: Авторы видят только свои маршруты в черновиках
ALTER TABLE routes ENABLE ROW LEVEL SECURITY;

CREATE POLICY author_own_routes ON routes
    FOR ALL
    TO authenticated_user
    USING (author_id = current_user_id() OR status = 'published');
```

---

## 📊 Мониторинг

### Полезные запросы для мониторинга

```sql
-- Топ-10 самых продаваемых маршрутов
SELECT title, purchases_count, rating
FROM routes
WHERE status = 'published'
ORDER BY purchases_count DESC
LIMIT 10;

-- Средний чек
SELECT AVG(amount) AS average_purchase
FROM purchases
WHERE status = 'completed';

-- Конверсия просмотр -> покупка
SELECT
    r.views_count,
    r.purchases_count,
    ROUND((r.purchases_count::decimal / NULLIF(r.views_count, 0)) * 100, 2) AS conversion_rate
FROM routes r
WHERE r.status = 'published'
ORDER BY conversion_rate DESC;
```

---

## 📝 Seed Data

Для разработки и тестирования создадим seed-скрипт с тестовыми данными:

```sql
-- Тестовые пользователи
INSERT INTO users (email, password_hash, role, first_name, last_name) VALUES
('admin@mestoslov.ru', '$2b$10$...', 'admin', 'Иван', 'Админов'),
('author@mestoslov.ru', '$2b$10$...', 'author', 'Мария', 'Гидова'),
('user@mestoslov.ru', '$2b$10$...', 'user', 'Петр', 'Путешественников');

-- Тестовый маршрут
INSERT INTO routes (...) VALUES (...);
```

---

**Версия**: 1.0.0  
**Последнее обновление**: 2025-10-11
