require('dotenv').config();
const crypto = require('crypto');
const net = require('net');
const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');

const app = express();
const port = Number(process.env.PORT) || 3000;

// Fecha límite de confirmación configurable (por defecto: 20 de diciembre de 2026 a las 23:59:59 CST)
const FECHA_LIMITE_CONFIRMACION =
  process.env.FECHA_LIMITE_CONFIRMACION || '2026-12-20T23:59:59-06:00';

// Fase 1: las familias SOLO confirman asistencia. La selección de mesas/sillas queda
// apagada hasta la fase 2 (los novios definen los lugares). Para encenderla:
// SELECCION_ASIENTOS_HABILITADA=true en backend/.env y reiniciar el servidor.
const SELECCION_ASIENTOS_HABILITADA =
  String(process.env.SELECCION_ASIENTOS_HABILITADA || '').toLowerCase() === 'true';

// CORS: por defecto abierto (desarrollo). En producción conviene limitarlo con
// CORS_ORIGIN=https://dominio-de-la-invitacion (varios separados por coma).
const origenesPermitidos = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);
app.use(cors(origenesPermitidos.length ? { origin: origenesPermitidos } : undefined));
app.use(express.json());

// Detrás de un proxy (Nginx/Plesk/Render/Railway) Express necesita esto para ver la
// IP real del visitante en el límite de intentos de login:
//   - TRUST_PROXY=loopback  -> Nginx/Plesk en el MISMO servidor (no se puede falsificar)
//   - TRUST_PROXY=1         -> un proxy delante (Render/Railway); el puerto del backend
//                              NO debe quedar expuesto directo a internet
// Sin proxy: no definirlo. 'true' se interpreta como 1 (confiar en TODOS los saltos
// permitiría falsificar la IP con X-Forwarded-For).
function interpretarTrustProxy(valor) {
  const texto = String(valor || '').trim();
  const minus = texto.toLowerCase();
  if (!texto || ['false', '0', 'no', 'off'].includes(minus)) return null;
  if (['true', 'yes', 'si', 'sí', 'on'].includes(minus)) return 1;
  if (/^\d+$/.test(texto)) return Number(texto);
  return texto; // loopback, uniquelocal, IPs o subredes separadas por coma
}
const trustProxy = interpretarTrustProxy(process.env.TRUST_PROXY);
if (trustProxy !== null) {
  try {
    app.set('trust proxy', trustProxy);
  } catch (error) {
    console.error(
      `Aviso: TRUST_PROXY="${process.env.TRUST_PROXY}" no es válido (${error.message}); se ignora.`
    );
  }
}

// Pool de conexiones a MySQL (Puerto 3307 / axel_db desde .env)
const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT) || 3307,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'axel_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

// Verificación inicial del Pool al arrancar el servidor
pool
  .getConnection()
  .then((conn) => {
    console.log(
      `¡Conectado exitosamente al Pool de MySQL (${process.env.DB_NAME || 'axel_db'} en puerto ${process.env.DB_PORT || 3307})!`
    );
    conn.release();
  })
  .catch((err) => {
    console.error('Aviso de conexión a MySQL:', err.message);
  });

/**
 * Helper: Verifica si la fecha actual ya superó la fecha límite de confirmación
 */
function esConfirmacionCerrada() {
  const limite = new Date(FECHA_LIMITE_CONFIRMACION).getTime();
  return Date.now() > limite;
}

/**
 * Helper: datos de configuración que el frontend necesita en cada respuesta
 */
function configuracionPublica() {
  return {
    fecha_limite: FECHA_LIMITE_CONFIRMACION,
    confirmacion_cerrada: esConfirmacionCerrada(),
    seleccion_asientos_habilitada: SELECCION_ASIENTOS_HABILITADA,
  };
}

/**
 * Helper: busca una familia por su código de acceso (sin distinguir mayúsculas
 * ni espacios al inicio/fin). Devuelve { id, codigo_acceso } o null.
 */
async function buscarFamiliaPorCodigo(codigo) {
  const limpio = String(codigo || '').trim();
  if (!limpio || limpio.length > 50) return null;
  const [rows] = await pool.execute(
    `SELECT id, codigo_acceso FROM familias WHERE UPPER(TRIM(codigo_acceso)) = UPPER(?) LIMIT 1`,
    [limpio]
  );
  return rows.length ? rows[0] : null;
}

