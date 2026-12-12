# CLAUDE.md — Guía Completa de Contexto del Proyecto (Boda de Alejandro y Frida)

Este documento reúne todo el contexto funcional, visual, arquitectónico y técnico del proyecto para continuar el desarrollo sin perder decisiones previas.

---

## 1. Resumen del Proyecto

Aplicación web **Full-Stack** de invitación digital, confirmación de asistencia familiar (**RSVP**) y selección interactiva de mesas y sillas para la boda de **Alejandro y Frida**.

- **Novios**: **Alejandro y Frida** *(nota importante: usar siempre "Frida", su primer nombre, no "Sofía" ni "Dani")*.
- **Fecha de la boda**: **30 de enero de 2027** (`2027-01-30T16:00:00-06:00`).
- **Fecha límite de confirmación y cambios de asiento**: **10 de enero de 2027** (`2027-01-10T23:59:59-06:00`).
- **Enfoque de diseño**: **100% Mobile-First** (priorizando fluidez en iOS Safari y Android Chrome) con recorrido fotográfico inmersivo a pantalla completa (`100dvh`) y un panel familiar editorial cálido tras iniciar sesión.

---

## 2. Reglas de Trabajo y Preferencias del Dueño del Proyecto

1. **Base de datos manual**: El usuario administra y ejecuta el SQL manualmente en su servidor MySQL local (`axel_db`, puerto `3307`). **No ejecutar sentencias DDL/DML directamente contra la base de datos** salvo que el usuario lo pida explícitamente; si hay cambios de esquema, documentarlos en `database.sql`.
2. **Claridad fotográfica absoluta**: Las fotografías reales de los novios (`Principal.jpg`, `Segunda.jpg`, `Tercera.jpg`, `Cuarta.jpg`, `Quinta.jpg`) deben mantenerse **limpias, nítidas y luminosas**. **NO aplicar filtros oscuros ni sepia pesados** encima de las fotos; resolver la legibilidad con contraste tipográfico inteligente, sombras sutiles (`drop-shadow` / `textShadow`) o tarjetas compactas en cristal translúcido solo en los bordes.
3. **Respetar composición de cada fotografía**:
   - En `Tercera.jpg`: las manos y el anillo están al centro → **centro 100% libre**.
   - En `Cuarta.jpg`: la novia y el caballo están al centro → **centro 100% libre**; cielo claro arriba derecha → texto oscuro `#1C1917`.
   - En `Quinta.jpg`: pareja y caballo al centro → **centro 100% libre**; pasto oscuro abajo → login anclado abajo.
   - En `Segunda.jpg`: cielo claro arriba derecha → interpolar `"Alejandro y Frida"` a `#1C1917`; zona oscura abajo izquierda → contador *Liquid Glass* en blanco.
4. **Respetar mayúsculas/minúsculas exactas** en los imports de imágenes dentro de `frontend/src/assets/`.
5. **Instalación de dependencias en Frontend**: `framer-motion-3d@12.4.13` tiene conflicto de peer dependency con `@react-three/fiber@9.6.1`, por lo que al instalar paquetes en `frontend/` se debe usar:
   ```bash
   npm install --legacy-peer-deps
   ```

---

## 3. Estructura del Repositorio

