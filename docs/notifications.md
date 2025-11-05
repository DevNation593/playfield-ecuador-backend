# 🔔 Sistema de Notificaciones en Tiempo Real

## Descripción General

El sistema de notificaciones permite que los **dueños de complejos deportivos (tenants)** reciban notificaciones en tiempo real dentro de la aplicación cuando:

- 🆕 Un cliente crea una nueva reserva
- ✅ Se confirma un pago
- ❌ Se cancela una reserva
- 💸 Se procesa un reembolso

Las notificaciones se envían por **WebSocket** en tiempo real y también se almacenan en la base de datos para consulta posterior.

---

## 📡 Arquitectura

### Componentes

1. **NotificationsGateway** (`/notifications` namespace)
   - WebSocket server usando Socket.io
   - Maneja conexiones de clientes
   - Emite notificaciones a rooms específicas por tenant

2. **NotificationsService**
   - CRUD de notificaciones en base de datos
   - Conteo de notificaciones no leídas
   - Limpieza de notificaciones antiguas

3. **NotificationsController** (REST API)
   - GET `/notifications` - Lista de notificaciones
   - GET `/notifications/unread-count` - Contador de no leídas
   - PATCH `/notifications/:id/read` - Marcar como leída
   - POST `/notifications/mark-all-read` - Marcar todas como leídas
   - DELETE `/notifications/:id` - Eliminar notificación

### Integración

- **BookingsService**: Emite notificación cuando se crea o cancela una reserva
- **PaymentsService**: Emite notificaciones en webhooks de Stripe (pago confirmado, reembolso)

---

## 🔌 Conexión WebSocket (Frontend)

### 1. Instalación

```bash
npm install socket.io-client
# o
pnpm add socket.io-client
```

### 2. Cliente React/Next.js

```typescript
// hooks/useNotifications.ts
import { useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';

interface Notification {
  id: string;
  type: 'NEW_BOOKING' | 'PAYMENT_CONFIRMED' | 'BOOKING_CANCELLED' | 'BOOKING_REFUNDED';
  title: string;
  message: string;
  isRead: boolean;
  metadata: any;
  createdAt: string;
}

export function useNotifications(tenantId: string, userId?: string) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!tenantId) return;

    // Conectar al WebSocket
    const newSocket = io('http://localhost:3000/notifications', {
      query: { tenantId, userId },
      transports: ['websocket'],
    });

    newSocket.on('connect', () => {
      console.log('✅ Conectado a notificaciones');
      setIsConnected(true);
    });

    newSocket.on('disconnect', () => {
      console.log('❌ Desconectado de notificaciones');
      setIsConnected(false);
    });

    // Escuchar nuevas notificaciones
    newSocket.on('notification', (notification: Notification) => {
      console.log('🔔 Nueva notificación:', notification);
      setNotifications((prev) => [notification, ...prev]);
      
      // Opcional: Mostrar notificación del navegador
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(notification.title, {
          body: notification.message,
          icon: '/logo.png',
        });
      }

      // Opcional: Reproducir sonido
      const audio = new Audio('/notification-sound.mp3');
      audio.play().catch(() => {});
    });

    // Escuchar actualizaciones del contador
    newSocket.on('unread-count', (data: { count: number }) => {
      console.log('📊 Notificaciones no leídas:', data.count);
      setUnreadCount(data.count);
    });

    setSocket(newSocket);

    return () => {
      newSocket.close();
    };
  }, [tenantId, userId]);

  const markAsRead = (notificationId: string) => {
    if (!socket) return;
    socket.emit('mark-as-read', { notificationId });
  };

  const refreshUnreadCount = () => {
    if (!socket) return;
    socket.emit('get-unread-count');
  };

  return {
    socket,
    notifications,
    unreadCount,
    isConnected,
    markAsRead,
    refreshUnreadCount,
  };
}
```

### 3. Componente de Notificaciones