// ============================================================================
// SEGURIDAD
// ----------------------------------------------------------------------------
// 1. El código de acceso de cada familia es su credencial y SOLO se usa en el
//    login (con límite de intentos fallidos por IP).
// 2. El login entrega un token de sesión firmado (HMAC-SHA256 con SESION_SECRETO)
//    que el frontend manda en "Authorization: Bearer <token>". El token no se
//    puede adivinar, así que los endpoints protegidos no necesitan el límite por
//    IP: una familia que ya entró nunca queda bloqueada por errores de otros.
// 3. El token va ligado al código vigente: si se cambia el código de una
//    familia en la base, sus sesiones abiertas dejan de servir.
// 4. Cada endpoint solo deja ver y modificar a la familia del token.
// ============================================================================

// Con un secreto conocido (el de ejemplo) o débil, cualquiera podría fabricar tokens
// y probar códigos sin límite: en ese caso el backend NO arranca.
const SESION_SECRETO_ENV = String(process.env.SESION_SECRETO || '').trim();
const EN_PRODUCCION = process.env.NODE_ENV === 'production';
if (
  SESION_SECRETO_ENV &&
  (SESION_SECRETO_ENV.length < 32 || /cambia|ejemplo|secreto|changeme|xxxx/i.test(SESION_SECRETO_ENV))
) {
  console.error(
    'ERROR: SESION_SECRETO es de ejemplo o muy corto. Genera uno con:\n' +
      "  node -e \"console.log(require('crypto').randomBytes(32).toString('hex'))\""
  );
  process.exit(1);
}
if (!SESION_SECRETO_ENV && EN_PRODUCCION) {
  console.error('ERROR: falta SESION_SECRETO en el .env de producción.');
  process.exit(1);
}
const SESION_SECRETO = SESION_SECRETO_ENV || crypto.randomBytes(32).toString('hex');
if (!SESION_SECRETO_ENV) {
  console.warn(
    'Aviso: falta SESION_SECRETO en backend/.env; se usó uno temporal y las familias ' +
      'tendrán que volver a ingresar su código cada vez que se reinicie el backend.'
  );
}

function firmaSesion(familiaId, codigoAcceso) {
  return crypto
    .createHmac('sha256', SESION_SECRETO)
    .update(`familia:${familiaId}:${String(codigoAcceso || '').trim().toUpperCase()}`)
    .digest('base64url');
}

function crearTokenSesion(familia) {
  return `${familia.id}.${firmaSesion(familia.id, familia.codigo_acceso)}`;
}

/**
 * Valida un token "id.firma". Devuelve el id de la familia o null.
 */
async function familiaIdDesdeToken(token) {
  const coincide = /^([1-9]\d{0,9})\.([A-Za-z0-9_-]{43})$/.exec(String(token || '').trim());
  if (!coincide) return null;
  const familiaId = Number(coincide[1]);
  const [rows] = await pool.execute(
    `SELECT id, codigo_acceso FROM familias WHERE id = ? LIMIT 1`,
    [familiaId]
  );
  if (!rows.length) return null;
  const esperado = Buffer.from(firmaSesion(rows[0].id, rows[0].codigo_acceso));
  const recibido = Buffer.from(coincide[2]);
  if (esperado.length !== recibido.length || !crypto.timingSafeEqual(esperado, recibido)) {
    return null;
  }
  return rows[0].id;
}

// Límite de intentos fallidos de login por IP (en memoria): evita que alguien
// pruebe códigos al azar. 10 intentos fallidos cada 15 minutos.
const VENTANA_INTENTOS_MS = 15 * 60 * 1000;
const MAX_INTENTOS_FALLIDOS = 10;
const intentosFallidos = new Map(); // clave -> { cuenta, desde }

/**
 * Clave del límite de intentos: la IP del visitante. Las IPv6 se agrupan por su
 * prefijo /64 (lo que normalmente tiene un solo hogar o teléfono), para que no se
 * pueda esquivar el límite cambiando de dirección dentro de la misma red.
 */