```text
Boda-Dani/
├── CLAUDE.md                        # Esta guía de contexto para Claude
├── README.md                        # Instrucciones rápidas de instalación y ejecución
├── database.sql                     # Esquema MySQL completo (axel_db) + trigger + datos semilla
├── docker-compose.yml               # Contenedor opcional de MySQL (el usuario usa su MySQL local en 3307)
├── backend/
│   ├── .env.example                 # Plantilla de variables de entorno (copiar a .env)
│   ├── .gitignore                   # Ignora .env
│   ├── index.js                     # API REST Express 5 + MySQL2 Pool (puerto 3000)
│   └── package.json
└── frontend/
    ├── index.html                   # Google Fonts: Great Vibes, Pinyon Script, Cormorant Garamond, Plus Jakarta Sans
    ├── vite.config.js               # Vite 8 + @vitejs/plugin-react + @tailwindcss/vite
    ├── package.json                 # React 19, Tailwind v4, Framer Motion 12, lucide-react, react-router-dom 7
    ├── public/
    │   ├── fotos/                   # Placeholders heredados de Etapa 1 (ya reemplazados por src/assets/)
    │   └── sobre.glb / sobre2.glb   # Modelo 3D heredado usado en la ruta secundaria /reserva
    └── src/
        ├── App.jsx                  # Router: `/` (sin Navbar, inmersivo) y `/reserva` (con Navbar)
        ├── index.css                # Tailwind v4 @theme (--font-script, paleta editorial, .gpu-layer)
        ├── assets/                  # FOTOGRAFÍAS REALES DE LA BODA (respetar casing exacto)
        │   ├── Principal.jpg        # Sección 1 — Portada limpia
        │   ├── Segunda.jpg          # Sección 2 — Coreografía + Contador Liquid Glass
        │   ├── Tercera.jpg          # Sección 3 — Manos y anillo (Ubicaciones)
        │   ├── Cuarta.jpg           # Sección 4 — Novia y caballo (Código de Vestimenta)
        │   ├── Quinta.jpg           # Sección 5 — Pareja y caballo (Login Familiar)
        │   └── Templo.jpg           # Miniatura del Templo Expiatorio en Sección 3
        ├── hooks/
        │   └── useCountdown.js      # Hook de cuenta regresiva en tiempo real hacia fecha ISO
        ├── context/
        │   └── FamiliaContext.jsx   # Estado global de sesión familiar (localStorage) + cliente API REST
        ├── pages/
        │   ├── Home.jsx             # Orquestador principal: alterna entre las 5 fotos y PanelFamiliarMovil
        │   └── Reserva.jsx          # Vista heredada opcional con Sobre 3D + SeccionRSVP
        └── components/
            ├── HeroTransicionMovil.jsx  # Secciones 1 a 4 en sticky (440dvh) + Modal Bottom Sheet de Vestimenta
            ├── SeccionLoginQuinta.jsx   # Sección 5 (Quinta.jpg) normal 100dvh con login familiar
            ├── PanelFamiliarMovil.jsx   # Panel post-login móvil (cabecera, contador límite, lista RSVP)
            ├── DiagramaMesaRadial.jsx   # Cuadrícula de 8 mesas + diagrama circular interactivo de 10 sillas
            ├── SeccionRSVP.jsx          # Componente RSVP editorial usado en /reserva
            ├── Navbar.jsx               # Barra de navegación (solo visible fuera de `/`)
            └── Sobre3D.jsx              # Sobre 3D Three.js heredado (ruta /reserva)
```

---

## 4. Base de Datos MySQL (`database.sql`)

- **Base de datos**: `axel_db` (puerto local `3307`, `utf8mb4_unicode_ci`).
- **Tablas**:
  1. `familias`: `id`, `nombre_familia`, `codigo_acceso` (`UNIQUE`), `notas`, `created_at`.
  2. `mesas`: `id`, `numero_mesa` (`UNIQUE`), `nombre_mesa`, `capacidad` (default `10`).
  3. `invitados`: `id`, `familia_id` (FK → `familias`), `nombre_completo`, `asistira` (`ENUM('pendiente', 'confirmado', 'declinado')`), `mesa_id` (FK nullable → `mesas`), `numero_silla` (`INT` nullable `1..10`), `updated_at`.
- **Restricciones y reglas de negocio**:
  - `UNIQUE KEY uk_mesa_silla (mesa_id, numero_silla)`: impide doble reserva de una misma silla en la misma mesa (MySQL permite múltiples `NULL`).
  - `CHECK (numero_silla IS NULL OR (numero_silla >= 1 AND numero_silla <= 10))`.
  - **Trigger `trg_invitados_liberar_silla`** (`BEFORE UPDATE`): si `asistira <> 'confirmado'`, fuerza automáticamente `mesa_id = NULL` y `numero_silla = NULL`.
- **Semilla en `database.sql`**: 8 mesas × 10 sillas (80 lugares) y 5 familias de prueba (`ALCANTARA27`, `ELIZONDO27`, `VILLASENOR27`, `MONTEJO27`, `BODA2027`). *(Nota: en su MySQL local el usuario también tiene códigos reales propios como `Ale-1111` o `ALCG-112882`; el backend compara `UPPER(TRIM(codigo_acceso)) = UPPER(?)`).*

---

## 5. Backend REST API (`backend/index.js`)

