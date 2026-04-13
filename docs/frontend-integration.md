# Integracion Frontend

Guia practica para conectar el frontend de Salsa Capital con el backend actual.

## Objetivo

Este documento resume:

- URL base y headers
- flujo de autenticacion
- valores exactos que el front debe respetar
- endpoints disponibles por modulo
- ejemplos de requests y responses
- recomendaciones para navegar por rol y `profileComplete`

Si quieren inspeccionar el contrato vivo, tambien esta Swagger en `/docs`.

## Base URL

En local:

```text
http://localhost:3000
```

Swagger:

```text
http://localhost:3000/docs
```

## Headers

Para requests autenticados:

```http
Content-Type: application/json
Authorization: Bearer <accessToken>
```

Notas:

- `register`, `login` y `refresh` no requieren bearer token.
- `staff/professors` y `staff/professors/:id` son publicos.
- el resto de endpoints actuales requieren sesion.

## Reglas de contrato

- Todas las requests y responses son JSON.
- Los campos `Date` salen por HTTP como strings ISO 8601.
- Hay validacion estricta: si el frontend manda campos extra, Nest responde `400`.
- Los enums deben usarse exactamente con estos valores.

### Roles

```text
Admin
Profesor
Estudiante
```

### Age Type

```text
Adulto
Nino
```

### Payment Status visible para frontend

```text
Al Dia
Pendiente
```

### Messages

```text
type: message | notification
recipientScope: user | all
```

## Formato de error

Errores del dominio:

```json
{
  "statusCode": 403,
  "code": "FORBIDDEN",
  "message": "No tienes permisos para realizar esta accion",
  "details": null,
  "timestamp": "2026-04-11T23:00:00.000Z",
  "path": "/admin/dashboard"
}
```

Errores de validacion de Nest:

```json
{
  "statusCode": 400,
  "message": {
    "message": ["email must be an email"],
    "error": "Bad Request",
    "statusCode": 400
  },
  "timestamp": "2026-04-11T23:00:00.000Z",
  "path": "/auth/login"
}
```

## Flujo de autenticacion

### 1. Registro o login

Usar:

- `POST /auth/register/student`
- `POST /auth/login`

Ambos devuelven el mismo shape de sesion:

```json
{
  "accessToken": "jwt-access",
  "refreshToken": "jwt-refresh",
  "user": {
    "id": "clx123",
    "name": "Alan",
    "email": "alan@example.com",
    "role": "Estudiante",
    "avatarUrl": null,
    "phone": "5555555555",
    "profileComplete": false,
    "paymentStatus": "Pendiente",
    "nextDueAt": null
  }
}
```

### 2. Persistencia recomendada

Guardar:

- `accessToken`
- `refreshToken`
- `user`

### 3. Routing inicial recomendado

- Si no hay sesion: mandar a login o registro.
- Si `user.profileComplete === false`: mandar a setup de perfil.
- Si `profileComplete === true`: entrar al stack principal segun `user.role`.

### 4. Refresh de sesion

Cuando el backend responda `401`, intentar:

```http
POST /auth/refresh
```

Body:

```json
{
  "refreshToken": "jwt-refresh"
}
```

La respuesta vuelve a incluir:

- nuevo `accessToken`
- nuevo `refreshToken`
- `user`

Si `refresh` falla:

- limpiar sesion local
- navegar a login

### 5. Logout

`POST /auth/logout` requiere `Authorization: Bearer <accessToken>`.

Response:

```json
{
  "success": true
}
```

## Matriz rapida de acceso

| Area | Guest | Estudiante | Profesor | Admin |
|---|---|---:|---:|---:|
| Auth register/login/refresh | Si | Si | Si | Si |
| Staff publico | Si | Si | Si | Si |
| Users me/profile me | No | Si | Si | Si |
| Classes list/detail | No | Si | Si | Si |
| Classes me/student | No | Si | No | No |
| Classes me/professor | No | No | Si | No |
| Check-in | No | Si | No | No |
| Attendance roster | No | No | Si, si es su clase | Si |
| Videos list/detail | No | Si | Si | Si |
| Videos create/update | No | No | Si | Si |
| Payments me | No | Si | No | Si |
| Payments pending/summary | No | No | Si | Si |
| Messages direct | No | No | Si | Si |
| Messages global/reminders | No | No | No | Si |
| Radar | No | No | Si | Si |
| Admin dashboard | No | No | No | Si |

## Endpoints por modulo

## Auth

| Metodo | Ruta | Auth | Body |
|---|---|---|---|
| `POST` | `/auth/register/student` | No | `name`, `email`, `password`, `phone?` |
| `POST` | `/auth/login` | No | `email`, `password` |
| `POST` | `/auth/refresh` | No | `refreshToken` |
| `POST` | `/auth/logout` | Si | none |
| `GET` | `/auth/me` | Si | none |

Request de registro:

```json
{
  "name": "Alan Sanchez",
  "email": "alan@example.com",
  "password": "12345678",
  "phone": "5555555555"
}
```