function claveLimite(req) {
  let ip = String(req.ip || req.socket?.remoteAddress || 'desconocida');
  if (ip.toLowerCase().startsWith('::ffff:') && net.isIPv4(ip.slice(7))) ip = ip.slice(7);
  ip = ip.split('%')[0];
  if (!net.isIPv6(ip)) return ip;
  const [izquierda, derecha] = ip.toLowerCase().split('::');
  const izq = izquierda ? izquierda.split(':') : [];
  const der = derecha ? derecha.split(':') : [];
  const relleno =
    derecha !== undefined ? Array(Math.max(0, 8 - izq.length - der.length)).fill('0') : [];
  const grupos = [...izq, ...relleno, ...der];
  return `${grupos
    .slice(0, 4)
    .map((g) => g.replace(/^0+(?=.)/, '') || '0')
    .join(':')}::/64`;
}

function limpiarIntentosVencidos() {
  const ahora = Date.now();
  for (const [clave, registro] of intentosFallidos) {
    if (ahora - registro.desde > VENTANA_INTENTOS_MS) intentosFallidos.delete(clave);
  }
}

/**
 * Aparta un intento ANTES de consultar la base (de forma síncrona), para que una
 * ráfaga de peticiones simultáneas no pueda probar más de MAX_INTENTOS_FALLIDOS
 * códigos. Devuelve false si la IP ya está bloqueada.
 */
function reservarIntento(clave) {
  const ahora = Date.now();
  const registro = intentosFallidos.get(clave);
  if (!registro || ahora - registro.desde > VENTANA_INTENTOS_MS) {
    if (intentosFallidos.size >= 50000) limpiarIntentosVencidos();
    intentosFallidos.set(clave, { cuenta: 1, desde: ahora });
    return true;
  }
  if (registro.cuenta >= MAX_INTENTOS_FALLIDOS) return false;
  registro.cuenta += 1;
  return true;
}

/** Devuelve el intento apartado cuando el código resultó correcto (o falló la base). */
function devolverIntento(clave) {
  const registro = intentosFallidos.get(clave);
  if (!registro) return;
  registro.cuenta -= 1;
  if (registro.cuenta <= 0) intentosFallidos.delete(clave);
}

// Limpieza periódica para que el mapa no crezca sin límite
setInterval(limpiarIntentosVencidos, VENTANA_INTENTOS_MS).unref();

/**
 * Middleware: exige "Authorization: Bearer <token de sesión>" válido y deja la
 * familia autenticada en req.familiaId.
 */
async function requiereFamilia(req, res, next) {
  const autorizacion = String(req.get('authorization') || '');
  const token = autorizacion.toLowerCase().startsWith('bearer ')
    ? autorizacion.slice(7).trim()
    : '';

  try {
    const familiaId = await familiaIdDesdeToken(token);
    if (!familiaId) {
      return res.status(401).json({
        mensaje: 'Tu sesión expiró. Vuelve a ingresar el código de tu invitación.',
      });
    }
    req.familiaId = familiaId;
    return next();
  } catch (error) {
    console.error('Error al validar la sesión:', error);
    return res.status(500).json({ mensaje: 'Error interno al validar tu sesión.' });
  }
}

/**
 * Middleware: bloquea los endpoints de mesas/sillas mientras la fase de
 * asientos no esté habilitada.
 */
function requiereSeleccionAsientos(req, res, next) {
  if (!SELECCION_ASIENTOS_HABILITADA) {
    return res.status(403).json({
      mensaje: 'La selección de lugares todavía no está disponible.',
    });
  }
  return next();
}

/**
 * Helper: Obtiene los datos completos de una familia y sus integrantes ordenados
 */
async function obtenerFamiliaConInvitados(familiaId, executor = pool) {
  const [familias] = await executor.execute(
    `SELECT id, nombre_familia, codigo_acceso, notas, created_at
     FROM familias
     WHERE id = ?`,
    [familiaId]
  );

  if (familias.length === 0) {
    return null;
  }

  const familia = familias[0];

  const [invitados] = await executor.execute(
    `SELECT 
        i.id,
        i.familia_id,
        i.nombre_completo,
        i.asistira,
        i.mesa_id,
        i.numero_silla,
        i.updated_at,
        m.numero_mesa,
        m.nombre_mesa
     FROM invitados i
     LEFT JOIN mesas m ON i.mesa_id = m.id
     WHERE i.familia_id = ?
     ORDER BY i.id ASC`,
    [familia.id]
  );

  return {
    ...familia,
    invitados,
  };
}

