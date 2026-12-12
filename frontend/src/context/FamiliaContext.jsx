import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';

// En producción, si no se define VITE_API_URL, se usa /api del mismo dominio
// (backend detrás del mismo Nginx/Plesk). En desarrollo, el backend local.
const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? 'http://localhost:3000/api' : '/api');
const STORAGE_KEY = 'boda_editorial_familia_sesion_v1';
const STORAGE_KEY_TOKEN = 'boda_editorial_familia_token_v1';

// Fecha límite por defecto: 20 de diciembre de 2026 a las 23:59:59 CST
// (el backend manda la real en FECHA_LIMITE_CONFIRMACION; si se cambia allá,
// conviene actualizarla también aquí para que no parpadee al cargar)
export const FECHA_LIMITE_DEFAULT = '2026-12-20T23:59:59-06:00';

const AVISO_SESION_EXPIRADA =
  'Tu sesión expiró. Vuelve a ingresar el código de tu invitación.';

const FamiliaContext = createContext(null);

// Una sesión guardada solo sirve si trae su token (las de versiones anteriores
// no lo tienen y se descartan: la familia vuelve a ingresar su código)
function leerSesionGuardada() {
  try {
    const token = localStorage.getItem(STORAGE_KEY_TOKEN) || '';
    const guardado = localStorage.getItem(STORAGE_KEY);
    const familia = guardado ? JSON.parse(guardado) : null;
    if (token && familia?.id) return { familia, token };
  } catch {
    // Ignorar errores de almacenamiento
  }
  return { familia: null, token: '' };
}

async function leerJson(resp) {
  try {
    return await resp.json();
  } catch {
    return {};
  }
}

