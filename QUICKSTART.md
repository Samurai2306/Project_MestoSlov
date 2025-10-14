# ⚡ Quick Start Guide - МестоСлов

Быстрое руководство по запуску проекта для разработчиков.

---

## 🚀 Запуск за 5 минут

### Предварительные Требования

- Node.js >= 18.0.0
- PostgreSQL >= 15
- Redis >= 7
- npm или yarn

### 1. Клонирование репозитория

```bash
git clone https://github.com/yourusername/mestoslov.git
cd mestoslov
```

### 2. Настройка environment variables

```bash
cp .env.example .env
```

Минимальные настройки для локальной разработки:

```env
# .env
DATABASE_URL=postgresql://postgres:password@localhost:5432/mestoslov
REDIS_URL=redis://localhost:6379
JWT_SECRET=development-secret-key-min-32-characters
FRONTEND_URL=http://localhost:5173
```

### 3. Установка зависимостей

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 4. Настройка базы данных

```bash
# Создайте БД
createdb mestoslov

# Включите PostGIS
psql mestoslov -c "CREATE EXTENSION IF NOT EXISTS postgis;"

# Запустите миграции
cd backend
npm run migration:run

# (Опционально) Заполните тестовыми данными
npm run seed
```

### 5. Запуск в Development режиме

Откройте два терминала:

**Терминал 1 - Backend:**

```bash
cd backend
npm run dev
```

**Терминал 2 - Frontend:**

```bash
cd frontend
npm run dev
```

### 6. Открыть в браузере

```
Frontend: http://localhost:5173
Backend API: http://localhost:3000
API Health: http://localhost:3000/health
```

---

## 🐳 Запуск с Docker (рекомендуется)

Самый простой способ — использовать Docker Compose:

```bash
# Убедитесь, что .env файл настроен
cp .env.example .env

# Запустите все сервисы
docker-compose up -d

# Проверьте статус
docker-compose ps

# Просмотр логов
docker-compose logs -f

# Запустите миграции
docker-compose exec backend npm run migration:run
```

Готово! Приложение доступно на `http://localhost`

---

## 📦 Структура Проекта

```
mestoslov/
├── backend/                # Node.js Backend
│   ├── src/
│   │   ├── config/        # Конфигурация
│   │   ├── models/        # TypeORM модели
│   │   ├── services/      # Бизнес-логика
│   │   ├── controllers/   # HTTP контроллеры
│   │   ├── middleware/    # Express middleware
│   │   ├── routes/        # API routes
│   │   └── utils/         # Утилиты
│   └── migrations/        # DB миграции
│
├── frontend/              # React PWA
│   ├── public/
│   ├── src/
│   │   ├── components/    # React компоненты
│   │   ├── services/      # API & Business logic
│   │   ├── store/         # Zustand stores
│   │   ├── pages/         # Страницы
│   │   └── hooks/         # Custom hooks
│   └── vite.config.ts
│
├── docs/                  # Документация
│   ├── API.md
│   ├── DATABASE.md
│   ├── DEPLOYMENT.md
│   └── ARCHITECTURE.md
│
├── docker/                # Docker файлы
├── .env.example
└── docker-compose.yml
```

---

## 🔑 Основные команды

### Backend

```bash
cd backend

# Development
npm run dev              # Запуск с hot reload

# Build
npm run build            # Компиляция TypeScript

# Production
npm start                # Запуск production build

# Database
npm run migration:generate  # Генерация миграции
npm run migration:run       # Запуск миграций
npm run migration:revert    # Откат последней миграции
npm run seed                # Заполнение тестовыми данными

# Testing
npm test                 # Запуск тестов
npm run test:watch       # Watch mode
npm run test:coverage    # Coverage report
```

### Frontend

```bash
cd frontend

# Development
npm run dev              # Запуск dev server

# Build
npm run build            # Production build

# Preview
npm run preview          # Preview production build

# Linting
npm run lint             # ESLint check
```

### Docker

```bash
# Запуск
docker-compose up -d

# Остановка
docker-compose stop

# Перезапуск
docker-compose restart

# Логи
docker-compose logs -f

# Выполнение команд в контейнере
docker-compose exec backend npm run migration:run
docker-compose exec postgres psql -U postgres mestoslov

# Очистка
docker-compose down -v   # Удаляет контейнеры и volumes
```

---

## 🧪 Тестовые данные

После запуска `npm run seed` будут созданы:

### Пользователи

| Email               | Password   | Role   |
| ------------------- | ---------- | ------ |
| admin@mestoslov.ru  | Admin123!  | admin  |
| author@mestoslov.ru | Author123! | author |
| user@mestoslov.ru   | User123!   | user   |

### Тестовые маршруты

- "Тайны Московского Кремля" (Москва, история)
- "Петербургские дворцы" (Санкт-Петербург, архитектура)

---

## 🐛 Troubleshooting

### Проблема: "Cannot connect to database"

**Решение:**

```bash
# Проверьте, запущен ли PostgreSQL
pg_isready

# Проверьте DATABASE_URL в .env
echo $DATABASE_URL

# Убедитесь, что БД создана
createdb mestoslov
```

### Проблема: "Redis connection failed"

**Решение:**

```bash
# Проверьте, запущен ли Redis
redis-cli ping

# Если не запущен
redis-server

# Или с Docker
docker run -d -p 6379:6379 redis:7-alpine
```

### Проблема: "Module not found"

**Решение:**

```bash
# Переустановите зависимости
rm -rf node_modules package-lock.json
npm install
```

### Проблема: "Port 3000 already in use"

**Решение:**

```bash
# Найдите процесс
lsof -i :3000

# Убейте процесс
kill -9 <PID>

# Или измените порт в .env
PORT=3001
```

---

## 📚 Полезные ссылки

- [Полная документация](README.md)
- [API Reference](docs/API.md)
- [Database Schema](docs/DATABASE.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Project Plan](PROJECT_PLAN.md)

---

## 🤝 Разработка

### Workflow

1. Создайте feature branch: `git checkout -b feature/my-feature`
2. Сделайте изменения
3. Запустите тесты: `npm test`
4. Commit: `git commit -m "feat: add my feature"`
5. Push: `git push origin feature/my-feature`
6. Создайте Pull Request

### Code Style

- **TypeScript Strict Mode** включен
- **ESLint** для линтинга
- **Prettier** для форматирования (если настроен)

### Git Commit Convention

```
feat: новая функция
fix: исправление бага
docs: обновление документации
style: форматирование кода
refactor: рефакторинг
test: добавление тестов
chore: обновление конфигурации
```

---

## 📞 Поддержка

Если возникли проблемы:

1. Проверьте [Troubleshooting](#-troubleshooting)
2. Изучите документацию в `/docs`
3. Создайте Issue на GitHub
4. Напишите в Telegram: @mestoslov_dev

---

**Успешной разработки! 🚀**
