# CLAUDE.md — Guía Completa de Contexto del Proyecto (Boda de Alejandro y Frida)

Este documento reúne todo el contexto funcional, visual, arquitectónico y técnico del proyecto para continuar el desarrollo sin perder decisiones previas.

---

## 1. Resumen del Proyecto

Aplicación web **Full-Stack** de invitación digital, confirmación de asistencia familiar (**RSVP**) y selección interactiva de mesas y sillas para la boda de **Alejandro y Frida**.

- **Novios**: **Alejandro y Frida** *(nota importante: usar siempre "Frida", su primer nombre, no "Sofía" ni "Dani")*.
- **Fecha de la boda**: **30 de enero de 2027** (`2027-01-30T16:00:00-06:00`).
- **Fecha límite de confirmación (fase 1)**: **20 de diciembre de 2026** (`2026-12-20T23:59:59-06:00`), confirmada por los novios el 12-dic-2026.
- **Horarios**: misa a las **4:00 p.m.** en el Templo Expiatorio (los invitados deben llegar a las **3:50 p.m.**); recepción en Quinta Los Capulines a las **7:50 p.m.**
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
    │   ├── sobre2.glb               # Modelo 3D heredado usado en la ruta secundaria /reserva
    │   ├── favicon.svg + *.png      # Ícono de anillo (pestaña, iPhone, Android) + site.webmanifest
    │   ├── og-imagen.jpg            # Vista previa al compartir el enlace (1200×630)
    │   └── .htaccess                # Rutas de la SPA en Apache/Plesk
    └── src/
        ├── App.jsx                  # Router: `/` (sin Navbar, inmersivo) y `/reserva` (con Navbar)
        ├── index.css                # Tailwind v4 @theme (--font-script, paleta editorial, .gpu-layer)
        ├── assets/                  # FOTOGRAFÍAS REALES DE LA BODA (respetar casing exacto)
        │   ├── Principal.jpg        # Sección 1 — Portada limpia
        │   ├── Segunda.jpg          # Sección 2 — Coreografía + Contador Liquid Glass
        │   ├── Tercera.jpg          # Sección 3 — Manos y anillo (Ubicaciones)
        │   ├── Cuarta.jpg           # Sección 4 — Novia y caballo (Código de Vestimenta)
        │   ├── Quinta.jpg           # Sección 5 — Pareja y caballo (Login Familiar)
        │   ├── Templo.jpg           # Miniatura del Templo Expiatorio en Sección 3
        │   └── mini/                # *-mini.jpg de 24 px: respaldo difuminado mientras carga cada foto
        ├── utils/
        │   ├── pantallaCarga.js     # Barra de avance y retiro de la pantalla de carga (#pantalla-carga de index.html)
        │   ├── precargaFotos.js     # Precarga + decode() de las 6 fotos del recorrido
        │   └── fechas.js            # formatearFechaLimite (es-MX, America/Mexico_City)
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
- **Semilla en `database.sql`**: 8 mesas × 10 sillas (80 lugares) y 5 familias de prueba (`ALCANTARA27`, `ELIZONDO27`, `VILLASENOR27`, `MONTEJO27`, `BODA2027`). *(Nota: la base real ya no tiene esa semilla: tiene las 65 invitaciones reales (ver §7). Los códigos de prueba `Ale-1111` y `ALCG-112882` se borraron el 12-dic-2026. Los códigos reales tienen el formato `APELLIDO-XXXXXX` (6 caracteres sin I/L/O/0/1). El backend compara `UPPER(TRIM(codigo_acceso)) = UPPER(?)`).*

---

## 5. Backend REST API (`backend/index.js`)