// ============================================================================
// ENDPOINT DE SALUD / CONFIGURACIÓN
// ============================================================================
app.get('/api/test', (req, res) => {
  res.json({
    mensaje: 'El backend de la boda está funcionando correctamente',
    ...configuracionPublica(),
  });
});

// ============================================================================
// 1. POST /api/auth/login (y alias /api/login-familia)
// Recibe la contraseña/código de la familia, valida y devuelve los datos
// de la familia junto con la lista de todos sus integrantes (invitados).
// ============================================================================
const loginFamiliaHandler = async (req, res) => {
  const body = req.body || {};
  const codigoRaw =
    body.codigo_acceso ??
    body.password ??
    body.clave ??
    body.codigo ??
    '';

  const codigo = typeof codigoRaw === 'string' ? codigoRaw.trim() : '';

  if (!codigo) {
    return res.status(400).json({
      mensaje: 'Por favor ingresa el código de acceso de tu invitación.',
    });
  }

  // El intento se aparta antes de consultar la base (ver reservarIntento)
  const clave = claveLimite(req);
  if (!reservarIntento(clave)) {
    return res.status(429).json({
      mensaje: 'Demasiados intentos. Espera unos minutos e intenta de nuevo.',
    });
  }

  let intentoDevuelto = false;
  try {
    const encontrada = await buscarFamiliaPorCodigo(codigo);

    if (!encontrada) {
      // El intento apartado se queda contado como fallido
      intentoDevuelto = true;
      return res.status(401).json({
        mensaje:
          'Código de invitación no encontrado. Verifica tu clave e intenta nuevamente.',
      });
    }

    devolverIntento(clave);
    intentoDevuelto = true;
    const familiaCompleta = await obtenerFamiliaConInvitados(encontrada.id);

    return res.status(200).json({
      mensaje: 'Acceso correcto',
      ...configuracionPublica(),
      token: crearTokenSesion(encontrada),
      familia: familiaCompleta,
    });
  } catch (error) {
    // Si falló la base no fue culpa del visitante: no cuenta como intento fallido
    if (!intentoDevuelto) devolverIntento(clave);
    console.error('Error en POST /api/auth/login:', error);
    return res.status(500).json({
      mensaje:
        'Error interno del servidor al verificar el código de invitación.',
    });
  }
};

app.post('/api/auth/login', loginFamiliaHandler);
app.post('/api/login-familia', loginFamiliaHandler);

// ============================================================================
// 2. GET /api/familia/actual  (y GET /api/familia/:id por compatibilidad)
// Devuelve la información actualizada de la familia autenticada (token de
// sesión en "Authorization: Bearer"). Nunca devuelve datos de otra familia.
// ============================================================================
async function responderFamiliaAutenticada(req, res) {
  try {
    const familiaCompleta = await obtenerFamiliaConInvitados(req.familiaId);

    if (!familiaCompleta) {
      return res.status(404).json({ mensaje: 'Familia no encontrada.' });
    }

    return res.status(200).json({
      ...configuracionPublica(),
      familia: familiaCompleta,
    });
  } catch (error) {
    console.error('Error en GET /api/familia:', error);
    return res.status(500).json({
      mensaje: 'Error interno al obtener la información de la familia.',
    });
  }
}

app.get('/api/familia/actual', requiereFamilia, responderFamiliaAutenticada);

app.get('/api/familia/:id', requiereFamilia, (req, res) => {
  const familiaId = Number(req.params.id);
  if (!Number.isInteger(familiaId) || familiaId <= 0) {
    return res.status(400).json({ mensaje: 'ID de familia inválido.' });
  }
  // Solo se permite consultar la propia familia
  if (familiaId !== req.familiaId) {
    return res.status(404).json({ mensaje: 'Familia no encontrada.' });
  }
  return responderFamiliaAutenticada(req, res);
});

