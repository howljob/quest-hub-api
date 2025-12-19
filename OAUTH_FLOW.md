# Google OAuth 2.0 Flow - Пример запросов

## Полный процесс авторизации

### Шаг 1: Инициация авторизации

Пользователь переходит по адресу или нажимает кнопку "Войти через Google":

```
GET http://localhost:5000/api/auth/google
```

**Что происходит:**
- Пользователь перенаправляется на страницу авторизации Google
- Google запрашивает разрешение на доступ к профилю и email

---

### Шаг 2: Авторизация через Google

Пользователь авторизуется в Google и предоставляет разрешения.

---

### Шаг 3: Callback обработка

После успешной авторизации Google автоматически перенаправляет на:

```
GET http://localhost:5000/api/auth/google/callback?code=AUTHORIZATION_CODE
```

**Что происходит на сервере:**
1. Passport обменивает authorization code на access token
2. Получает данные профиля пользователя из Google
3. Ищет пользователя в базе данных по email
4. Если пользователя нет - создает нового с ролью `PLAYER`
5. Генерирует JWT токен на основе `id` пользователя
6. Перенаправляет на фронтенд с токеном

---

### Шаг 4: Редирект на фронтенд с токеном

Пользователь перенаправляется на:

```
http://localhost:3000/oauth/success?token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJjbHV4eHh4eHh4eCIsImVtYWlsIjoidXNlckBleGFtcGxlLmNvbSIsImlhdCI6MTcwMDAwMDAwMCwiZXhwIjoxNzAwNjA0ODAwfQ.example_signature
```

**На фронтенде:**
```javascript
// Пример обработки на фронтенде (React/Vue/etc)
const urlParams = new URLSearchParams(window.location.search);
const token = urlParams.get('token');

if (token) {
    // Сохранить токен в localStorage или cookie
    localStorage.setItem('authToken', token);
    
    // Перенаправить на главную страницу или dashboard
    window.location.href = '/';
}
```

---

### Шаг 5: Использование токена для авторизованных запросов

Теперь токен можно использовать для получения информации о пользователе:

```bash
GET http://localhost:5000/api/auth/me
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Пример с curl:**
```bash
curl -X GET http://localhost:5000/api/auth/me \
  -H "Authorization: Bearer YOUR_JWT_TOKEN_HERE"
```

**Пример с JavaScript (fetch):**
```javascript
const token = localStorage.getItem('authToken');

fetch('http://localhost:5000/api/auth/me', {
    method: 'GET',
    headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
    }
})
.then(response => response.json())
.then(data => {
    console.log('User data:', data.user);
    // {
    //   user: {
    //     id: "cluxxxxxxxx",
    //     email: "user@example.com",
    //     name: "User Name",
    //     photo: "https://lh3.googleusercontent.com/...",
    //     role: "PLAYER",
    //     createdAt: "2024-01-01T00:00:00.000Z",
    //     updatedAt: "2024-01-01T00:00:00.000Z"
    //   }
    // }
})
.catch(error => {
    console.error('Error:', error);
});
```

**Пример с Axios:**
```javascript
import axios from 'axios';

const token = localStorage.getItem('authToken');

axios.get('http://localhost:5000/api/auth/me', {
    headers: {
        'Authorization': `Bearer ${token}`
    }
})
.then(response => {
    console.log('User data:', response.data.user);
})
.catch(error => {
    if (error.response?.status === 401) {
        // Токен невалиден или истек
        localStorage.removeItem('authToken');
        window.location.href = '/login';
    }
});
```

---

## Ответы API

### Успешный ответ `/api/auth/me`:

```json
{
  "user": {
    "id": "cluxxxxxxxx",
    "email": "user@example.com",
    "name": "User Name",
    "photo": "https://lh3.googleusercontent.com/a/...",
    "role": "PLAYER",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

### Ошибки:

**401 - Нет токена:**
```json
{
  "error": "No token provided"
}
```

**401 - Невалидный токен:**
```json
{
  "error": "Invalid token"
}
```

**401 - Токен истек:**
```json
{
  "error": "Token expired"
}
```

**404 - Пользователь не найден:**
```json
{
  "error": "User not found"
}
```

---

## Структура JWT токена

JWT токен содержит следующую информацию:

```json
{
  "userId": "cluxxxxxxxx",
  "email": "user@example.com",
  "iat": 1700000000,
  "exp": 1700604800
}
```

- `userId` - ID пользователя в базе данных
- `email` - Email пользователя
- `iat` - Время создания токена (Unix timestamp)
- `exp` - Время истечения токена (Unix timestamp, через 7 дней)

---

## Пример полного флоу в коде

### Frontend (React пример):

```jsx
// OAuthSuccess.jsx
import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

function OAuthSuccess() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    
    useEffect(() => {
        const token = searchParams.get('token');
        
        if (token) {
            // Сохранить токен
            localStorage.setItem('authToken', token);
            
            // Получить данные пользователя
            fetch('http://localhost:5000/api/auth/me', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            })
            .then(res => res.json())
            .then(data => {
                // Сохранить данные пользователя в state/context
                console.log('User logged in:', data.user);
                
                // Перенаправить на главную
                navigate('/');
            })
            .catch(error => {
                console.error('Error:', error);
                navigate('/login');
            });
        } else {
            navigate('/login');
        }
    }, [searchParams, navigate]);
    
    return <div>Авторизация...</div>;
}
```

### Backend middleware для защиты маршрутов:

```javascript
// src/middleware/auth.js
const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (!token) {
        return res.status(401).json({ error: 'No token provided' });
    }
    
    try {
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET || 'your-secret-key-change-in-production'
        );
        
        const user = await prisma.user.findUnique({
            where: { id: decoded.userId }
        });
        
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        
        req.user = user;
        next();
    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({ error: 'Token expired' });
        }
        return res.status(403).json({ error: 'Invalid token' });
    }
}

module.exports = authenticateToken;
```

**Использование middleware:**
```javascript
// В routes файле
const authenticateToken = require('../middleware/auth');

router.get('/protected-route', authenticateToken, (req, res) => {
    // req.user доступен здесь
    res.json({ message: 'Protected data', user: req.user });
});
```

---

## Важные замечания

1. **Безопасность:**
   - Всегда используйте HTTPS в продакшене
   - Храните JWT_SECRET в безопасном месте
   - Используйте httpOnly cookies для токенов (опционально)

2. **CORS:**
   - Убедитесь, что CORS настроен правильно для вашего фронтенда
   - В `server.js` уже настроен CORS для `http://localhost:3000`

3. **Сессии:**
   - В dev используется in-memory хранилище сессий
   - В продакшене используйте Redis или другую БД для сессий

4. **Токены:**
   - JWT токен действителен 7 дней
   - После истечения пользователю нужно авторизоваться заново
   - Можно реализовать refresh tokens для продления сессии