- **Stack**: Node.js (CommonJS), Express 5, `mysql2/promise`, `cors`, `dotenv`, `nodemon`.
- **Puerto**: `3000` (configurable en `PORT`).
- **Variable de fecha límite**: `FECHA_LIMITE_CONFIRMACION` (default `'2026-12-20T23:59:59-06:00'`). El panel muestra esta fecha formateada (ya no está escrita a mano en el frontend). Si se cambia, actualizar también `FECHA_LIMITE_DEFAULT` en `FamiliaContext.jsx` (valor inicial antes de que responda el backend).
- **Fase de asientos**: `SELECCION_ASIENTOS_HABILITADA` (default `false`). **Fase 1 (actual): las familias solo confirman asistencia**; `GET /api/mesas` y `POST /api/invitados/:id/asiento` responden `403` y el frontend oculta mapa de mesas, botones de silla y contador "con silla". En la fase 2 (los novios definen lugares) poner `true` y reiniciar.
- **Seguridad (autenticación por familia)**:
  - El **código de acceso** solo se usa en el login, con límite en memoria de **10 intentos fallidos por IP cada 15 min** (`429`). Las IPv6 se agrupan por `/64`. El intento se aparta *antes* de consultar la base, así que una ráfaga en paralelo no puede probar más de 10; un login correcto lo devuelve.
  - El login entrega un **token de sesión** `"<familia_id>.<HMAC-SHA256>"` firmado con `SESION_SECRETO` y ligado al código vigente (si se cambia el código de una familia en la base, sus sesiones abiertas dejan de servir). El frontend lo guarda en `localStorage` (`boda_editorial_familia_token_v1`) y lo manda como `Authorization: Bearer <token>`.
  - Los endpoints protegidos **no** aplican el límite por IP (el token no se puede adivinar), así que una familia que ya entró nunca queda bloqueada por errores de otros en su misma red. El código en crudo **no** sirve como sesión.
  - Cada endpoint solo deja ver/modificar a la familia del token (`invitados.familia_id` debe coincidir; si no, `404`). Ante `401` el frontend cierra la sesión y muestra el aviso en la pantalla de acceso.
  - Errores no controlados (JSON mal formado, etc.) responden JSON sin stack trace.
- **Variables de entorno de seguridad/despliegue** (ver `backend/.env.example`):
  - `SESION_SECRETO` (64 caracteres aleatorios; si falta se usa uno temporal y las sesiones se cierran en cada reinicio; si se cambia, todas las familias vuelven a ingresar su código).
  - `CORS_ORIGIN` (dominios permitidos).
  - `TRUST_PROXY` (**obligatorio detrás de un proxy**: `loopback` si Nginx/Plesk está en el mismo servidor, `1` en Render/Railway; `true` se interpreta como `1` y un valor inválido se ignora con aviso).
  - `HOST=127.0.0.1` (para que el backend no quede expuesto directo cuando hay Nginx delante).
  - Producción **solo por HTTPS**.

| Método | Ruta | Descripción y reglas |
| :--- | :--- | :--- |
| `GET` | `/api/test` | Healthcheck + devuelve `fecha_limite`, `confirmacion_cerrada` y `seleccion_asientos_habilitada`. |
| `POST` | `/api/auth/login` *(alias `/api/login-familia`)* | Acepta `{ codigo_acceso }` (también `password`, `clave` o `codigo`). Devuelve `{ token, familia: { ..., invitados: [...] }, fecha_limite, confirmacion_cerrada, seleccion_asientos_habilitada }`. Límite de intentos fallidos (`429`). |
| `GET` | `/api/familia/actual` 🔒 | Refresca los datos de la familia autenticada y sus `invitados` con `LEFT JOIN mesas`. (`/api/familia/:id` 🔒 se conserva, pero solo responde si `:id` es la propia familia.) |
| `PATCH` | `/api/invitados/:id/asistencia` 🔒 | Recibe `{ asistira: 'confirmado' \| 'declinado' \| 'pendiente' }` (o booleano). Solo integrantes de la familia autenticada. Bloquea con `403` si venció la fecha límite. Si declina o vuelve a pendiente, limpia `mesa_id` y `numero_silla` a `NULL`. |
| `GET` | `/api/mesas` 🔒 | *(Solo fase 2.)* Devuelve las mesas con `lugares_ocupados`, `lugares_libres` y el arreglo `sillas[1..10]` indicando `ocupada` y datos del ocupante (`id`, `nombre_completo`, `familia_id`, `nombre_familia`). |
| `POST` | `/api/invitados/:id/asiento` 🔒 | *(Solo fase 2.)* Recibe `{ mesa_id, numero_silla }` (o `null, null` para liberar silla). Solo integrantes de la familia autenticada. Dentro de una **transacción SQL (`FOR UPDATE`)** valida fecha límite, que el invitado esté `'confirmado'`, capacidad de la mesa y que la silla no esté ocupada (`409 Conflict` si ya fue tomada). |