// ============================================================================
// 3. PATCH /api/invitados/:id/asistencia
// Permite confirmar o declinar la asistencia individual de un familiar.
// Verifica que la fecha actual sea menor a la fecha límite; si el invitado
// declina, limpia automáticamente su mesa_id y numero_silla.
// ============================================================================
app.patch('/api/invitados/:id/asistencia', requiereFamilia, async (req, res) => {
  const invitadoId = Number(req.params.id);

  if (!Number.isInteger(invitadoId) || invitadoId <= 0) {
    return res.status(400).json({ mensaje: 'ID de invitado inválido.' });
  }

  if (esConfirmacionCerrada()) {
    return res.status(403).json({
      mensaje:
        'La fecha límite de confirmación ha vencido. Ya no es posible realizar modificaciones.',
    });
  }

  const valorEntrada = (req.body || {}).asistira;
  let nuevoEstado = null;

  if (valorEntrada === true || valorEntrada === 'confirmado') {
    nuevoEstado = 'confirmado';
  } else if (valorEntrada === false || valorEntrada === 'declinado') {
    nuevoEstado = 'declinado';
  } else if (valorEntrada === 'pendiente') {
    nuevoEstado = 'pendiente';
  }

  if (!nuevoEstado) {
    return res.status(400).json({
      mensaje:
        "Estado de asistencia inválido. Valores permitidos: 'confirmado', 'declinado' o 'pendiente'.",
    });
  }

  try {
    // Solo integrantes de la familia autenticada (si no, se responde 404 igual
    // que si no existiera, para no revelar ids de otras familias)
    const [existe] = await pool.execute(
      `SELECT id, familia_id, nombre_completo, asistira, mesa_id, numero_silla
       FROM invitados
       WHERE id = ? AND familia_id = ?`,
      [invitadoId, req.familiaId]
    );

    if (existe.length === 0) {
      return res.status(404).json({ mensaje: 'Invitado no encontrado.' });
    }

    // Regla de negocio: Si cambia a 'declinado' (o 'pendiente'), liberamos mesa_id y numero_silla
    if (nuevoEstado === 'confirmado') {
      await pool.execute(
        `UPDATE invitados SET asistira = 'confirmado' WHERE id = ? AND familia_id = ?`,
        [invitadoId, req.familiaId]
      );
    } else {
      await pool.execute(
        `UPDATE invitados
         SET asistira = ?, mesa_id = NULL, numero_silla = NULL
         WHERE id = ? AND familia_id = ?`,
        [nuevoEstado, invitadoId, req.familiaId]
      );
    }

    const [actualizado] = await pool.execute(
      `SELECT 
          i.id,
          i.familia_id,
          i.nombre_completo,
          i.asistira,
          i.mesa_id,
          i.numero_silla,
          i.updated_at,
          m.numero_mesa,
          m.nombre_mesa
       FROM invitados i
       LEFT JOIN mesas m ON i.mesa_id = m.id
       WHERE i.id = ?`,
      [invitadoId]
    );

    return res.status(200).json({
      mensaje:
        nuevoEstado === 'confirmado'
          ? `Asistencia confirmada para ${actualizado[0].nombre_completo}.`
          : nuevoEstado === 'declinado'
            ? SELECCION_ASIENTOS_HABILITADA
              ? `Se registró que ${actualizado[0].nombre_completo} no asistirá y se liberó su asiento.`
              : `Se registró que ${actualizado[0].nombre_completo} no asistirá.`
            : `Estado actualizado a pendiente.`,
      invitado: actualizado[0],
    });
  } catch (error) {
    console.error('Error en PATCH /api/invitados/:id/asistencia:', error);
    return res.status(500).json({
      mensaje: 'Error interno al actualizar la asistencia del invitado.',
    });
  }
});

