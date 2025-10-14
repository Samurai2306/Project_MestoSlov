# 🗺️ МестоСлов - Аудиоэкскурсии с Геолокацией

> Progressive Web Application для аутентичных аудиомаршрутов по России

[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue.svg)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18.2-61dafb.svg)](https://reactjs.org/)
[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-336791.svg)](https://www.postgresql.org/)

## 📖 О Проекте

**МестоСлов** — технологическая платформа, предоставляющая доступ к аутентичной России через личные аудиорассказы местных жителей. Приложение позволяет авторам легко монетизировать свои маршруты, а путешественникам — открывать малоизвестные места с независимостью от гидов и расписаний.

### ✨ Ключевые Возможности

- 🎧 **Аудионавигация**: Автоматическое воспроизведение историй при достижении точек маршрута
- 📍 **GPS-трекинг**: Отслеживание позиции в реальном времени с высокой точностью
- 🗺️ **Интерактивные карты**: Яндекс.Карты с маркерами и полилиниями маршрутов
- 📵 **Офлайн-режим**: Полная функциональность без интернета (PWA + Service Worker)
- 💳 **Безопасные платежи**: Интеграция с ЮKassa для покупки контента
- 💰 **Монетизация**: Авторы получают 70% от продаж своих маршрутов
- 🎨 **Современный UI**: Responsive дизайн с Tailwind CSS
- 🔒 **Защита контента**: Signed URLs с ограниченным временем доступа

---

## 🏗️ Технический Стек

### Frontend

- **React 18+** с TypeScript
- **Tailwind CSS** для стилизации
- **Zustand** для state management
- **React Router** для навигации
- **Vite** как build tool
- **Workbox** для Service Worker

### Backend

- **Node.js 18+** с TypeScript
- **Express** веб-фреймворк
- **PostgreSQL 15+** с PostGIS расширением
- **Redis** для кэширования и сессий
- **TypeORM** для работы с БД
- **JWT** для аутентификации

### Инфраструктура

- **AWS S3** для хранения аудио и изображений
- **ЮKassa API** для платежей
- **Яндекс.Карты API** для картографии
- **Docker** для контейнеризации

---

## 🚀 Быстрый Старт

### Предварительные Требования

- Node.js >= 18.0.0
- PostgreSQL >= 15.0
- Redis >= 7.0
- Docker (опционально)
- Аккаунты: AWS S3, ЮKassa, Яндекс.Карты API

### 1. Клонирование Репозитория

```bash
git clone https://github.com/yourusername/mestoslov.git
cd mestoslov
```

### 2. Настройка Окружения

Скопируйте `.env.example` в `.env` и заполните переменные:

```bash
cp .env.example .env
```

Пример `.env`:

```env
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/mestoslov
REDIS_URL=redis://localhost:6379

# JWT
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=7d

# AWS S3
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your-aws-access-key
AWS_SECRET_ACCESS_KEY=your-aws-secret-key
AWS_S3_BUCKET=mestoslov-media

# YooKassa
YOOKASSA_SHOP_ID=your-shop-id
YOOKASSA_SECRET_KEY=your-secret-key

# Yandex Maps
YANDEX_MAPS_API_KEY=your-yandex-maps-key

# Frontend URL (for CORS)
FRONTEND_URL=http://localhost:5173

# Backend
PORT=3000
NODE_ENV=development
```

### 3. Установка Зависимостей

#### Backend

```bash
cd backend
npm install
```

#### Frontend

```bash
cd frontend
npm install
```

### 4. Настройка Базы Данных

```bash
cd backend

# Создайте БД
createdb mestoslov

# Включите PostGIS расширение
psql mestoslov -c "CREATE EXTENSION IF NOT EXISTS postgis;"

# Запустите миграции
npm run migration:run

# (Опционально) Заполните тестовыми данными
npm run seed
```

### 5. Запуск в Development Режиме

#### Вариант A: Без Docker

Откройте два терминала:

**Терминал 1 (Backend):**

```bash
cd backend
npm run dev
```

**Терминал 2 (Frontend):**

```bash
cd frontend
npm run dev
```

Приложение доступно на `http://localhost:5173`

#### Вариант B: С Docker

```bash
docker-compose up
```

---

## 📁 Структура Проекта

```
mestoslov/
├── backend/              # Node.js Backend
│   ├── src/
│   │   ├── config/      # Конфигурация
│   │   ├── models/      # ORM модели
│   │   ├── services/    # Бизнес-логика
│   │   ├── controllers/ # HTTP handlers
│   │   ├── middleware/  # Express middleware
│   │   └── utils/       # Утилиты
│   └── migrations/      # DB миграции
│
├── frontend/            # React PWA
│   ├── public/
│   │   ├── manifest.json
│   │   └── service-worker.js
│   ├── src/
│   │   ├── components/  # React компоненты
│   │   ├── services/    # API & Business logic
│   │   ├── store/       # Zustand stores
│   │   └── hooks/       # Custom hooks
│   └── vite.config.ts
│
├── docs/                # Документация
│   ├── API.md
│   ├── DATABASE.md
│   └── DEPLOYMENT.md
│
└── docker/              # Docker конфигурация
```

---

## 🧪 Тестирование

### Backend Tests

```bash
cd backend
npm test
npm run test:coverage
```

### Frontend Tests

```bash
cd frontend
npm test
npm run test:e2e
```

---

## 📦 Деплой

### Production Build

#### Backend

```bash
cd backend
npm run build
npm start
```

#### Frontend

```bash
cd frontend
npm run build
# Сгенерированные файлы в dist/
```

### Docker Production

```bash
docker-compose -f docker-compose.prod.yml up -d
```

Подробная инструкция: [DEPLOYMENT.md](docs/DEPLOYMENT.md)

---

## 📚 Документация

- [API Documentation](docs/API.md) - Полное описание REST API
- [Database Schema](docs/DATABASE.md) - Схема базы данных
- [Architecture](docs/ARCHITECTURE.md) - Архитектурные решения
- [Deployment Guide](docs/DEPLOYMENT.md) - Инструкции по деплою

---

## 🗺️ Roadmap

### MVP (Текущая версия)

- ✅ Каталог маршрутов с фильтрацией
- ✅ GPS-навигация с аудио
- ✅ Офлайн-режим
- ✅ ЮKassa интеграция
- ✅ Личный кабинет автора
- ✅ Админ-панель

### Post-MVP (Планы)

- [ ] iOS/Android нативные приложения
- [ ] Социальные функции (друзья, лента)
- [ ] AR режим (дополненная реальность)
- [ ] Голосовые комментарии пользователей
- [ ] Gamification (достижения, badges)
- [ ] Мультиязычность
- [ ] Интеграция с Apple/Google Pay

---

## 🤝 Вклад в Проект

Мы приветствуем вклад в проект! Пожалуйста:

1. Fork репозиторий
2. Создайте feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit изменения (`git commit -m 'Add some AmazingFeature'`)
4. Push в branch (`git push origin feature/AmazingFeature`)
5. Откройте Pull Request

---

## 📄 Лицензия

Этот проект лицензирован под MIT License - см. [LICENSE](LICENSE) для деталей.

---

## 👥 Команда

- **Product Owner**: [Your Name]
- **Tech Lead**: [Your Name]
- **Frontend**: [Your Name]
- **Backend**: [Your Name]

---

## 📞 Контакты

- **Email**: hello@mestoslov.ru
- **Telegram**: @mestoslov
- **Website**: https://mestoslov.ru

---

## 🙏 Благодарности

- [React](https://reactjs.org/)
- [TypeScript](https://www.typescriptlang.org/)
- [Яндекс.Карты](https://yandex.ru/dev/maps/)
- [ЮKassa](https://yookassa.ru/)

---

**Made with ❤️ in Russia**
