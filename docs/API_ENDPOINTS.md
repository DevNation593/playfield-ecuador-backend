# 📡 API Endpoints - PlayField Ecuador Backend

> **Base URL**: `http://localhost:3000`  
> **Autenticación**: Bearer Token (JWT) en header `Authorization: Bearer <token>`

---

## 🔐 Autenticación (Supabase Auth)

### 1. Registro de Tenant (Dueño de Complejo)

```http
POST /supabase-auth/register
```

**Body:**
```json
{
  "email": "dueno@complejo.com",
  "password": "SecurePass123!",
  "name": "Juan Pérez",
  "tenantName": "Complejo Deportivo Mi Cancha"
}
```

**Response:**
```json
{
  "user": {
    "id": "uuid",
    "email": "dueno@complejo.com"
  },
  "session": {
    "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "token_type": "bearer",
    "expires_in": 3600
  },
  "tenant": {
    "id": "uuid",
    "name": "Complejo Deportivo Mi Cancha",
    "subdomain": null
  }
}
```

**Rate Limit:** 3 registros por minuto

---

### 2. Registro de Cliente

```http
POST /supabase-auth/register-customer
```

**Body:**
```json
{
  "email": "cliente@email.com",
  "password": "SecurePass123!",
  "name": "María López",
  "phone": "+593991234567"
}
```

**Response:**
```json
{
  "user": {
    "id": "uuid",
    "email": "cliente@email.com"
  },
  "session": {
    "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "token_type": "bearer",
    "expires_in": 3600
  },
  "customer": {
    "id": "uuid",
    "name": "María López",
    "email": "cliente@email.com",
    "phone": "+593991234567"
  }
}
```

**Rate Limit:** 5 registros por minuto

---

### 3. Login

```http
POST /supabase-auth/login
```

**Body:**
```json
{
  "email": "dueno@complejo.com",
  "password": "SecurePass123!"
}
```

