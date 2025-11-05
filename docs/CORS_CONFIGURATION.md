# 🌐 Configuración CORS - PlayField Ecuador Backend

## ✅ CORS Configurado

El backend ahora acepta peticiones de **múltiples orígenes locales** para facilitar el desarrollo.

---

## 🔓 Orígenes Permitidos (Desarrollo)

### HTTP REST API
- `http://localhost:3000`
- `http://localhost:3001`
- `http://localhost:3031` (frontend principal)
- `http://localhost:5173` (Vite default)
- `http://localhost:5174`
- `http://127.0.0.1:3000`
- `http://127.0.0.1:3001`
- `http://127.0.0.1:3031`
- `http://127.0.0.1:5173`
- Valor de `WEBAPP_ORIGIN` en `.env`
- Peticiones sin origin (mobile apps, curl, Postman)

### WebSocket (Notificaciones)
- Los mismos orígenes que HTTP
- Transportes: `websocket` y `polling` (fallback)

---

## 🔧 Configuración Actual

### Variables de Entorno (.env)
```env
PORT=3030
WEBAPP_ORIGIN=http://localhost:3031
```

### CORS Headers
```
Access-Control-Allow-Origin: [origen permitido]
Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS
Access-Control-Allow-Headers: Content-Type, Authorization, X-Tenant-Id, stripe-signature
Access-Control-Allow-Credentials: true
Access-Control-Expose-Headers: Content-Length, X-Request-Id
Access-Control-Max-Age: 86400 (24 horas)
```

---

## 🧪 Probar CORS desde el Frontend

### Fetch API (JavaScript/TypeScript)
```typescript
// ✅ Correcto - con credentials
fetch('http://localhost:3030/api/endpoint', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
  },
  credentials: 'include', // IMPORTANTE para cookies/auth
  body: JSON.stringify(data),
});
```

### Axios
```typescript
import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:3030',
  withCredentials: true, // IMPORTANTE
  headers: {
    'Content-Type': 'application/json',
  },
});

// Usar
await api.post('/api/endpoint', data, {
  headers: {
    Authorization: `Bearer ${token}`,
  },
});
```

### Socket.io (WebSocket)
```typescript
import { io } from 'socket.io-client';

const socket = io('http://localhost:3030/notifications', {
  withCredentials: true, // IMPORTANTE
  transports: ['websocket', 'polling'],
  query: {
    tenantId: 'uuid',
    userId: 'uuid',
  },
});
```

---

## 🚨 Errores Comunes y Soluciones

### 1. Error: "CORS policy: No 'Access-Control-Allow-Origin'"

**Causa**: El origen no está en la lista de permitidos.

**Solución**:
```typescript
// Agregar en src/main.ts, línea 18:
const allowedOrigins = [
  // ... existentes
  'http://localhost:TU_PUERTO', // Agregar tu puerto
];
```

---

### 2. Error: "Credential is not supported if CORS header 'Access-Control-Allow-Origin' is '*'"

**Causa**: Intentas usar `credentials: 'include'` con origen wildcard.

**Solución**: ✅ Ya está solucionado - usamos lista específica de orígenes.

---

### 3. WebSocket no conecta

**Causa**: CORS no configurado en el Gateway.

**Solución**: ✅ Ya configurado en `notifications.gateway.ts`

Verifica en la consola del navegador:
```javascript
// DevTools > Console
const socket = io('http://localhost:3030/notifications', {
  withCredentials: true,
  transports: ['websocket', 'polling'],
});

socket.on('connect', () => console.log('✅ Conectado'));
socket.on('connect_error', (err) => console.error('❌ Error:', err));
```

---

### 4. Preflight OPTIONS request falla

**Causa**: El servidor no maneja correctamente las peticiones OPTIONS.

**Solución**: ✅ Ya configurado - NestJS maneja automáticamente OPTIONS.

**Verificar**:
```bash
curl -X OPTIONS http://localhost:3030/api/bookings \
  -H "Origin: http://localhost:3031" \
  -H "Access-Control-Request-Method: POST" \
  -v
```

Deberías ver:
```
< HTTP/1.1 204 No Content
< Access-Control-Allow-Origin: http://localhost:3031
< Access-Control-Allow-Methods: GET,POST,PUT,PATCH,DELETE,OPTIONS
```

---

## 🔐 Seguridad en Producción

### ⚠️ IMPORTANTE: Cambiar CORS en Producción

En producción, debes configurar **solo tu dominio real**:

```env
# .env.production
WEBAPP_ORIGIN=https://app.playfield-ecuador.com
```

Y modificar `src/main.ts`:
```typescript
const allowedOrigins = process.env.NODE_ENV === 'production' 
  ? [process.env.WEBAPP_ORIGIN]
  : [
      'http://localhost:3000',
      'http://localhost:3031',
      // ... otros locales
    ];
```

---

## 🧪 Testing CORS

### Desde curl
```bash
# Test preflight
curl -X OPTIONS http://localhost:3030/health \
  -H "Origin: http://localhost:3031" \
  -H "Access-Control-Request-Method: GET" \
  -v

# Test GET real
curl http://localhost:3030/health \
  -H "Origin: http://localhost:3031" \
  -v
```

### Desde el navegador (DevTools)
```javascript
// Console del navegador
fetch('http://localhost:3030/health', {
  credentials: 'include',
})
  .then(r => r.json())
  .then(console.log)
  .catch(console.error);
```

---

## 📝 Logs de CORS

El servidor ahora muestra logs cuando bloquea un origen:

```
❌ CORS blocked origin: http://localhost:9999
```

Si ves este mensaje, agrega ese origen a la lista en `src/main.ts`.

---

## ✅ Checklist de Configuración Frontend

- [ ] URL del backend correcta: `http://localhost:3030`
- [ ] `withCredentials: true` en axios/fetch
- [ ] `credentials: 'include'` en fetch
- [ ] Headers `Authorization: Bearer <token>` incluidos
- [ ] WebSocket con `withCredentials: true`
- [ ] Manejar errores de red/CORS

---

## 🔄 Reiniciar el Servidor

Si hiciste cambios en CORS, reinicia el servidor:

```bash
# Ctrl+C para detener
pnpm start:dev
```

El servidor ahora aceptará peticiones desde cualquier puerto local configurado! 🚀

---

**Última actualización**: 3 de Noviembre, 2025