🔒 = requiere `Authorization: Bearer <token de sesión>` válido (`401` si falta, es inválido o el código de la familia cambió).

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
     - Título `"Ubicaciones y Padrinos"` (2 líneas, script) arriba izquierda en blanco y, debajo, **Padrinos de Velación** (`PADRINOS_VELACION`): *Emma Carolina Allende Covarrubias* y *Luis Morett Ascencio* (pastilla compacta de cristal ahumado `bg-stone-900/45 backdrop-blur-sm` en el borde superior izquierdo, porque ahí la foto tiene bokeh claro; se oculta con `[@media(max-height:480px)]:hidden` en teléfonos en horizontal).
     - Dos tarjetas compactas en cristal ahumado (`bg-stone-900/55 backdrop-blur-md border-white/25`) abajo (`grid-cols-2 gap-3`):
       - **Ceremonia (confirmada)**: enlace completo `<a>` a Google Maps (*Templo Expiatorio del Santísimo Sacramento, Guadalajara*), miniatura `Templo.jpg` (`h-20`), píldora `"Ver mapa"` con `MapPin` + `ArrowUpRight`; horario `"Misa 4:00 p.m."` y una segunda línea `"Llegada 3:50 p.m."` (`CEREMONIA_CONFIG.llegada`).
       - **Recepción (confirmada)**: *Quinta Los Capulines* (Terraza/Salón para eventos, Hidalgo 503, 45200 Tesistán, Jal.), enlace `https://maps.app.goo.gl/h77i2KoHkpf5T6V46`, horario `"7:50 p.m."`; sin miniatura (`imagen: null` muestra íconos sobre degradado).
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
- `VITE_API_URL` permite configurar la URL del backend (por defecto `http://localhost:3000/api` en desarrollo y `/api` del mismo dominio en producción).
- Incluye:
  - Barra sticky con **"Volver a las fotos"** (conserva sesión) y **"Cerrar sesión"**.
  - Cuenta regresiva hacia la fecha límite (`20 de diciembre de 2026`, la manda el backend) con bloqueo automático en modo solo lectura si vence.
  - Lista de integrantes con botones táctiles (`min-h-[44px]`) **`Asistiré`** / **`No asistiré`**.
  - **Mesa de Regalos (`MesaDeRegalos.jsx`)**: integrada al pie del panel de confirmación (y en `SeccionRSVP.jsx`) con botones directos a **Liverpool** (en línea + botón para copiar No. de evento `60040726` para tienda física), **Amazon México** y **Transferencia Banco Nu** (CLABE `638180010124165174`, titular *Frida Sofia Allende*, con botón de copiado en 1 toque compatible con navegadores embebidos de WhatsApp).
  - Cuadrícula de 8 mesas + **diagrama radial interactivo de 10 sillas** (`w-[312px]` en móvil, sillas de `58px`) diferenciando sillas libres, ocupadas por tu familia (bronce `#B89152`) y ocupadas por otros invitados (mostrando quién ocupa cada lugar).

### 6.3 Invariantes Técnicas Críticas (No Romper)

- **Nunca poner `overflow: hidden` ni `overflow-x: hidden`** en `html`, `body`, `<main>` ni en wrappers padres de `HeroTransicionMovil`, porque rompe `position: sticky` en Safari y Chrome móvil.
- **Mantener `pointer-events` dinámicos** en las capas sticky de Sección 3 (`0.56 <= p <= 0.76`) y Sección 4 (`p >= 0.84`), dejando las capas inactivas en `pointer-events-none` para no interceptar toques en móvil.
- **Mantener solo `transform` y `opacity`** en animaciones de scroll (evitar animar `top`/`left`/`width`/`font-size`).

