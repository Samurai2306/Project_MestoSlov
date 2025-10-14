# 🚀 Deployment Guide - МестоСлов

Полная инструкция по деплою приложения МестоСлов на production сервер.

---

## 📋 Требования к Серверу

### Минимальные требования

- **CPU**: 2 cores
- **RAM**: 4 GB
- **Storage**: 50 GB SSD
- **OS**: Ubuntu 20.04 LTS или новее
- **Network**: Публичный IP адрес

### Рекомендуемые требования

- **CPU**: 4 cores
- **RAM**: 8 GB
- **Storage**: 100 GB SSD
- **OS**: Ubuntu 22.04 LTS

---

## 🛠 Подготовка Сервера

### 1. Обновление системы

```bash
sudo apt update && sudo apt upgrade -y
```

### 2. Установка Docker

```bash
# Установка необходимых пакетов
sudo apt install -y apt-transport-https ca-certificates curl software-properties-common

# Добавление GPG ключа Docker
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /usr/share/keyrings/docker-archive-keyring.gpg

# Добавление репозитория Docker
echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/docker-archive-keyring.gpg] https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

# Установка Docker
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io

# Добавление пользователя в группу docker
sudo usermod -aG docker $USER
```

### 3. Установка Docker Compose

```bash
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose
docker-compose --version
```

---

## 🔐 Настройка Environment Variables

### 1. Создайте `.env` файл в корне проекта:

```bash
nano .env
```

### 2. Заполните переменные окружения:

```env
# PostgreSQL
POSTGRES_USER=mestoslov_user
POSTGRES_PASSWORD=secure_random_password_here
POSTGRES_DB=mestoslov

# JWT
JWT_SECRET=your_super_secret_jwt_key_min_32_chars

# AWS S3
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your_aws_access_key
AWS_SECRET_ACCESS_KEY=your_aws_secret_key
AWS_S3_BUCKET=mestoslov-media

# YooKassa
YOOKASSA_SHOP_ID=your_yookassa_shop_id
YOOKASSA_SECRET_KEY=your_yookassa_secret_key
YOOKASSA_WEBHOOK_SECRET=your_webhook_secret

# Yandex Maps
YANDEX_MAPS_API_KEY=your_yandex_maps_api_key

# URLs
FRONTEND_URL=https://mestoslov.ru
VITE_API_URL=https://api.mestoslov.ru/api

# Email (optional)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
```

### 3. Установите правильные права доступа:

```bash
chmod 600 .env
```

---

## 🚢 Деплой с Docker Compose

### 1. Клонирование репозитория

```bash
git clone https://github.com/yourusername/mestoslov.git
cd mestoslov
```

### 2. Создание SSL сертификатов (для HTTPS)

```bash
# Установка certbot
sudo apt install -y certbot

# Получение сертификата
sudo certbot certonly --standalone -d mestoslov.ru -d www.mestoslov.ru

# Копирование сертификатов
sudo mkdir -p docker/nginx/ssl
sudo cp /etc/letsencrypt/live/mestoslov.ru/fullchain.pem docker/nginx/ssl/cert.pem
sudo cp /etc/letsencrypt/live/mestoslov.ru/privkey.pem docker/nginx/ssl/key.pem
```

### 3. Запуск приложения

```bash
# Сборка и запуск всех сервисов
docker-compose up -d

# Проверка статуса
docker-compose ps

# Просмотр логов
docker-compose logs -f
```

### 4. Запуск миграций базы данных

```bash
docker-compose exec backend npm run migration:run
```

### 5. (Опционально) Заполнение тестовыми данными

```bash
docker-compose exec backend npm run seed
```

---

## 🔧 Управление Приложением

### Просмотр логов

```bash
# Все сервисы
docker-compose logs -f

# Конкретный сервис
docker-compose logs -f backend
docker-compose logs -f frontend
```

### Остановка приложения

```bash
docker-compose stop
```

### Перезапуск приложения

```bash
docker-compose restart
```

### Обновление приложения

```bash
# Pull последних изменений
git pull origin main

# Пересборка и перезапуск
docker-compose down
docker-compose up -d --build

# Запуск новых миграций
docker-compose exec backend npm run migration:run
```

### Очистка (удаление всех данных)

```bash
docker-compose down -v
```

---

## 🌐 Настройка DNS

Укажите A-записи для вашего домена:

