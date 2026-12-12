# Invitación de Boda — Alejandro y Frida (30 · Enero · 2027)

Aplicación web **Full-Stack Mobile-First** de invitación digital, confirmación de asistencia familiar (**RSVP**) y selección interactiva de mesas y sillas.

> **¿Vas a continuar el proyecto con Claude?** Lee primero [`CLAUDE.md`](./CLAUDE.md), donde está documentada toda la arquitectura, decisiones visuales, reglas de negocio y pendientes.

---

## Stack Tecnológico

- **Frontend**: React 19, Vite 8, Tailwind CSS v4, Framer Motion 12, Lucide React, React Router 7.
- **Backend**: Node.js, Express 5, `mysql2/promise`, `cors`, `dotenv`.
- **Base de Datos**: MySQL 8 (`axel_db`, puerto local `3307`).

---

## Cómo levantarlo en tu laptop

### 1. Base de datos (MySQL)
1. Asegúrate de tener MySQL corriendo (en tu configuración local actual está en el puerto `3307`).
2. Ejecuta manualmente el script [`database.sql`](./database.sql) para crear la base `axel_db`, las tablas (`familias`, `mesas`, `invitados`), el trigger de liberación de sillas y los datos de prueba.

### 2. Backend
```bash
cd backend
cp .env.example .env
# Edita backend/.env con tu usuario, contraseña y puerto de MySQL
npm install
npm run dev
```
El backend correrá en `http://localhost:3000`.

### 3. Frontend
```bash
cd frontend
npm install --legacy-peer-deps
npm run dev
```
> Se utiliza `--legacy-peer-deps` debido a la dependencia heredada `framer-motion-3d` frente a `@react-three/fiber@9`.

Para probar desde un celular en la misma red Wi-Fi:
```bash
npm run dev -- --host
```
*(Si pruebas desde tu celular contra tu laptop, configura `VITE_API_URL=http://<IP_DE_TU_LAPTOP>:3000/api` en `frontend/.env.local`).*