- **Stack**: Node.js (CommonJS), Express 5, `mysql2/promise`, `cors`, `dotenv`, `nodemon`.
- **Puerto**: `3000` (configurable en `PORT`).
- **Variable de fecha límite**: `FECHA_LIMITE_CONFIRMACION` (default `'2027-01-10T23:59:59-06:00'`).

| Método | Ruta | Descripción y reglas |
| :--- | :--- | :--- |
| `GET` | `/api/test` | Healthcheck + devuelve `fecha_limite` y `confirmacion_cerrada`. |
| `POST` | `/api/auth/login` *(alias `/api/login-familia`)* | Acepta `{ codigo_acceso }` (también `password`, `clave` o `codigo`). Devuelve `{ familia: { ..., invitados: [...] }, fecha_limite, confirmacion_cerrada }`. |
| `GET` | `/api/familia/:id` | Refresca los datos de la familia y todos sus `invitados` con `LEFT JOIN mesas`. |
| `PATCH` | `/api/invitados/:id/asistencia` | Recibe `{ asistira: 'confirmado' \| 'declinado' \| 'pendiente' }` (o booleano). Bloquea con `403` si venció la fecha límite. Si declina o vuelve a pendiente, limpia `mesa_id` y `numero_silla` a `NULL`. |
| `GET` | `/api/mesas` | Devuelve las 8 mesas con `lugares_ocupados`, `lugares_libres` y el arreglo `sillas[1..10]` indicando `ocupada` y datos del ocupante (`id`, `nombre_completo`, `familia_id`, `nombre_familia`). |
| `POST` | `/api/invitados/:id/asiento` | Recibe `{ mesa_id, numero_silla }` (o `null, null` para liberar silla). Dentro de una **transacción SQL (`FOR UPDATE`)** valida fecha límite, que el invitado esté `'confirmado'`, capacidad de la mesa y que la silla no esté ocupada (`409 Conflict` si ya fue tomada). |

---

## 6. Arquitectura del Frontend (Mobile-First)

### 6.1 Recorrido Fotográfico en `/` (`Home.jsx`)

Cuando el usuario no está dentro del panel familiar, ve dos bloques consecutivos:

1. **Bloque Sticky Continuo (`HeroTransicionMovil.jsx`, `h-[440dvh]` con viewport interno `sticky top-0 h-[100dvh] overflow-hidden`)**:
   - Controlado por `useScroll` + `useSpring({ stiffness: 280, damping: 38, mass: 0.18 })` + `useTransform`.
   - **Sección 1 (`Principal.jpg`, scroll `0%`)**: Portada limpia; único elemento `"Alejandro y Frida"` (`Great Vibes`, `#FFFFFF`, `bottom-8 left-6`) + micro-indicador `"Desliza"`.
   - **Sección 2 (`Segunda.jpg`, scroll `~30%–44%`)**:
     - `"Alejandro y Frida"` viaja 100% por GPU (`translate3d` + `scale`) desde `bottom-8 left-6` → **centro exacto (`scale: 1.35`)** → `top-8 right-6` (`scale: 0.92`), interpolando color `#FFFFFF` → `#1C1917` para contrastar con el cielo claro.
     - Recalcula coordenadas exactas con `ResizeObserver` y `document.fonts.ready`.
     - Contador regresivo al **30 de enero de 2027** estilo *Liquid Glass* (`bg-white/15 backdrop-blur-md border border-white/35`) en `bottom-8 left-6` entrando de derecha a izquierda (`x: 45 → 0`).
   - **Sección 3 (`Tercera.jpg`, scroll `~58%–72%`)**:
     - Centro 100% libre para las manos y el anillo.
     - Título `"Ubicaciones"` arriba izquierda en blanco.
     - Dos tarjetas compactas en cristal ahumado (`bg-stone-900/55 backdrop-blur-md border-white/25`) abajo (`grid-cols-2 gap-3`):
       - **Ceremonia**: enlace completo `<a>` a Google Maps (*Templo Expiatorio del Santísimo Sacramento, Guadalajara*), miniatura `Templo.jpg` (`h-20`), píldora `"Ver mapa"` con `MapPin` + `ArrowUpRight`.
       - **Recepción**: placeholder estilizado listo para pegar imagen, horario y URL en `RECEPCION_CONFIG`.
   - **Sección 4 (`Cuarta.jpg`, scroll `~88%–100%`)**:
     - Centro 100% libre para la novia y el caballo.
     - Título `"Código de Vestimenta"` arriba derecha en `#1C1917`.
     - Tarjeta inferior compacta en cristal ahumado con `FORMAL · ETIQUETA`, aviso de blanco reservado, 5 círculos de paleta sugerida (`#1C1917`, `#3F2E26`, `#4A5546`, `#5C242B`, `#B89152`) y botón **`Ver detalles`**.
     - **Modal Bottom Sheet** (`AnimatePresence`): cierra tocando el backdrop oscuro o arrastrando hacia abajo (`drag="y"`, `offset.y > 80px`), incluye *drag handle* superior y guía editorial para Damas, Caballeros, Colores reservados y Paleta con nombres.