**Response:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer",
  "expires_in": 3600,
  "user": {
    "id": "uuid",
    "email": "dueno@complejo.com",
    "tenantId": "uuid",
    "role": "OWNER"
  }
}
```

**Rate Limit:** 10 intentos por minuto

---

### 4. Obtener Perfil Actual

```http
GET /supabase-auth/me
Authorization: Bearer <token>
```

**Response:**
```json
{
  "user": {
    "id": "uuid",
    "email": "dueno@complejo.com",
    "tenantId": "uuid",
    "role": "OWNER",
    "supabaseId": "uuid"
  },
  "message": "Authenticated with Supabase"
}
```

---

### 5. Logout

```http
POST /supabase-auth/logout
Authorization: Bearer <token>
```

**Response:**
```json
{
  "message": "Logged out successfully"
}
```

---

## 🏢 Tenants (Complejos Deportivos)

### 1. Obtener Tenant por Subdominio (Público)

```http
GET /tenants/public/by-subdomain?subdomain=mi-complejo
```

**Response:**
```json
{
  "id": "uuid",
  "name": "Complejo Deportivo Mi Cancha",
  "subdomain": "mi-complejo",
  "status": "ACTIVE",
  "createdAt": "2025-10-30T10:00:00Z"
}
```

---

### 2. Crear Tenant

```http
POST /tenants
Authorization: Bearer <token>
```

**Body:**
```json
{
  "name": "Complejo XYZ",
  "subdomain": "complejo-xyz",
  "status": "ACTIVE",
  "planCode": "BASIC"
}
```

---

### 3. Obtener Tenant por ID

```http
GET /tenants/:id
Authorization: Bearer <token>
```

---

### 4. Actualizar Tenant

```http
PATCH /tenants/:id
Authorization: Bearer <token>
```

**Body:**
```json
{
  "name": "Complejo ABC Actualizado",
  "status": "ACTIVE"
}
```

---

## 🏟️ Venues (Sedes/Ubicaciones)

### 1. Listar Venues del Tenant

```http
GET /venues
Authorization: Bearer <token>
```

**Response:**
```json
[
  {
    "id": "uuid",
    "tenantId": "uuid",
    "name": "Complejo Principal",
    "address": "Av. Principal 123",
    "lat": -2.1709,
    "lng": -79.9224,
    "openingHours": {
      "monday": "08:00-22:00",
      "tuesday": "08:00-22:00",
      "wednesday": "08:00-22:00",
      "thursday": "08:00-22:00",
      "friday": "08:00-23:00",
      "saturday": "07:00-23:00",
      "sunday": "07:00-22:00"
    },
    "createdAt": "2025-10-30T10:00:00Z"
  }
]
```

---

### 2. Obtener Venue por ID

```http
GET /venues/:id
Authorization: Bearer <token>
```

---

### 3. Crear Venue

```http
POST /venues
Authorization: Bearer <token>
```

**Body:**
```json
{
  "name": "Complejo Norte",
  "address": "Av. Norte 456",
  "lat": -2.1500,
  "lng": -79.9000,
  "openingHours": {
    "monday": "08:00-22:00",
    "tuesday": "08:00-22:00",
    "wednesday": "08:00-22:00",
    "thursday": "08:00-22:00",
    "friday": "08:00-23:00",
    "saturday": "07:00-23:00",
    "sunday": "07:00-22:00"
  }
}
```

**Response:**
```json
{
  "id": "uuid",
  "tenantId": "uuid",
  "name": "Complejo Norte",
  "address": "Av. Norte 456",
  "lat": -2.15,
  "lng": -79.9,
  "openingHours": { ... },
  "createdAt": "2025-10-31T10:00:00Z"
}
```

---

### 4. Actualizar Venue

```http
PUT /venues/:id
Authorization: Bearer <token>
```

**Body:**
```json
{
  "name": "Complejo Norte Actualizado",
  "address": "Av. Norte 789",
  "openingHours": {
    "monday": "07:00-23:00"
  }
}
```

---

## ⚽ Fields (Canchas)

### 1. Listar Canchas

```http
GET /fields?venueId=uuid-opcional
Authorization: Bearer <token>
```

**Response:**
```json
[
  {
    "id": "uuid",
    "tenantId": "uuid",
    "venueId": "uuid",
    "name": "Cancha de Fútbol 1",
    "surface": "Césped sintético",
    "roofed": true,
    "lights": true,
    "size": "40x20",
    "photoUrl": "https://storage.supabase.co/...",
    "createdAt": "2025-10-30T10:00:00Z"
  }
]
```

---

### 2. Obtener Cancha por ID

```http
GET /fields/:id
Authorization: Bearer <token>
```

---

### 3. Crear Cancha

```http
POST /fields
Authorization: Bearer <token>
```

**Body:**
```json
{
  "name": "Cancha de Fútbol 2",
  "venueId": "uuid-del-venue",
  "surface": "Césped natural",
  "roofed": false,
  "lights": true,
  "size": "50x30"
}
```

**Response:**
```json
{
  "id": "uuid",
  "tenantId": "uuid",
  "venueId": "uuid",
  "name": "Cancha de Fútbol 2",
  "surface": "Césped natural",
  "roofed": false,
  "lights": true,
  "size": "50x30",
  "photoUrl": null,
  "createdAt": "2025-10-31T10:00:00Z"
}
```

---

### 4. Actualizar Cancha

```http
PUT /fields/:id
Authorization: Bearer <token>
```

**Body:**
```json
{
  "name": "Cancha de Fútbol 2 Actualizada",
  "surface": "Césped híbrido",
  "lights": true
}
```

---

### 5. Obtener URL para Subir Foto

```http
POST /fields/upload-url
Authorization: Bearer <token>
```

**Body:**
```json
{
  "fieldId": "uuid",
  "fileName": "cancha-1.jpg"
}
```

**Response:**
```json
{
  "path": "tenants/uuid/fields/uuid/cancha-1.jpg",
  "message": "Use this path to upload your file to Supabase Storage"
}
```

**Siguiente paso:** Usar el SDK de Supabase Storage en el frontend para subir la imagen con ese path.

---

### 6. Obtener URL de Foto

```http
GET /fields/photo/:path
Authorization: Bearer <token>
```

**Response:**
```json
{
  "url": "https://rfsesxnlfiqwkxlzduyy.supabase.co/storage/v1/object/public/field-photos/..."
}
```

---

## 📅 Availability (Disponibilidad)

### 1. Obtener Disponibilidad de Cancha

```http
GET /fields/:id/availability?date=2025-10-31
Authorization: Bearer <token>
```

**Response:**
```json
{
  "date": "2025-10-31",
  "slots": [
    {
      "start": "08:00",
      "end": "09:00",
      "available": true,
      "price": 40
    },
    {
      "start": "09:00",
      "end": "10:00",
      "available": false,
      "price": 40,
      "bookingId": "uuid"
    },
    {
      "start": "10:00",
      "end": "11:00",
      "available": true,
      "price": 40
    }
  ]
}
```

---

## 📝 Bookings (Reservas)

### 1. Crear Reserva

```http
POST /bookings
Authorization: Bearer <token>
```

**Body (Cliente):**
```json
{
  "fieldId": "uuid",
  "startTime": "2025-10-31T10:00:00Z",
  "endTime": "2025-10-31T12:00:00Z"
}
```

**Body (Staff - incluye customerId):**
```json
{
  "customerId": "uuid-del-cliente",
  "fieldId": "uuid",
  "startTime": "2025-10-31T10:00:00Z",
  "endTime": "2025-10-31T12:00:00Z"
}
```

**Response:**
```json
{
  "id": "uuid",
  "tenantId": "uuid",
  "customerId": "uuid",
  "fieldId": "uuid",
  "startAt": "2025-10-31T10:00:00Z",
  "endAt": "2025-10-31T12:00:00Z",
  "status": "PENDING",
  "totalAmount": 80,
  "currency": "USD",
  "holdExpiresAt": "2025-10-31T10:15:00Z",
  "createdAt": "2025-10-31T10:00:00Z",
  "field": {
    "id": "uuid",
    "name": "Cancha 1",
    "venue": {
      "id": "uuid",
      "name": "Complejo Principal"
    }
  },
  "customer": {
    "id": "uuid",
    "name": "María López",
    "email": "cliente@email.com"
  }
}
```

**Nota:** La reserva queda en estado `PENDING` por 15 minutos. Debe completarse el pago antes de que expire.

---

### 2. Listar Reservas

```http
GET /bookings
Authorization: Bearer <token>
```

**Response (Cliente - solo sus reservas):**
```json
[
  {
    "id": "uuid",
    "fieldId": "uuid",
    "startAt": "2025-10-31T10:00:00Z",
    "endAt": "2025-10-31T12:00:00Z",
    "status": "CONFIRMED",
    "totalAmount": 80,
    "field": {
      "name": "Cancha 1",
      "venue": {
        "name": "Complejo Principal"
      }
    }
  }
]
```

**Response (Staff - todas las reservas del tenant):**
```json
[
  {
    "id": "uuid",
    "customerId": "uuid",
    "fieldId": "uuid",
    "startAt": "2025-10-31T10:00:00Z",
    "endAt": "2025-10-31T12:00:00Z",
    "status": "CONFIRMED",
    "totalAmount": 80,
    "customer": {
      "name": "María López",
      "email": "cliente@email.com",
      "phone": "+593991234567"
    },
    "field": {
      "name": "Cancha 1"
    }
  }
]
```

---

### 3. Cancelar Reserva

```http
PATCH /bookings/:id/cancel
Authorization: Bearer <token>
```

**Response:**
```json
{
  "refundPercent": 100
}
```

**Política de reembolso:**
- Más de 24 horas antes: 100%
- Entre 6-24 horas: 50%
- Menos de 6 horas: 0%

---

## 💳 Payments (Pagos con Stripe)

### 1. Crear Checkout Session

```http
POST /payments/checkout
Authorization: Bearer <token>
```

**Body:**
```json
{
  "bookingId": "uuid"
}
```

**Response:**
```json
{
  "url": "https://checkout.stripe.com/c/pay/cs_test_a1b2c3..."
}
```

**Flujo:**
1. Cliente crea reserva → Estado `PENDING`
2. Frontend obtiene checkout URL
3. Redirige al cliente a Stripe Checkout
4. Cliente completa el pago
5. Stripe envía webhook → Reserva cambia a `CONFIRMED`
6. Cliente recibe notificación en tiempo real
7. Tenant recibe notificación de "Pago confirmado"

---

### 2. Webhook de Stripe

```http
POST /payments/webhooks
```

**Headers:**
```
stripe-signature: t=xxx,v1=xxx
```

**Eventos soportados:**
- `checkout.session.completed` → Confirma reserva, crea payment record
- `checkout.session.expired` → Cancela reserva no pagada
- `payment_intent.payment_failed` → Log de error
- `charge.refunded` → Procesa reembolso, cancela reserva

**Nota:** Este endpoint es llamado automáticamente por Stripe. Debes configurar el webhook en Stripe Dashboard.

---

## 🔔 Notifications (Notificaciones)

### 1. Listar Notificaciones

```http
GET /notifications?limit=50&offset=0
Authorization: Bearer <token>
```

**Response:**
```json
{
  "notifications": [
    {
      "id": "uuid",
      "type": "NEW_BOOKING",
      "title": "🎾 Nueva reserva recibida",
      "message": "María López ha reservado Cancha 1 en Complejo Principal para el 31/10/2025 a las 10:00",
      "isRead": false,
      "metadata": {
        "bookingId": "uuid",
        "customerName": "María López",
        "fieldName": "Cancha 1",
        "venueName": "Complejo Principal",
        "startAt": "2025-10-31T10:00:00Z"
      },
      "createdAt": "2025-10-31T10:00:00Z"
    },
    {
      "id": "uuid",
      "type": "PAYMENT_CONFIRMED",
      "title": "💰 Pago confirmado",
      "message": "Pago recibido de María López por Cancha 1. Monto: $80.00",
      "isRead": false,
      "metadata": {
        "bookingId": "uuid",
        "amount": 8000,
        "currency": "usd"
      },
      "createdAt": "2025-10-31T10:05:00Z"
    }
  ],
  "total": 15,
  "unreadCount": 3
}
```

---

### 2. Obtener Contador de No Leídas

```http
GET /notifications/unread-count
Authorization: Bearer <token>
```

**Response:**
```json
{
  "count": 3
}
```

---

### 3. Marcar como Leída

```http
PATCH /notifications/:id/read
Authorization: Bearer <token>
```

**Response:**
```json
{
  "id": "uuid",
  "isRead": true
}
```

---

### 4. Marcar Todas como Leídas

```http
POST /notifications/mark-all-read
Authorization: Bearer <token>
```

**Response:**
```json
{
  "count": 5
}
```

---

### 5. Eliminar Notificación

```http
DELETE /notifications/:id
Authorization: Bearer <token>
```

---

### 6. Limpiar Notificaciones Antiguas

```http
DELETE /notifications/clean/old
Authorization: Bearer <token>
```

Elimina notificaciones **leídas** con más de 30 días.

---

## 🔌 WebSocket (Notificaciones en Tiempo Real)

### Conexión

```typescript
import { io } from 'socket.io-client';