### 6.4 Pantalla de Carga y Miniaturas de Respaldo (para que nunca se vea negro)

- **Pantalla de carga** (`#pantalla-carga` en `frontend/index.html`, con CSS en línea en `<head>`): se ve desde el primer pintado, antes de que llegue el JS. Muestra anillo, "Alejandro y Frida", fecha, barra dorada y porcentaje. A los 7 s aparece "Tu conexión va un poco lenta…".
  - `Home.jsx` la retira (`ocultarPantallaCarga`) cuando las 6 fotos están descargadas y decodificadas (`precargarImagenes`) y las fuentes listas (tope de 4 s).
  - Si la familia ya tenía sesión y entra directo a su panel, se retira de inmediato. `App.jsx` también la retira en `/reserva` (con `useMatch`, **no** con "ruta distinta de `/`": la ruta comodín redirige a `/` y la quitaría antes de tiempo).
  - Seguros: mínimo 700 ms visible (sin parpadeo) y máximo 15 s desde que abre la página. No hay retiro por CSS, a propósito: con internet malísimo dejaría una página en blanco. `<noscript>` la oculta.
  - Mientras está encima, bloquea el desplazamiento (`touchmove`/`wheel`), para que la invitación empiece arriba.
- **Miniaturas** (`src/assets/mini/*-mini.jpg`, 24 px, < 1 KB, incrustadas en el JS): son el `background-image` de cada capa de foto del hero y de la sección Quinta. Si una foto tarda o falla, se ve su versión difuminada en vez de negro; `onError` oculta el ícono de imagen rota. **Si se cambia una foto, regenerar su miniatura**: 24 px de ancho, JPEG calidad ~60, con el mismo encuadre.

---

## 7. Pendientes Conocidos / Próximos Pasos Sugeridos