// ============================================================================
// 4. GET /api/mesas
// Devuelve todas las mesas con el estado de sus 10 sillas (indicando qué sillas
// están libres y cuáles están ocupadas, incluyendo el nombre del invitado y su
// familia para mostrarlo en el diagrama radial).
// ============================================================================
app.get('/api/mesas', requiereSeleccionAsientos, requiereFamilia, async (req, res) => {
  try {
    const [mesasRows] = await pool.execute(
      `SELECT id, numero_mesa, nombre_mesa, capacidad
       FROM mesas
       ORDER BY numero_mesa ASC`
    );

    const [ocupantesRows] = await pool.execute(
      `SELECT 
          i.id AS invitado_id,
          i.nombre_completo,
          i.familia_id,
          i.mesa_id,
          i.numero_silla,
          f.nombre_familia
       FROM invitados i
       INNER JOIN familias f ON i.familia_id = f.id
       WHERE i.mesa_id IS NOT NULL
         AND i.numero_silla IS NOT NULL
         AND i.asistira = 'confirmado'`
    );

    // Agrupamos ocupantes por mesa_id y numero_silla para acceso O(1)
    const mapaOcupantes = new Map();
    for (const oc of ocupantesRows) {
      mapaOcupantes.set(`${oc.mesa_id}-${oc.numero_silla}`, {
        id: oc.invitado_id,
        nombre_completo: oc.nombre_completo,
        familia_id: oc.familia_id,
        nombre_familia: oc.nombre_familia,
      });
    }

    const mesas = mesasRows.map((m) => {
      const capacidad = Number(m.capacidad) || 10;
      const sillas = [];
      let lugaresOcupados = 0;

      for (let numSilla = 1; numSilla <= capacidad; numSilla++) {
        const ocupante = mapaOcupantes.get(`${m.id}-${numSilla}`) || null;
        if (ocupante) {
          lugaresOcupados++;
        }
        sillas.push({
          numero_silla: numSilla,
          ocupada: Boolean(ocupante),
          invitado: ocupante,
        });
      }

      return {
        id: m.id,
        numero_mesa: m.numero_mesa,
        nombre_mesa: m.nombre_mesa || `Mesa ${m.numero_mesa}`,
        capacidad,
        lugares_ocupados: lugaresOcupados,
        lugares_libres: Math.max(0, capacidad - lugaresOcupados),
        sillas,
      };
    });

    return res.status(200).json({
      mesas,
      total_mesas: mesas.length,
    });
  } catch (error) {
    console.error('Error en GET /api/mesas:', error);
    return res.status(500).json({
      mensaje: 'Error interno al consultar la disponibilidad de las mesas.',
    });
  }
});

