# Quest Hub API

Backend API для Quest Hub с авторизацией через Google OAuth 2.0.

## Установка

1. Установите зависимости:
```bash
npm install
```

2. Создайте файл `.env` на основе `.env.example`:
```bash
cp .env.example .env
```

3. Заполните переменные окружения в `.env`:
   - `GOOGLE_CLIENT_ID` - ID клиента Google OAuth
   - `GOOGLE_CLIENT_SECRET` - Секрет клиента Google OAuth
   - `GOOGLE_CALLBACK_URL` - URL для callback (по умолчанию: `http://localhost:5000/api/auth/google/callback`)
   - `JWT_SECRET` - Секретный ключ для JWT токенов
   - `SESSION_SECRET` - Секретный ключ для сессий
   - `DATABASE_URL` - URL подключения к базе данных (Prisma)

4. Настройте Prisma (если еще не настроено):
```bash
npx prisma generate
npx prisma migrate dev
```

5. Запустите сервер:
```bash
npm start
# или для разработки с автоперезагрузкой:
npm run dev
```

## Google OAuth 2.0 Flow

### 1. Инициация авторизации
Пользователь переходит по адресу:
```
GET http://localhost:5000/api/auth/google
```

### 2. Авторизация через Google
Пользователь авторизуется через Google и разрешает доступ к профилю и email.

### 3. Callback обработка
После успешной авторизации Google перенаправляет на:
```
GET http://localhost:5000/api/auth/google/callback
```

### 4. Редирект на фронтенд с токеном
После обработки callback пользователь перенаправляется на фронтенд:
```
http://localhost:3000/oauth/success?token=JWT_TOKEN
```

### 5. Использование токена
Токен можно использовать для авторизованных запросов:
```bash
GET http://localhost:5000/api/auth/me
Authorization: Bearer JWT_TOKEN
```

## API Endpoints

### `GET /api/auth/google`
Инициация Google OAuth авторизации.

### `GET /api/auth/google/callback`
Callback endpoint для Google OAuth (обрабатывается автоматически).

### `GET /api/auth/me`
Получить информацию о текущем пользователе.
**Требуется:** `Authorization: Bearer <token>`

**Ответ:**
```json
{
  "user": {
    "id": "user-id",
    "email": "user@example.com",
    "name": "User Name",
    "photo": "https://...",
    "role": "PLAYER",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

### `GET /api/health`
Проверка работоспособности API.

## Структура проекта

```
quest-hub-api/
├── server.js                 # Главный файл сервера
├── package.json              # Зависимости проекта
├── .env                      # Переменные окружения (не коммитится)
├── .env.example             # Пример переменных окружения
├── src/
│   ├── config/
│   │   └── passport.js      # Конфигурация Passport с Google стратегией
│   └── routes/
│       └── auth.js          # Маршруты авторизации
└── prisma/
    └── schema.prisma        # Схема базы данных Prisma
```

## Безопасность

⚠️ **Важно для продакшена:**
- Используйте сильные секретные ключи для `JWT_SECRET` и `SESSION_SECRET`
- Настройте HTTPS
- Используйте Redis или другую БД для сессий вместо in-memory
- Настройте CORS правильно для вашего домена
- Не коммитьте `.env` файл в репозиторий

## Примечания

- Новые пользователи автоматически создаются с ролью `PLAYER`
- Пароль не хранится для OAuth-пользователей
- JWT токен действителен 7 дней
- Сессии хранятся в памяти (для dev), в продакшене используйте Redis




