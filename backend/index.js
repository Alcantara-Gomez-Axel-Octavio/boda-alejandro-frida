require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');

const app = express();
const port = Number(process.env.PORT) || 3000;

// Fecha límite de confirmación configurable (por defecto: 10 de enero de 2027 a las 23:59:59 CST)
const FECHA_LIMITE_CONFIRMACION =
  process.env.FECHA_LIMITE_CONFIRMACION || '2027-01-10T23:59:59-06:00';

app.use(cors());
app.use(express.json());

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
    fecha_limite: FECHA_LIMITE_CONFIRMACION,
    confirmacion_cerrada: esConfirmacionCerrada(),
  });
});

// ============================================================================
// 1. POST /api/auth/login (y alias /api/login-familia)
// Recibe la contraseña/código de la familia, valida y devuelve los datos
// de la familia junto con la lista de todos sus integrantes (invitados).
// ============================================================================
const loginFamiliaHandler = async (req, res) => {
  const codigoRaw =
    req.body.codigo_acceso ??
    req.body.password ??
    req.body.clave ??
    req.body.codigo ??
    '';

  const codigo = String(codigoRaw).trim();

  if (!codigo) {
    return res.status(400).json({
      mensaje: 'Por favor ingresa el código de acceso de tu invitación.',
    });
  }

  try {
    const [rows] = await pool.execute(
      `SELECT id FROM familias WHERE UPPER(TRIM(codigo_acceso)) = UPPER(?) LIMIT 1`,
      [codigo]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        mensaje:
          'Código de invitación no encontrado. Verifica tu clave e intenta nuevamente.',
      });
    }

    const familiaCompleta = await obtenerFamiliaConInvitados(rows[0].id);

    return res.status(200).json({
      mensaje: 'Acceso correcto',
      fecha_limite: FECHA_LIMITE_CONFIRMACION,
      confirmacion_cerrada: esConfirmacionCerrada(),
      familia: familiaCompleta,
    });
  } catch (error) {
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
// 2. GET /api/familia/:id
// Devuelve la información actualizada de la familia y sus integrantes.
// ============================================================================
app.get('/api/familia/:id', async (req, res) => {
  const familiaId = Number(req.params.id);

  if (!Number.isInteger(familiaId) || familiaId <= 0) {
    return res.status(400).json({ mensaje: 'ID de familia inválido.' });
  }

  try {
    const familiaCompleta = await obtenerFamiliaConInvitados(familiaId);

    if (!familiaCompleta) {
      return res.status(404).json({ mensaje: 'Familia no encontrada.' });
    }

    return res.status(200).json({
      fecha_limite: FECHA_LIMITE_CONFIRMACION,
      confirmacion_cerrada: esConfirmacionCerrada(),
      familia: familiaCompleta,
    });
  } catch (error) {
    console.error('Error en GET /api/familia/:id:', error);
    return res.status(500).json({
      mensaje: 'Error interno al obtener la información de la familia.',
    });
  }
});

// ============================================================================
// 3. PATCH /api/invitados/:id/asistencia
// Permite confirmar o declinar la asistencia individual de un familiar.
// Verifica que la fecha actual sea menor a la fecha límite; si el invitado
// declina, limpia automáticamente su mesa_id y numero_silla.
// ============================================================================
app.patch('/api/invitados/:id/asistencia', async (req, res) => {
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

  const valorEntrada = req.body.asistira;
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
    const [existe] = await pool.execute(
      `SELECT id, familia_id, nombre_completo, asistira, mesa_id, numero_silla
       FROM invitados
       WHERE id = ?`,
      [invitadoId]
    );

    if (existe.length === 0) {
      return res.status(404).json({ mensaje: 'Invitado no encontrado.' });
    }

    // Regla de negocio: Si cambia a 'declinado' (o 'pendiente'), liberamos mesa_id y numero_silla
    if (nuevoEstado === 'confirmado') {
      await pool.execute(
        `UPDATE invitados SET asistira = 'confirmado' WHERE id = ?`,
        [invitadoId]
      );
    } else {
      await pool.execute(
        `UPDATE invitados
         SET asistira = ?, mesa_id = NULL, numero_silla = NULL
         WHERE id = ?`,
        [nuevoEstado, invitadoId]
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
            ? `Se registró que ${actualizado[0].nombre_completo} no asistirá y se liberó su asiento.`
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
app.get('/api/mesas', async (req, res) => {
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
app.post('/api/invitados/:id/asiento', async (req, res) => {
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

  const { mesa_id, numero_silla } = req.body;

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
       WHERE id = ?
       FOR UPDATE`,
      [invitadoId]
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

app.listen(port, () => {
  console.log(`Servidor de Boda corriendo en http://localhost:${port}`);
});