## Users y Profiles

| Metodo | Ruta | Uso |
|---|---|---|
| `GET` | `/users/me` | obtener usuario actual completo |
| `PATCH` | `/users/me` | actualizar datos propios permitidos |
| `GET` | `/users/:id` | admin o self |
| `PATCH` | `/users/:id` | admin o self |
| `DELETE` | `/users/:id` | admin, soft delete |
| `PATCH` | `/profiles/me` | guardar perfil parcial |
| `PATCH` | `/profiles/me/complete` | guardar y marcar perfil como completo |

Body de perfil:

```json
{
  "name": "Alan Sanchez",
  "avatarUrl": "https://cdn.example.com/avatar.jpg",
  "phone": "5555555555",
  "birthDate": "2000-05-20",
  "ageType": "Adulto",
  "address": "CDMX",
  "emergencyContact": "Mama 5551112233",
  "bio": "Profesor de salsa",
  "specialty": "Salsa on 1"
}
```

Si `ageType = "Nino"`, el frontend debe mandar tambien:

```json
{
  "guardianName": "Maria Perez",
  "guardianPhone": "5551112233",
  "guardianEmail": "maria@example.com",
  "guardianRelationship": "Madre"
}
```

Si faltan `guardianName` o `guardianPhone` para un menor, el backend responde `400`.

## Staff

| Metodo | Ruta | Auth |
|---|---|---|
| `GET` | `/staff/professors` | No |
| `GET` | `/staff/professors/:id` | No |

Uso recomendado:

- pantalla publica o autenticada de staff
- cards de profesores
- detalle de profesor con clases asignadas

## Classes

| Metodo | Ruta | Auth | Uso |
|---|---|---|---|
| `GET` | `/classes` | Si | listado general |
| `GET` | `/classes/:id` | Si | detalle |
| `POST` | `/classes` | Si | crear clase, solo admin |
| `PATCH` | `/classes/:id` | Si | editar clase, solo admin |
| `POST` | `/classes/:id/enrollments` | Si | inscribir alumno, solo admin |
| `DELETE` | `/classes/:id/enrollments/:studentId` | Si | quitar alumno, solo admin |
| `GET` | `/classes/:id/students` | Si | roster, admin o profesor duenio |
| `GET` | `/classes/me/student` | Si | clases del estudiante |
| `GET` | `/classes/me/professor` | Si | clases del profesor |

Query params para listado:

```text
/classes?level=Intermedio
/classes?professorId=clx123
```

Body para crear clase:

```json
{
  "name": "Salsa Beginners",
  "level": "Basico",
  "professorId": "prof_123",
  "dayOfWeek": "Lunes",
  "startTime": "19:00",
  "endTime": "20:00",
  "room": "Salon A"
}
```

Response tipica:

```json
{
  "id": "class_123",
  "name": "Salsa Beginners",
  "level": "Basico",
  "dayOfWeek": "Lunes",
  "startTime": "19:00",
  "endTime": "20:00",
  "room": "Salon A",
  "professor": {
    "id": "prof_123",
    "name": "Laura",
    "email": "laura@example.com",
    "specialty": "Salsa",
    "avatarUrl": null
  },
  "students": [
    {
      "id": "stu_1",
      "name": "Alan",
      "email": "alan@example.com",
      "paymentStatus": "Al Dia",
      "nextDueAt": "2026-05-01T00:00:00.000Z"
    }
  ],
  "createdAt": "2026-04-11T00:00:00.000Z",
  "updatedAt": "2026-04-11T00:00:00.000Z"
}
```

## Attendance

| Metodo | Ruta | Auth | Uso |
|---|---|---|---|
| `POST` | `/classes/:id/check-in` | Si | estudiante inscrito |
| `GET` | `/classes/:id/attendance` | Si | admin o profesor duenio |
| `GET` | `/students/:id/attendance-summary` | Si | admin o self |

Response de check-in:

```json
{
  "classId": "class_123",
  "attendanceSessionId": "session_123",
  "checkedInAt": "2026-04-11T18:00:00.000Z"
}
```

Si el estudiante hace doble check-in el mismo dia, la API responde `409`.

## Videos

| Metodo | Ruta | Auth | Uso |
|---|---|---|---|
| `GET` | `/videos` | Si | listado por filtros |
| `GET` | `/videos/:id` | Si | detalle |
| `POST` | `/videos` | Si | profesor o admin |
| `PATCH` | `/videos/:id` | Si | admin o uploader |

Query params:

```text
/videos?category=Tecnica&level=Basico
```

Body de creacion:

```json
{
  "title": "Shines basicos",
  "description": "Trabajo de pies",
  "level": "Basico",
  "category": "Tecnica",
  "thumbnailUrl": "https://cdn.example.com/thumb.jpg",
  "videoUrl": "https://cdn.example.com/video.mp4",
  "duration": 420
}
```

## Payments