```
mestoslov.ru        -> YOUR_SERVER_IP
www.mestoslov.ru    -> YOUR_SERVER_IP
api.mestoslov.ru    -> YOUR_SERVER_IP
```

---

## 📊 Мониторинг

### Проверка здоровья сервисов

```bash
# Health check backend
curl http://localhost:3000/health

# Health check frontend
curl http://localhost/health
```

### Мониторинг ресурсов

```bash
# Docker stats
docker stats

# Disk usage
docker system df
```

### Логи PostgreSQL

```bash
docker-compose logs -f postgres
```

---

## 🔄 Backup и Восстановление

### Backup базы данных

```bash
# Создание backup
docker-compose exec postgres pg_dump -U mestoslov_user mestoslov > backup_$(date +%Y%m%d_%H%M%S).sql

# Или с сжатием
docker-compose exec postgres pg_dump -U mestoslov_user mestoslov | gzip > backup_$(date +%Y%m%d_%H%M%S).sql.gz
```

### Восстановление базы данных

```bash
# Из обычного backup
docker-compose exec -T postgres psql -U mestoslov_user mestoslov < backup.sql

# Из сжатого backup
gunzip -c backup.sql.gz | docker-compose exec -T postgres psql -U mestoslov_user mestoslov
```

### Автоматический Backup (cron)

Добавьте в crontab:

```bash
crontab -e

# Backup каждый день в 2:00 AM
0 2 * * * cd /path/to/mestoslov && docker-compose exec postgres pg_dump -U mestoslov_user mestoslov | gzip > /backups/mestoslov_$(date +\%Y\%m\%d).sql.gz
```

---

## 🔐 Безопасность

### 1. Firewall (UFW)

```bash
sudo ufw allow 22/tcp    # SSH
sudo ufw allow 80/tcp    # HTTP
sudo ufw allow 443/tcp   # HTTPS
sudo ufw enable
```

### 2. Fail2Ban

```bash
sudo apt install -y fail2ban
sudo systemctl enable fail2ban
sudo systemctl start fail2ban
```

### 3. Регулярные обновления

```bash
# Настройка автоматических обновлений безопасности
sudo apt install -y unattended-upgrades
sudo dpkg-reconfigure --priority=low unattended-upgrades
```

---

## 📈 Масштабирование

### Вертикальное масштабирование

Увеличьте ресурсы сервера (CPU, RAM).

### Горизонтальное масштабирование

#### 1. Load Balancer (Nginx)

```nginx
upstream backend_cluster {
    server backend1:3000;
    server backend2:3000;
    server backend3:3000;
}
```

#### 2. Database Replication

Настройте PostgreSQL master-slave репликацию.

#### 3. Redis Cluster

Для высокой доступности используйте Redis Sentinel или Cluster.

---

## 🐛 Troubleshooting

### Проблема: Backend не запускается

```bash
# Проверьте логи
docker-compose logs backend

# Проверьте доступность PostgreSQL
docker-compose exec postgres psql -U mestoslov_user -d mestoslov -c "SELECT 1"

# Перезапустите backend
docker-compose restart backend
```

### Проблема: Frontend показывает 502 Bad Gateway

```bash
# Проверьте статус backend
curl http://localhost:3000/health

# Проверьте nginx конфигурацию
docker-compose exec frontend nginx -t

# Перезапустите frontend
docker-compose restart frontend
```

### Проблема: Высокое использование памяти

```bash
# Проверьте использование
docker stats

# Увеличьте лимиты в docker-compose.yml
services:
  backend:
    mem_limit: 2g
```

---

## 📞 Поддержка

- **Email**: devops@mestoslov.ru
- **Telegram**: @mestoslov_support
- **GitHub Issues**: https://github.com/yourusername/mestoslov/issues

---

## 📝 Чеклист перед Production

- [ ] Все environment variables настроены
- [ ] SSL сертификаты установлены
- [ ] DNS записи настроены
- [ ] Firewall настроен
- [ ] Backup настроен
- [ ] Мониторинг настроен
- [ ] Логирование настроено
- [ ] Тестовые данные удалены
- [ ] Admin аккаунт создан
- [ ] AWS S3 bucket настроен
- [ ] ЮKassa webhooks настроены
- [ ] Yandex Maps API ключ активен

---

**Успешного деплоя! 🚀**