export function FamiliaProvider({ children }) {
  const [sesionInicial] = useState(leerSesionGuardada);
  const [familia, setFamilia] = useState(sesionInicial.familia);

  const [fechaLimite, setFechaLimite] = useState(FECHA_LIMITE_DEFAULT);
  const [confirmacionCerradaServer, setConfirmacionCerradaServer] = useState(false);
  // Fase 1: apagado. El backend indica si ya se pueden elegir lugares (fase 2).
  const [seleccionAsientosHabilitada, setSeleccionAsientosHabilitada] = useState(false);
  const [mesas, setMesas] = useState([]);
  const [cargandoMesas, setCargandoMesas] = useState(false);
  const [cargandoAccion, setCargandoAccion] = useState(false);
  // Mensaje para la pantalla de acceso cuando la sesión se cerró sola
  const [avisoSesion, setAvisoSesion] = useState(null);

  // Token de sesión que entrega el login: se manda en cada petición
  // ("Authorization: Bearer") para que el backend solo muestre/modifique a esa familia.
  const tokenRef = useRef(sesionInicial.token);

  const encabezadosAuth = (extra = {}, token = tokenRef.current) => ({
    ...extra,
    Authorization: `Bearer ${token}`,
  });

  // Una respuesta lenta de una sesión que ya se cerró (o cambió de familia) se ignora
  const sigueSiendoLaSesion = (token) => Boolean(token) && tokenRef.current === token;

  const aplicarConfiguracion = (data) => {
    if (!data) return;
    if (data.fecha_limite) setFechaLimite(data.fecha_limite);
    if (typeof data.confirmacion_cerrada === 'boolean') {
      setConfirmacionCerradaServer(data.confirmacion_cerrada);
    }
    if (typeof data.seleccion_asientos_habilitada === 'boolean') {
      setSeleccionAsientosHabilitada(data.seleccion_asientos_habilitada);
    }
  };

  // La sesión dejó de ser válida (código cambiado, backend con otro secreto...):
  // se cierra y se avisa en la pantalla de acceso.
  const expirarSesion = useCallback((mensaje) => {
    tokenRef.current = '';
    setFamilia(null);
    setMesas([]);
    setAvisoSesion(mensaje || AVISO_SESION_EXPIRADA);
  }, []);

  const limpiarAvisoSesion = useCallback(() => setAvisoSesion(null), []);

  // Persistir sesión familiar (datos + token) en localStorage
  useEffect(() => {
    try {
      if (familia && tokenRef.current) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(familia));
        localStorage.setItem(STORAGE_KEY_TOKEN, tokenRef.current);
      } else {
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(STORAGE_KEY_TOKEN);
      }
    } catch {
      // Ignorar errores de almacenamiento
    }
  }, [familia]);

  // Obtener todas las mesas y el estado de sus 10 sillas (solo en la fase de asientos)
  const cargarMesas = useCallback(async (forzar = false) => {
    // (forzar === true y no solo "truthy": los onClick pasan el evento como argumento)
    if (forzar !== true && !seleccionAsientosHabilitada) return;
    const token = tokenRef.current;
    if (!token) return;
    setCargandoMesas(true);
    try {
      const resp = await fetch(`${API_BASE_URL}/mesas`, { headers: encabezadosAuth({}, token) });
      if (!sigueSiendoLaSesion(token)) return;
      if (resp.ok) {
        const data = await resp.json();
        setMesas(data.mesas || []);
      } else if (resp.status === 401) {
        const data = await leerJson(resp);
        expirarSesion(data.mensaje);
      }
    } catch (error) {
      console.error('Error al cargar mesas:', error);
    } finally {
      setCargandoMesas(false);
    }
  }, [seleccionAsientosHabilitada, expirarSesion]);

  // Sincronizar datos actualizados de la familia autenticada (GET /api/familia/actual)
  const recargarFamilia = useCallback(async () => {
    const token = tokenRef.current;
    if (!token) return null;

    try {
      const resp = await fetch(`${API_BASE_URL}/familia/actual`, {
        headers: encabezadosAuth({}, token),
      });
      if (!sigueSiendoLaSesion(token)) return null;
      if (resp.ok) {
        const data = await resp.json();
        setFamilia(data.familia);
        aplicarConfiguracion(data);
        return data.familia;
      } else if (resp.status === 401 || resp.status === 404) {
        const data = await leerJson(resp);
        expirarSesion(resp.status === 401 ? data.mensaje : null);
      }
    } catch (error) {
      console.error('Error al recargar datos de la familia:', error);
    }
    return null;
  }, [expirarSesion]);

  // Al iniciar la app: configuración pública (fecha límite y fase de asientos) y,
  // si hay sesión previa, los datos actualizados de la familia
  useEffect(() => {
    fetch(`${API_BASE_URL}/test`)
      .then((resp) => (resp.ok ? resp.json() : null))
      .then(aplicarConfiguracion)
      .catch(() => {});
    if (familia?.id) {
      recargarFamilia();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cuando la fase de asientos esté habilitada, cargamos las mesas
  useEffect(() => {
    if (seleccionAsientosHabilitada && familia?.id) {
      cargarMesas(true);
    }
  }, [seleccionAsientosHabilitada, familia?.id, cargarMesas]);

  // POST /api/auth/login
  const iniciarSesion = async (codigoAcceso) => {
    setCargandoAccion(true);
    try {
      const resp = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ codigo_acceso: codigoAcceso }),
      });

      const data = await leerJson(resp);

      if (!resp.ok) {
        return {
          ok: false,
          mensaje: data.mensaje || 'Código de invitación inválido.',
        };
      }

      if (!data.token || !data.familia) {
        // Backend de una versión anterior (sin sesiones): hay que reiniciarlo
        return {
          ok: false,
          mensaje: 'No se pudo iniciar la sesión. Intenta de nuevo en unos minutos.',
        };
      }

      // El token queda disponible de inmediato para las siguientes peticiones
      tokenRef.current = data.token;
      setAvisoSesion(null);
      setFamilia(data.familia);
      aplicarConfiguracion(data);

      return {
        ok: true,
        familia: data.familia,
        mensaje: data.mensaje,
      };
    } catch (error) {
      console.error('Error en login familiar:', error);
      return {
        ok: false,
        mensaje:
          'No se pudo conectar con el servidor. Revisa tu conexión e intenta de nuevo en unos minutos.',
      };
    } finally {
      setCargandoAccion(false);
    }
  };

  // PATCH /api/invitados/:id/asistencia
  const actualizarAsistencia = async (invitadoId, asistira) => {
    setCargandoAccion(true);
    const token = tokenRef.current;
    try {
      const resp = await fetch(`${API_BASE_URL}/invitados/${invitadoId}/asistencia`, {
        method: 'PATCH',
        headers: encabezadosAuth({ 'Content-Type': 'application/json' }, token),
        body: JSON.stringify({ asistira }),
      });

      const data = await leerJson(resp);

      if (!sigueSiendoLaSesion(token)) {
        return { ok: false, mensaje: 'La sesión cambió. Vuelve a intentarlo.' };
      }

      if (resp.status === 401) {
        expirarSesion(data.mensaje);
      }

      if (!resp.ok) {
        return {
          ok: false,
          mensaje: data.mensaje || 'No se pudo actualizar la asistencia.',
        };
      }

      // Actualizamos el integrante en el estado local de inmediato y recargamos mesas
      setFamilia((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          invitados: prev.invitados.map((inv) =>
            inv.id === invitadoId ? data.invitado : inv
          ),
        };
      });

      await cargarMesas();

      return {
        ok: true,
        invitado: data.invitado,
        mensaje: data.mensaje,
      };
    } catch (error) {
      console.error('Error al actualizar asistencia:', error);
      return {
        ok: false,
        mensaje: 'Error de conexión al guardar la confirmación.',
      };
    } finally {
      setCargandoAccion(false);
    }
  };

  // POST /api/invitados/:id/asiento
  const asignarAsiento = async (invitadoId, mesaId, numeroSilla) => {
    setCargandoAccion(true);
    const token = tokenRef.current;
    try {
      const resp = await fetch(`${API_BASE_URL}/invitados/${invitadoId}/asiento`, {
        method: 'POST',
        headers: encabezadosAuth({ 'Content-Type': 'application/json' }, token),
        body: JSON.stringify({
          mesa_id: mesaId,
          numero_silla: numeroSilla,
        }),
      });

      const data = await leerJson(resp);

      if (!sigueSiendoLaSesion(token)) {
        return { ok: false, mensaje: 'La sesión cambió. Vuelve a intentarlo.' };
      }

      if (resp.status === 401) {
        expirarSesion(data.mensaje);
      }

      if (!resp.ok) {
        return {
          ok: false,
          mensaje: data.mensaje || 'No se pudo asignar la silla.',
        };
      }

      setFamilia((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          invitados: prev.invitados.map((inv) =>
            inv.id === invitadoId ? data.invitado : inv
          ),
        };
      });

      await cargarMesas();

      return {
        ok: true,
        invitado: data.invitado,
        mensaje: data.mensaje,
      };
    } catch (error) {
      console.error('Error al asignar asiento:', error);
      return {
        ok: false,
        mensaje: 'Error de conexión al asignar la silla.',
      };
    } finally {
      setCargandoAccion(false);
    }
  };

  const cerrarSesion = () => {
    tokenRef.current = '';
    setAvisoSesion(null);
    setFamilia(null);
    setMesas([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(STORAGE_KEY_TOKEN);
    } catch {
      // Ignorar errores de almacenamiento
    }
  };

  return (
    <FamiliaContext.Provider
      value={{
        familia,
        fechaLimite,
        confirmacionCerradaServer,
        seleccionAsientosHabilitada,
        mesas: seleccionAsientosHabilitada ? mesas : [],
        cargandoMesas,
        cargandoAccion,
        avisoSesion,
        limpiarAvisoSesion,
        iniciarSesion,
        recargarFamilia,
        cargarMesas,
        actualizarAsistencia,
        asignarAsiento,
        cerrarSesion,
      }}
    >
      {children}
    </FamiliaContext.Provider>
  );
}

export function useFamilia() {
  const context = useContext(FamiliaContext);
  if (!context) {
    throw new Error('useFamilia debe usarse dentro de un FamiliaProvider');
  }
  return context;
}