2. **Sección 5 Normal (`SeccionLoginQuinta.jsx`, `min-h-[100dvh]` debajo del sticky)**:
   - Separada del bloque `sticky` intencionalmente para evitar saltos o conflictos con el teclado virtual móvil al enfocar el input.
   - Fondo `Quinta.jpg`, centro despejado, tarjeta *Liquid Glass* oscura abajo (`bg-stone-900/60`), input `text-base` (16px para evitar auto-zoom en iOS), conectada a `POST /api/auth/login`.

### 6.2 Panel Familiar Post-Login (`PanelFamiliarMovil.jsx` + `DiagramaMesaRadial.jsx`)

- Sesión administrada por `FamiliaContext.jsx` (persistida en `localStorage` bajo `boda_editorial_familia_sesion_v1`).
- `VITE_API_URL` permite configurar la URL del backend en producción (por defecto `http://localhost:3000/api`).
- Incluye:
  - Barra sticky con **"Volver a las fotos"** (conserva sesión) y **"Cerrar sesión"**.
  - Cuenta regresiva hacia la fecha límite (`10 de enero de 2027`) con bloqueo automático en modo solo lectura si vence.
  - Lista de integrantes con botones táctiles (`min-h-[44px]`) **`Asistiré`** / **`No asistiré`**.
  - Cuadrícula de 8 mesas + **diagrama radial interactivo de 10 sillas** (`w-[312px]` en móvil, sillas de `58px`) diferenciando sillas libres, ocupadas por tu familia (bronce `#B89152`) y ocupadas por otros invitados (mostrando quién ocupa cada lugar).

### 6.3 Invariantes Técnicas Críticas (No Romper)

- **Nunca poner `overflow: hidden` ni `overflow-x: hidden`** en `html`, `body`, `<main>` ni en wrappers padres de `HeroTransicionMovil`, porque rompe `position: sticky` en Safari y Chrome móvil.
- **Mantener `pointer-events` dinámicos** en las capas sticky de Sección 3 (`0.56 <= p <= 0.76`) y Sección 4 (`p >= 0.84`), dejando las capas inactivas en `pointer-events-none` para no interceptar toques en móvil.
- **Mantener solo `transform` y `opacity`** en animaciones de scroll (evitar animar `top`/`left`/`width`/`font-size`).

---

## 7. Pendientes Conocidos / Próximos Pasos Sugeridos

1. **Datos finales de ubicaciones** en `frontend/src/components/HeroTransicionMovil.jsx`:
   - Actualizar `CEREMONIA_CONFIG.horario` (actualmente `'Por confirmar'`).
   - Completar `RECEPCION_CONFIG` (`lugar`, `horario`, `mapaUrl` e `imagen`) cuando se confirme el salón/hacienda.
2. **Optimización de peso de fotografías**: Las 5 fotos en `frontend/src/assets/` pesan entre 4.5 MB y 10 MB cada una (JPEG originales sin comprimir). Conviene comprimirlas o generar versiones WebP/JPEG optimizadas (~300–600 KB c/u) antes del despliegue público para que carguen rápido con datos móviles (4G/5G).
3. **Limpieza opcional de archivos heredados**: `frontend/src/config/fotosBoda.js`, `frontend/public/fotos/`, `frontend/src/pages/Reserva.jsx`, `frontend/src/components/Sobre3D.jsx` y `frontend/src/components/SeccionRSVP.jsx` son de la iteración previa; se conservaron intactos pero ya no se usan en `/` (pueden depurarse cuando el usuario decida).
4. **Despliegue a producción**: Configurar `VITE_API_URL` en el frontend (ej. Vercel/Netlify) y desplegar backend + MySQL (ej. Railway/Render/VPS).