```typescript
// components/NotificationBell.tsx
import { useState } from 'react';
import { useNotifications } from '@/hooks/useNotifications';
import { Bell } from 'lucide-react';

export function NotificationBell({ tenantId }: { tenantId: string }) {
  const { notifications, unreadCount, isConnected, markAsRead } = useNotifications(tenantId);
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative">
      {/* Botón de campana */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 hover:bg-gray-100 rounded-full"
      >
        <Bell className="w-6 h-6" />
        
        {/* Badge de contador */}
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}

        {/* Indicador de conexión */}
        <div className={`absolute bottom-0 right-0 w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-gray-300'}`} />
      </button>

      {/* Dropdown de notificaciones */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-xl border z-50 max-h-96 overflow-y-auto">
          <div className="p-4 border-b">
            <h3 className="font-semibold">Notificaciones</h3>
            <p className="text-sm text-gray-500">{unreadCount} sin leer</p>
          </div>

          {notifications.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              No hay notificaciones
            </div>
          ) : (
            <div>
              {notifications.map((notif) => (
                <div
                  key={notif.id}
                  onClick={() => markAsRead(notif.id)}
                  className={`p-4 border-b hover:bg-gray-50 cursor-pointer ${
                    !notif.isRead ? 'bg-blue-50' : ''
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0 mt-1">
                      {getNotificationIcon(notif.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm">{notif.title}</p>
                      <p className="text-sm text-gray-600 mt-1">{notif.message}</p>
                      <p className="text-xs text-gray-400 mt-2">
                        {new Date(notif.createdAt).toLocaleString('es-EC')}
                      </p>
                    </div>
                    {!notif.isRead && (
                      <div className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0 mt-2" />
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function getNotificationIcon(type: string) {
  switch (type) {
    case 'NEW_BOOKING':
      return '🎾';
    case 'PAYMENT_CONFIRMED':
      return '💰';
    case 'BOOKING_CANCELLED':
      return '❌';
    case 'BOOKING_REFUNDED':
      return '💸';
    default:
      return '🔔';
  }
}
```

---

## 📋 API REST (Endpoints)

### Autenticación

Todos los endpoints requieren autenticación con JWT token en el header:

```
Authorization: Bearer <jwt-token>
```

### Endpoints

#### 1. Obtener notificaciones

```http
GET /notifications?limit=50&offset=0
```

**Respuesta:**

```json
{
  "notifications": [
    {
      "id": "clxxx",
      "type": "NEW_BOOKING",
      "title": "🎾 Nueva reserva recibida",
      "message": "Juan Pérez ha reservado Cancha 1...",
      "isRead": false,
      "metadata": {
        "bookingId": "clyyy",
        "customerName": "Juan Pérez",
        "fieldName": "Cancha 1"
      },
      "createdAt": "2025-10-31T10:30:00Z"
    }
  ],
  "total": 15,
  "unreadCount": 3
}
```

#### 2. Obtener contador de no leídas

```http
GET /notifications/unread-count
```

**Respuesta:**

```json
{
  "count": 3
}
```

#### 3. Marcar como leída

```http
PATCH /notifications/:id/read
```

#### 4. Marcar todas como leídas

```http
POST /notifications/mark-all-read
```

#### 5. Eliminar notificación

```http
DELETE /notifications/:id
```

#### 6. Limpiar notificaciones antiguas

```http
DELETE /notifications/clean/old
```

Elimina notificaciones **leídas** con más de 30 días de antigüedad.

---

## 🎯 Tipos de Notificaciones

| Tipo | Emoji | Cuándo se emite |
|------|-------|-----------------|
| `NEW_BOOKING` | 🎾 | Cuando un cliente crea una reserva |
| `PAYMENT_CONFIRMED` | 💰 | Cuando Stripe confirma el pago |
| `BOOKING_CANCELLED` | ❌ | Cuando se cancela una reserva |
| `BOOKING_REFUNDED` | 💸 | Cuando Stripe procesa un reembolso |
| `BOOKING_REMINDER` | ⏰ | (Futuro) Recordatorio 24h antes |
| `SYSTEM_ALERT` | 🔔 | Alertas del sistema |

---

## 🔒 Seguridad

### Aislamiento por Tenant

- Cada tenant tiene su propia **room** en WebSocket (`tenant:{tenantId}`)
- Los usuarios solo pueden ver notificaciones de su tenant
- Validación automática en PrismaService middleware

### Autenticación WebSocket

```typescript
// El cliente debe enviar tenantId en query params
const socket = io('http://localhost:3000/notifications', {
  query: { 
    tenantId: 'cly123', 
    userId: 'clz456' // Opcional
  },
});
```

Si no se proporciona `tenantId`, la conexión se rechaza automáticamente.

---

## 🧪 Testing

### Probar WebSocket con Postman/Insomnia

1. Conectar a: `ws://localhost:3000/notifications`
2. Query params: `?tenantId=YOUR_TENANT_ID`
3. Escuchar eventos: `notification`, `unread-count`

### Simular notificación (desarrollo)

```typescript
// En cualquier servicio:
await this.notificationsGateway.createAndEmit({
  type: NotificationType.SYSTEM_ALERT,
  title: 'Prueba',
  message: 'Esta es una notificación de prueba',
  tenantId: 'cly123',
  metadata: { test: true },
});
```

---

## 📊 Base de Datos

### Modelo Notification

```prisma
model Notification {
  id        String   @id @default(cuid())
  type      NotificationType
  title     String
  message   String
  userId    String?
  tenantId  String
  tenant    Tenant   @relation(fields: [tenantId], references: [id])
  isRead    Boolean  @default(false)
  metadata  Json?
  createdAt DateTime @default(now())

  @@index([tenantId, isRead])
  @@index([tenantId, createdAt])
}

enum NotificationType {
  NEW_BOOKING
  PAYMENT_CONFIRMED
  BOOKING_CANCELLED
  BOOKING_REFUNDED
  BOOKING_REMINDER
  SYSTEM_ALERT
}
```

### Migración

```bash
pnpm prisma migrate dev --name add_notifications
```

---

## 🚀 Próximos Pasos

### Características Futuras

1. **Recordatorios automáticos**
   - Cron job que envíe notificaciones 24h antes de cada reserva
   - Cron job que limpie notificaciones antiguas semanalmente

2. **Preferencias de notificación**
   - Permitir al tenant configurar qué tipos de notificaciones recibir
   - Horarios de "no molestar"

3. **Notificaciones push (móvil)**
   - Integración con Firebase Cloud Messaging
   - Envío de notificaciones a apps móviles

4. **Notificaciones por email**
   - Resumen diario de actividad
   - Notificaciones importantes por correo

---

## 📱 Ejemplo Completo (Frontend)

```typescript
// app/dashboard/layout.tsx
'use client';

import { NotificationBell } from '@/components/NotificationBell';
import { useAuth } from '@/hooks/useAuth';

export default function DashboardLayout({ children }) {
  const { user } = useAuth();
  
  return (
    <div>
      <header className="flex items-center justify-between p-4 border-b">
        <h1>Dashboard</h1>
        
        {/* Campana de notificaciones */}
        {user?.tenantId && (
          <NotificationBell tenantId={user.tenantId} />
        )}
      </header>
      
      <main>{children}</main>
    </div>
  );
}
```

---

## ❓ Troubleshooting

### WebSocket no conecta

1. Verificar que el servidor esté corriendo
2. Verificar que Socket.io esté instalado: `pnpm list socket.io`
3. Revisar CORS en `notifications.gateway.ts`
4. Verificar que el `tenantId` sea válido

### No llegan notificaciones

1. Verificar que el cliente esté escuchando el evento `notification`
2. Revisar logs del servidor para errores
3. Verificar que el servicio esté emitiendo correctamente:

```typescript
console.log('Emitiendo notificación a tenant:', tenantId);
await this.notificationsGateway.createAndEmit({...});
```

### Contador de no leídas no actualiza

- Escuchar el evento `unread-count` en el cliente
- Llamar a `refreshUnreadCount()` después de marcar como leída

---

## 📞 Soporte

Para problemas o preguntas sobre el sistema de notificaciones, revisar:

1. Logs del servidor: `pnpm start:dev`
2. Errores en la consola del navegador (DevTools)
3. Estado de conexión WebSocket en Network tab

---

**Sistema implementado el 31 de Octubre, 2025**
