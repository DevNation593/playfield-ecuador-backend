# Módulo Supabase

Este módulo proporciona integración completa con Supabase para autenticación, storage y acceso a base de datos.

## 📁 Estructura

```
src/supabase/
├── supabase.module.ts              # Módulo global exportado
├── supabase.service.ts             # Cliente core de Supabase
├── supabase-auth.service.ts        # Servicio de autenticación
├── supabase-auth.guard.ts          # Guard para proteger endpoints
├── supabase-auth.controller.ts     # Endpoints de auth
├── supabase-storage.service.ts     # Gestión de storage
└── README.md                       # Este archivo
```

## 🎯 Funcionalidades

### 1. Autenticación (SupabaseAuthService)

Maneja el registro, login y gestión de usuarios con Supabase Auth.

**Métodos principales:**
- `registerTenant()` - Registra tenant y usuario owner
- `login()` - Autenticación con email/password
- `getUserFromToken()` - Obtiene usuario desde token Supabase
- `logout()` - Cierra sesión

### 2. Storage (SupabaseStorageService)

Gestión de archivos en Supabase Storage.

**Métodos principales:**
- `uploadFile()` - Sube archivo
- `getPublicUrl()` - URL pública del archivo
- `getSignedUrl()` - URL temporal con expiración
- `deleteFile()` - Elimina archivo
- `listFiles()` - Lista archivos en directorio

### 3. Cliente Core (SupabaseService)

Proporciona acceso directo al cliente de Supabase.

**Métodos principales:**
- `getClient()` - Obtiene cliente de Supabase
- `signUp()`, `signIn()`, `getUser()` - Métodos de auth
- `uploadFile()`, `getPublicUrl()` - Métodos de storage
- `query()` - Queries directas a la DB

## 🔐 Guards

### SupabaseAuthGuard

Protege endpoints requiriendo un token válido de Supabase.

**Uso:**
```typescript
import { SupabaseAuthGuard } from '../supabase/supabase-auth.guard';

@Controller('protected')
export class MyController {
  @UseGuards(SupabaseAuthGuard)
  @Get()
  getData() {
    return 'Protected data';
  }
}
```

## 🌐 Endpoints

El módulo expone estos endpoints a través del `SupabaseAuthController`:

### POST /supabase-auth/register
Registra un nuevo tenant con usuario owner.

**Body:**
```json
{
  "email": "user@example.com",
  "password": "Password123!",
  "name": "User Name",
  "tenantName": "Tenant Name",
  "subdomain": "subdomain"
}
```

### POST /supabase-auth/login
Inicia sesión con email y password.

**Body:**
```json
{
  "email": "user@example.com",
  "password": "Password123!"
}
```

**Response:**
```json
{
  "access_token": "eyJhbGc...",
  "refresh_token": "eyJhbGc...",
  "user": { ... }
}
```

### GET /supabase-auth/me
Obtiene perfil del usuario autenticado.

**Headers:**
```
Authorization: Bearer YOUR_TOKEN
```

### POST /supabase-auth/logout
Cierra sesión del usuario actual.

**Headers:**
```
Authorization: Bearer YOUR_TOKEN
```

## 💻 Uso en Código

### Inyectar Servicios

```typescript
import { SupabaseAuthService } from '../supabase/supabase-auth.service';
import { SupabaseStorageService } from '../supabase/supabase-storage.service';

@Injectable()
export class MyService {
  constructor(
    private supabaseAuth: SupabaseAuthService,
    private supabaseStorage: SupabaseStorageService,
  ) {}
}
```

### Ejemplo: Upload de Archivo

```typescript
async uploadPhoto(tenantId: string, fieldId: string, file: Buffer) {
  // 1. Generar path
  const path = await this.supabaseStorage.getUploadUrl(
    tenantId, 
    fieldId, 
    'photo.jpg'
  );
  
  // 2. Upload
  const result = await this.supabaseStorage.uploadFile(
    path, 
    file, 
    'image/jpeg'
  );
  
  // 3. Resultado contiene URL pública
  return {
    path: result.path,
    url: result.url,
  };
}
```

### Ejemplo: Autenticación Manual

```typescript
async loginUser(email: string, password: string) {
  const result = await this.supabaseAuth.login(email, password);
  
  return {
    access_token: result.session.access_token,
    refresh_token: result.session.refresh_token,
    user: result.user,
  };
}
```

## 🔧 Configuración

### Variables de Entorno Requeridas

```bash
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key-here
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
```

### Bucket de Storage

El servicio de storage usa el bucket `field-photos`. Debes crearlo en Supabase:

1. Ve a Storage en Supabase Dashboard
2. Crea bucket: `field-photos`
3. Configurar como público o con RLS

## 🧪 Testing

### Test con curl

```bash
# Registro
curl -X POST http://localhost:3000/supabase-auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "Test123456!",
    "name": "Test User",
    "tenantName": "Test Venue",
    "subdomain": "test"
  }'

# Login
curl -X POST http://localhost:3000/supabase-auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "Test123456!"
  }'

# Perfil
curl http://localhost:3000/supabase-auth/me \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## 📚 Documentación Adicional

- **Setup completo:** Ver `/SUPABASE_SETUP.md`
- **Ejemplos de código:** Ver `/SUPABASE_EXAMPLES.md`
- **Configuración actual:** Ver `/SUPABASE_CONFIG_COMPLETE.md`
- **Guía rápida:** Ver `/QUICK_START.md`

## 🔗 Enlaces

- [Supabase Dashboard](https://app.supabase.com)
- [Supabase Docs](https://supabase.com/docs)
- [Supabase JS Client](https://supabase.com/docs/reference/javascript)

## ✅ Características

- ✅ Autenticación completa (email/password)
- ✅ OAuth providers (configurable)
- ✅ Magic Links (configurable)
- ✅ MFA (configurable)
- ✅ Storage con CDN global
- ✅ Transformación de imágenes
- ✅ URLs públicas y temporales
- ✅ Integración con Prisma
- ✅ Guards reutilizables
- ✅ Multi-tenant support

## 🚀 Próximas Mejoras

- [ ] Implementar OAuth providers
- [ ] Agregar Magic Links
- [ ] Habilitar MFA
- [ ] Agregar Realtime subscriptions
- [ ] Implementar Edge Functions
- [ ] Agregar custom claims para tenantId

---

**Versión:** 1.0.0  
**Última actualización:** Octubre 16, 2025  
**Estado:** ✅ Producción Ready