1. **Miniatura del salón** (opcional) en `RECEPCION_CONFIG.imagen` de `frontend/src/components/HeroTransicionMovil.jsx`. Los horarios ya están (`CEREMONIA_CONFIG.horario` / `.llegada`, `RECEPCION_CONFIG.horario`).
2. **Invitados reales cargados (12-dic-2026)**: 65 familias / 146 invitados de la fase 1 se cargaron en `axel_db` desde el Excel de los novios con un generador que vive FUERA del repo (`../carga_invitados/`, junto con los códigos de acceso; `familias_y_codigos.csv` se exporta desde la base con `exportar_codigos.js`). **No volver a ejecutar `database.sql` completo**: hace `DROP TABLE` y borraría todas las familias y confirmaciones; cualquier cambio de esquema debe ir como `ALTER TABLE` en un script aparte, con respaldo previo.
3. **Fotografías optimizadas (12-dic-2026)**: las de `frontend/src/assets/` se comprimieron a 2400 px de lado mayor, JPEG calidad 82 (~290–690 KB c/u; antes 4.5–10 MB). Los originales están FUERA del repo en `../fotos_originales/`. Si se cambia una foto, volver a comprimirla igual antes de subirla y regenerar su miniatura en `src/assets/mini/` (ver §6.4).
4. **Limpieza opcional de archivos heredados**: `frontend/src/config/fotosBoda.js`, `frontend/public/fotos/`, `frontend/src/pages/Reserva.jsx`, `frontend/src/components/Sobre3D.jsx` y `frontend/src/components/SeccionRSVP.jsx` son de la iteración previa; se conservaron intactos pero ya no se usan en `/` (pueden depurarse cuando el usuario decida).
5. **Despliegue a producción**:
   - **Frontend** (`npm run build` → carpeta `dist/`):
     - `VITE_SITE_URL=https://<dominio>` al compilar: sin él, la vista previa de WhatsApp sale sin imagen.
     - `VITE_API_URL` solo si la API está en otro dominio. Si no se define, en producción usa `/api` del mismo dominio.
     - `public/.htaccess` resuelve las rutas de la SPA solo en Apache. En producción **no** se usa: nginx lo hace con `try_files` y el `.htaccess` se quita del paquete.
   - **Íconos**: anillo en `public/favicon.svg` + PNG (`apple-touch-icon.png`, `icon-192/512.png`, `favicon-32.png`), `site.webmanifest` y `og-imagen.jpg` (1200×630, recorte de `Tercera.jpg`). `index.html` lleva `noindex` (invitación privada).
   - **`/reserva`** (heredada, three.js) se carga con `React.lazy`: no pesa en la invitación principal. Cualquier otra ruta redirige a `/`.
   - **Backend** (`npm start`): `NODE_ENV=production`, `SESION_SECRETO` (obligatorio; con uno de ejemplo o corto el backend no arranca), `CORS_ORIGIN`, `TRUST_PROXY` (+ `HOST=127.0.0.1` si hay Nginx en el mismo servidor), `FECHA_LIMITE_CONFIRMACION` y HTTPS en sitio y API.
   - **DESPLEGADO (12-dic-2026) en https://alejandro-sofia.site** (www y http redirigen ahí), en un VPS Linux **compartido con proyectos de otras personas**: no tocar nada que no sea de este proyecto, y siempre `nginx -t` antes de `systemctl reload nginx`. El usuario ejecuta los comandos a mano en su sesión SSH (Claude no tiene acceso). **Los datos concretos del servidor (IP, otros sitios, base de datos, reglas y cómo actualizar) están en el repo PRIVADO `boda-alejandro-frida-privado`, archivo `SERVIDOR.md`**. Nunca ponerlos en este repo, que es público.
     - Archivos de configuración en `deploy/` (LF obligatorio: `.service` con CRLF falla):
       - `boda-alejandro-sofia.service` → `/etc/systemd/system/`. Servicio con usuario sin privilegios `boda`, escucha **solo en `127.0.0.1:3020`**.
       - `nginx-final.conf` → `/etc/nginx/sites-available/boda-alejandro-sofia`, enlazado en `sites-enabled`. Sirve `/opt/boda-alejandro-sofia/frontend` y manda `/api/` al backend. El nombre del archivo **no** debe quedar primero en orden alfabético dentro de `sites-enabled`: el primero es el sitio por defecto del servidor. `nginx-paso1.conf` solo se usó para sacar el primer certificado.
     - Código en `/opt/boda-alejandro-sofia/{backend,frontend,acme}`. El `.env` de producción (`backend/.env`, 600, `boda:boda`) tiene la contraseña de la BD y `SESION_SECRETO`: nunca subirlo a este repo; su copia está en el repo privado.
     - HTTPS con certbot `--webroot -w /opt/boda-alejandro-sofia/acme`, cert-name `alejandro-sofia.site`. Se renueva solo.
     - **Actualizar la página**: compilar con `VITE_SITE_URL=https://alejandro-sofia.site npm run build` y reemplazar el contenido de `/opt/boda-alejandro-sofia/frontend` con `dist/` (sin `.htaccess`). No hace falta recargar nginx.
     - **Actualizar el backend**: reemplazar `backend/index.js` (y `npm ci --omit=dev` si cambian dependencias), luego `systemctl restart boda-alejandro-sofia`. Ver errores con `journalctl -u boda-alejandro-sofia -n 50`. Mismo reinicio para cambiar algo del `.env`, p. ej. `SELECCION_ASIENTOS_HABILITADA=true` en la fase 2.
6. **Fase 2 (asientos)**: al encender `SELECCION_ASIENTOS_HABILITADA`, `GET /api/mesas` muestra a cualquier familia el nombre y la familia de todos los invitados que ya tienen silla, y el `409` dice quién ocupa una silla. Es así por diseño, pero conviene confirmarlo con los novios antes de encenderla. Además solo hay 8 mesas (80 lugares) para 146 invitados.