// ============================================================================
// 5. POST /api/invitados/:id/asiento
// Asigna o cambia la mesa_id y numero_silla (1-10) de un familiar, validando
// que esté confirmado como "Asistirá", que la fecha límite no haya vencido y
// que la silla no esté ocupada por alguien más.
// ============================================================================
app.post('/api/invitados/:id/asiento', requiereSeleccionAsientos, requiereFamilia, async (req, res) => {
  const invitadoId = Number(req.params.id);

  if (!Number.isInteger(invitadoId) || invitadoId <= 0) {
    return res.status(400).json({ mensaje: 'ID de invitado inválido.' });
  }

  if (esConfirmacionCerrada()) {
    return res.status(403).json({
      mensaje:
        'La fecha límite de confirmación ha vencido. Ya no es posible modificar los asientos.',
    });
  }

  const { mesa_id, numero_silla } = req.body || {};

  // Permitimos liberar asiento si se envía explícitamente null en ambos campos
  const liberarAsiento = mesa_id === null && numero_silla === null;

  const mesaIdNum = liberarAsiento ? null : Number(mesa_id);
  const sillaNum = liberarAsiento ? null : Number(numero_silla);

  if (!liberarAsiento) {
    if (
      !Number.isInteger(mesaIdNum) ||
      mesaIdNum <= 0 ||
      !Number.isInteger(sillaNum) ||
      sillaNum < 1 ||
      sillaNum > 10
    ) {
      return res.status(400).json({
        mensaje:
          'Debes indicar una mesa válida y un número de silla entre 1 y 10.',
      });
    }
  }

  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    // 1. Verificar que el invitado exista y esté confirmado
    const [invitados] = await conn.execute(
      `SELECT id, familia_id, nombre_completo, asistira, mesa_id, numero_silla
       FROM invitados
       WHERE id = ? AND familia_id = ?
       FOR UPDATE`,
      [invitadoId, req.familiaId]
    );

    if (invitados.length === 0) {
      await conn.rollback();
      return res.status(404).json({ mensaje: 'Invitado no encontrado.' });
    }

    const invitado = invitados[0];

    if (invitado.asistira !== 'confirmado') {
      await conn.rollback();
      return res.status(400).json({
        mensaje: `Para asignar una silla, primero debes confirmar la asistencia ("Asistiré") de ${invitado.nombre_completo}.`,
      });
    }

    if (liberarAsiento) {
      await conn.execute(
        `UPDATE invitados SET mesa_id = NULL, numero_silla = NULL WHERE id = ?`,
        [invitadoId]
      );
    } else {
      // 2. Verificar que la mesa exista y validar su capacidad
      const [mesas] = await conn.execute(
        `SELECT id, numero_mesa, nombre_mesa, capacidad FROM mesas WHERE id = ?`,
        [mesaIdNum]
      );

      if (mesas.length === 0) {
        await conn.rollback();
        return res
          .status(404)
          .json({ mensaje: 'La mesa seleccionada no existe.' });
      }

      const mesa = mesas[0];
      if (sillaNum > mesa.capacidad) {
        await conn.rollback();
        return res.status(400).json({
          mensaje: `La ${mesa.nombre_mesa || `Mesa ${mesa.numero_mesa}`} solo cuenta con ${mesa.capacidad} sillas.`,
        });
      }

      // 3. Verificar que la silla no esté ocupada por otro invitado
      const [ocupante] = await conn.execute(
        `SELECT id, nombre_completo
         FROM invitados
         WHERE mesa_id = ? AND numero_silla = ? AND id <> ?
         FOR UPDATE`,
        [mesaIdNum, sillaNum, invitadoId]
      );

      if (ocupante.length > 0) {
        await conn.rollback();
        return res.status(409).json({
          mensaje: `La Silla ${sillaNum} de esta mesa ya está ocupada por ${ocupante[0].nombre_completo}. Por favor elige otra silla.`,
        });
      }

      // 4. Asignar o actualizar el asiento
      await conn.execute(
        `UPDATE invitados SET mesa_id = ?, numero_silla = ? WHERE id = ?`,
        [mesaIdNum, sillaNum, invitadoId]
      );
    }

    await conn.commit();

    const [actualizado] = await conn.execute(
      `SELECT 
          i.id,
          i.familia_id,
          i.nombre_completo,
          i.asistira,
          i.mesa_id,
          i.numero_silla,
          i.updated_at,
          m.numero_mesa,
          m.nombre_mesa
       FROM invitados i
       LEFT JOIN mesas m ON i.mesa_id = m.id
       WHERE i.id = ?`,
      [invitadoId]
    );

    return res.status(200).json({
      mensaje: liberarAsiento
        ? `Se liberó el asiento de ${actualizado[0].nombre_completo}.`
        : `${actualizado[0].nombre_completo} asignado(a) a ${actualizado[0].nombre_mesa || `Mesa ${actualizado[0].numero_mesa}`}, Silla ${actualizado[0].numero_silla}.`,
      invitado: actualizado[0],
    });
  } catch (error) {
    await conn.rollback();

    if (error && error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        mensaje:
          'Esta silla acaba de ser ocupada por otro invitado. Por favor selecciona otro lugar.',
      });
    }

    console.error('Error en POST /api/invitados/:id/asiento:', error);
    return res.status(500).json({
      mensaje: 'Error interno al asignar el asiento del invitado.',
    });
  } finally {
    conn.release();
  }
});

// Errores no controlados (JSON mal formado, cuerpo vacío, base caída...): se
// responde JSON sin stack trace ni rutas internas del servidor.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const estado = Number(err?.status || err?.statusCode) || 500;
  if (estado >= 500) console.error('Error no controlado:', err);
  return res.status(estado >= 400 && estado < 600 ? estado : 500).json({
    mensaje: estado < 500 ? 'Solicitud inválida.' : 'Error interno del servidor.',
  });
});

// HOST=127.0.0.1 cuando Nginx/Plesk esté en el mismo servidor, para que el puerto
// del backend no quede expuesto directo a internet. Sin HOST escucha en todas las
// interfaces (desarrollo).
const HOST = String(process.env.HOST || '').trim();
const alEscuchar = (error) => {
  // Express 5 pasa aquí los errores de escucha (puerto ocupado, HOST inválido)
  if (error) {
    console.error(`No se pudo escuchar en ${HOST || '*'}:${port} (${error.code || error.message})`);
    process.exit(1);
  }
  console.log(`Servidor de Boda corriendo en http://${HOST || 'localhost'}:${port}`);
};
if (HOST) {
  app.listen(port, HOST, alEscuchar);
} else {
  app.listen(port, alEscuchar);
}