const socket = io('http://localhost:3000/notifications', {
  query: {
    tenantId: 'uuid-del-tenant', // REQUERIDO
    userId: 'uuid-del-usuario'    // Opcional
  },
  transports: ['websocket']
});
```

### Eventos que Escucha el Cliente

#### 1. Conexión Exitosa
```typescript
socket.on('connect', () => {
  console.log('✅ Conectado');
});
```

#### 2. Nueva Notificación
```typescript
socket.on('notification', (notification) => {
  console.log('🔔 Nueva notificación:', notification);
  // {
  //   id: "uuid",
  //   type: "NEW_BOOKING",
  //   title: "🎾 Nueva reserva recibida",
  //   message: "María López ha reservado...",
  //   metadata: { ... },
  //   createdAt: "2025-10-31T10:00:00Z"
  // }
});
```

#### 3. Contador de No Leídas
```typescript
socket.on('unread-count', ({ count }) => {
  console.log('📊 Notificaciones no leídas:', count);
  setBadgeCount(count);
});
```

### Eventos que Emite el Cliente

#### 1. Solicitar Contador
```typescript
socket.emit('get-unread-count');
```

#### 2. Marcar como Leída
```typescript
socket.emit('mark-as-read', { notificationId: 'uuid' });
```

---

## 👥 Users (Staff/Empleados)

### 1. Invitar Usuario

```http
POST /users/invite
Authorization: Bearer <token>
```

**Body:**
```json
{
  "email": "empleado@email.com",
  "name": "Pedro Gómez",
  "role": "MANAGER"
}
```

**Roles disponibles:**
- `OWNER` - Dueño (acceso total)
- `MANAGER` - Gerente (gestión completa)
- `OPERATOR` - Operador (crear/editar reservas)
- `VIEWER` - Visor (solo lectura)

---

### 2. Cambiar Rol de Usuario

```http
PATCH /users/:id/role
Authorization: Bearer <token>
```

**Body:**
```json
{
  "role": "OPERATOR"
}
```

---

### 3. Listar Usuarios del Tenant

```http
GET /users
Authorization: Bearer <token>
```

**Response:**
```json
[
  {
    "id": "uuid",
    "tenantId": "uuid",
    "name": "Pedro Gómez",
    "email": "empleado@email.com",
    "role": "MANAGER",
    "createdAt": "2025-10-30T10:00:00Z"
  }
]
```

---

## 📊 Reports (Reportes)

### 1. Reporte de Ocupación

```http
GET /reports/occupancy?from=2025-10-01&to=2025-10-31&venueId=uuid-opcional
Authorization: Bearer <token>
```

**Response:**
```json
{
  "period": {
    "from": "2025-10-01",
    "to": "2025-10-31"
  },
  "occupancyRate": 68.5,
  "totalHoursBooked": 450,
  "totalHoursAvailable": 657,
  "byField": [
    {
      "fieldId": "uuid",
      "fieldName": "Cancha 1",
      "hoursBooked": 180,
      "occupancyRate": 75.3
    }
  ]
}
```

---

### 2. Reporte de Ingresos

```http
GET /reports/revenue?from=2025-10-01&to=2025-10-31&venueId=uuid-opcional
Authorization: Bearer <token>
```

**Response:**
```json
{
  "period": {
    "from": "2025-10-01",
    "to": "2025-10-31"
  },
  "totalRevenue": 18500,
  "totalBookings": 235,
  "averageBookingValue": 78.72,
  "byField": [
    {
      "fieldId": "uuid",
      "fieldName": "Cancha 1",
      "revenue": 7200,
      "bookings": 90
    }
  ]
}
```

---

## 🏥 Health Check

### Status del Servicio

```http
GET /health
```

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2025-10-31T10:00:00Z",
  "uptime": 3600,
  "services": {
    "database": "ok",
    "redis": "ok"
  }
}
```

