# Salsa Capital Backend

Backend base en `Node.js + TypeScript + NestJS + Prisma` siguiendo la arquitectura por features descrita en la guía de backend de Salsa.

Guia para frontend: [docs/frontend-integration.md](/Users/alansanchez/Desktop/SalsaAppBack/docs/frontend-integration.md)

## Stack

- NestJS 11
- TypeScript
- PostgreSQL
- Prisma
- JWT access + refresh tokens
- Swagger en `/docs`

## Modulos incluidos

- `auth`
- `users`
- `profiles`
- `staff`
- `classes`
- `attendance`
- `videos`
- `payments`
- `messages`
- `radar`
- `admin`

## Estructura

```text
src/
  shared/
  modules/
prisma/
docker-compose.yml
.env.example
```

## Primer arranque

1. Copiar variables:

```bash
cp .env.example .env
```

2. Levantar Postgres:

```bash
docker compose up -d
```

3. Instalar dependencias:

```bash
npm install
```

4. Generar cliente Prisma y correr migraciones:

```bash
npm run prisma:generate
npx prisma migrate dev --name init
```

5. Levantar la API:

```bash
npm run start:dev
```

## Endpoints principales

- `POST /auth/register/student`
- `POST /auth/login`
- `POST /auth/refresh`
- `GET /auth/me`
- `PATCH /profiles/me/complete`
- `GET /classes`
- `POST /classes/:id/check-in`
- `GET /payments/me`
- `GET /radar/due-dates`
- `GET /admin/dashboard`

## Notas

- Los guards por rol y sesión ya están integrados.
- Prisma está configurado contra PostgreSQL.
- El contrato de rutas sigue la guía original para facilitar el reemplazo de data mock en el front.
# salsaappbackend