| Metodo | Ruta | Auth | Uso |
|---|---|---|---|
| `GET` | `/payments/me` | Si | pagos del estudiante actual |
| `GET` | `/payments/students/:studentId` | Si | admin o self |
| `POST` | `/payments` | Si | registrar pago, solo admin |
| `GET` | `/payments/pending` | Si | admin o profesor |
| `GET` | `/payments/summary` | Si | admin o profesor |

Body para registrar pago:

```json
{
  "studentId": "stu_1",
  "amount": 850,
  "paymentDate": "2026-04-11",
  "dueDate": "2026-05-11"
}
```

Response de resumen:

```json
{
  "pendingStudents": 5,
  "currentStudents": 20,
  "totalRevenue": 17000,
  "totalPayments": 23,
  "recentPayments": [
    {
      "id": "pay_1",
      "amount": 850,
      "paymentDate": "2026-04-11T00:00:00.000Z",
      "dueDate": "2026-05-11T00:00:00.000Z",
      "status": "Al Dia",
      "student": {
        "id": "stu_1",
        "name": "Alan"
      }
    }
  ]
}
```

## Messages

| Metodo | Ruta | Auth | Uso |
|---|---|---|---|
| `GET` | `/messages` | Si | mensajes visibles al usuario actual |
| `POST` | `/messages/direct` | Si | admin o profesor |
| `POST` | `/messages/global` | Si | solo admin |
| `POST` | `/messages/reminders/pending-payments` | Si | solo admin |

Body para directo:

```json
{
  "recipientUserId": "stu_1",
  "subject": "Tu pago esta pendiente",
  "body": "Escribenos para regularizar tu mensualidad."
}
```

Body para global:

```json
{
  "subject": "Suspension de clases",
  "body": "La clase de hoy cambia de horario."
}
```

Body para recordatorios:

```json
{
  "subject": "Recordatorio de pago",
  "body": "Recuerda revisar tu mensualidad."
}
```

`GET /messages` devuelve:

- mensajes directos para el usuario
- notificaciones globales

## Radar

| Metodo | Ruta | Auth |
|---|---|---|
| `GET` | `/radar/due-dates` | Si |

Disponible para `Profesor` y `Admin`.

Response:

```json
{
  "overdue": [],
  "dueToday": [],
  "upcoming": [],
  "pendingOnly": []
}
```

Cada item incluye:

- `id`
- `name`
- `email`
- `paymentStatus`
- `nextDueAt`

## Admin

| Metodo | Ruta | Auth |
|---|---|---|
| `GET` | `/admin/dashboard` | Admin |
| `GET` | `/admin/students` | Admin |
| `GET` | `/admin/professors` | Admin |
| `GET` | `/admin/classes` | Admin |
| `GET` | `/admin/messages` | Admin |

Busquedas disponibles:

```text
/admin/students?q=alan
/admin/professors?q=salsa
```

`GET /admin/dashboard` devuelve KPIs para cards:

- `totals.totalStudents`
- `totals.totalProfessors`
- `totals.totalClasses`
- `totals.pendingStudents`
- `totals.totalMessages`
- `revenue.totalRevenue`
- `recentPayments`

## Flujos recomendados por pantalla

## Login

1. `POST /auth/login`
2. guardar `accessToken`, `refreshToken` y `user`
3. si `profileComplete` es `false`, abrir setup
4. si es `true`, navegar por rol

## Setup de perfil

1. cargar sesion con `GET /auth/me` o la respuesta de login
2. editar con `PATCH /profiles/me`
3. al finalizar, guardar con `PATCH /profiles/me/complete`
4. actualizar el estado local del usuario con la respuesta

## Dashboard estudiante

Llamadas tipicas:

- `GET /users/me`
- `GET /classes/me/student`
- `GET /payments/me`
- `GET /videos`
- `GET /messages`

## Dashboard profesor

Llamadas tipicas:

- `GET /users/me`
- `GET /classes/me/professor`
- `GET /payments/pending`
- `GET /payments/summary`
- `GET /radar/due-dates`
- `GET /messages`

## Dashboard admin

Llamadas tipicas:

- `GET /admin/dashboard`
- `GET /admin/students`
- `GET /admin/professors`
- `GET /admin/classes`
- `GET /admin/messages`

## Helper recomendado en frontend

Ejemplo simple con `fetch`:

```ts
const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000";

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
  accessToken?: string,
): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...(init.headers ?? {}),
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw data;
  }

  return data as T;
}
```

## Observaciones importantes para frontend

- `POST` normalmente responde `201`.
- `GET`, `PATCH` y `DELETE` responden `200`.
- `DELETE /users/:id` no elimina fisicamente; desactiva el usuario.
- `GET /classes` y `GET /videos` hoy requieren sesion aunque sean lectura.
- Algunas responses vienen ya adaptadas para UI:
  `paymentStatus` sale como `Al Dia` o `Pendiente`, no como enum interno de DB.
- Para refrescar sesion, el frontend debe reemplazar ambos tokens, no solo el access token.