---

## 🔑 Headers Requeridos

Para endpoints autenticados:

```http
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json
```

---

## 🚨 Códigos de Error

| Código | Significado |
|--------|-------------|
| `200` | Éxito |
| `201` | Creado |
| `400` | Bad Request - Datos inválidos |
| `401` | No autenticado - Token inválido o expirado |
| `403` | Forbidden - Sin permisos |
| `404` | No encontrado |
| `409` | Conflicto - Recurso duplicado |
| `429` | Too Many Requests - Rate limit excedido |
| `500` | Error interno del servidor |

---

## 📝 Notas Importantes

### Multi-tenancy
- Todos los datos están aislados por `tenantId`
- El middleware extrae automáticamente el `tenantId` del token JWT
- Los clientes (customers) son globales, no pertenecen a un tenant específico

### Rate Limiting
- **Global**: 60 requests por minuto por IP
- **Registro**: 3 por minuto
- **Login**: 10 por minuto
- **Registro de cliente**: 5 por minuto

### Seguridad
- ✅ CORS habilitado para `WEBAPP_ORIGIN`
- ✅ Helmet headers de seguridad
- ✅ Validación estricta de inputs con class-validator
- ✅ Rate limiting en endpoints críticos
- ✅ Webhooks firmados con Stripe signature

---

## 🎯 Flujo Típico de Reserva

1. **Cliente se registra**: `POST /supabase-auth/register-customer`
2. **Cliente hace login**: `POST /supabase-auth/login`
3. **Cliente busca canchas disponibles**: `GET /fields/:id/availability?date=2025-10-31`
4. **Cliente crea reserva**: `POST /bookings` → Estado `PENDING`
5. **Cliente obtiene checkout URL**: `POST /payments/checkout`
6. **Cliente paga en Stripe**: Redirige a Stripe Checkout
7. **Stripe confirma pago**: Webhook `checkout.session.completed`
8. **Sistema confirma reserva**: Estado → `CONFIRMED`
9. **Notificación en tiempo real**: Tenant recibe notificación vía WebSocket
10. **Cliente recibe confirmación**: Email + Notificación en app

---

**Documentación generada el 1 de Noviembre, 2025**
