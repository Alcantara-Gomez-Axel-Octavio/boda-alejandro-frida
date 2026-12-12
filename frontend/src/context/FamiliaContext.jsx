import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
const STORAGE_KEY = 'boda_editorial_familia_sesion_v1';

// Fecha límite por defecto: 10 de enero de 2027 a las 23:59:59 CST
export const FECHA_LIMITE_DEFAULT = '2027-01-10T23:59:59-06:00';

const FamiliaContext = createContext(null);

export function FamiliaProvider({ children }) {
  const [familia, setFamilia] = useState(() => {
    try {
      const guardado = localStorage.getItem(STORAGE_KEY);
      return guardado ? JSON.parse(guardado) : null;
    } catch {
      return null;
    }
  });

  const [fechaLimite, setFechaLimite] = useState(FECHA_LIMITE_DEFAULT);
  const [confirmacionCerradaServer, setConfirmacionCerradaServer] = useState(false);
  const [mesas, setMesas] = useState([]);
  const [cargandoMesas, setCargandoMesas] = useState(false);
  const [cargandoAccion, setCargandoAccion] = useState(false);

  // Persistir sesión familiar en localStorage
  useEffect(() => {
    try {
      if (familia) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(familia));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Ignorar errores de almacenamiento
    }
  }, [familia]);

  // Obtener todas las mesas y el estado de sus 10 sillas
  const cargarMesas = useCallback(async () => {
    setCargandoMesas(true);
    try {
      const resp = await fetch(`${API_BASE_URL}/mesas`);
      if (resp.ok) {
        const data = await resp.json();
        setMesas(data.mesas || []);
      }
    } catch (error) {
      console.error('Error al cargar mesas:', error);
    } finally {
      setCargandoMesas(false);
    }
  }, []);

  // Sincronizar datos actualizados de la familia desde GET /api/familia/:id
  const recargarFamilia = useCallback(async (idEspecifico) => {
    const idObjetivo = idEspecifico || familia?.id;
    if (!idObjetivo) return null;

    try {
      const resp = await fetch(`${API_BASE_URL}/familia/${idObjetivo}`);
      if (resp.ok) {
        const data = await resp.json();
        setFamilia(data.familia);
        if (data.fecha_limite) setFechaLimite(data.fecha_limite);
        if (typeof data.confirmacion_cerrada === 'boolean') {
          setConfirmacionCerradaServer(data.confirmacion_cerrada);
        }
        return data.familia;
      } else if (resp.status === 404) {
        setFamilia(null);
      }
    } catch (error) {
      console.error('Error al recargar datos de la familia:', error);
    }
    return null;
  }, [familia?.id]);

  // Al iniciar la app, si hay sesión previa, refrescamos familia y mesas
  useEffect(() => {
    if (familia?.id) {
      recargarFamilia(familia.id);
      cargarMesas();
    }
  }, []);

  // POST /api/auth/login
  const iniciarSesion = async (codigoAcceso) => {
    setCargandoAccion(true);
    try {
      const resp = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ codigo_acceso: codigoAcceso }),
      });

      const data = await resp.json();

      if (!resp.ok) {
        return {
          ok: false,
          mensaje: data.mensaje || 'Código de invitación inválido.',
        };
      }

      setFamilia(data.familia);
      if (data.fecha_limite) setFechaLimite(data.fecha_limite);
      if (typeof data.confirmacion_cerrada === 'boolean') {
        setConfirmacionCerradaServer(data.confirmacion_cerrada);
      }

      await cargarMesas();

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
          'No se pudo conectar con el servidor (http://localhost:3000). Verifica que el backend esté en ejecución.',
      };
    } finally {
      setCargandoAccion(false);
    }
  };

  // PATCH /api/invitados/:id/asistencia
  const actualizarAsistencia = async (invitadoId, asistira) => {
    setCargandoAccion(true);
    try {
      const resp = await fetch(`${API_BASE_URL}/invitados/${invitadoId}/asistencia`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ asistira }),
      });

      const data = await resp.json();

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
    try {
      const resp = await fetch(`${API_BASE_URL}/invitados/${invitadoId}/asiento`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mesa_id: mesaId,
          numero_silla: numeroSilla,
        }),
      });

      const data = await resp.json();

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
    setFamilia(null);
    localStorage.removeItem(STORAGE_KEY);
  };

  return (
    <FamiliaContext.Provider
      value={{
        familia,
        fechaLimite,
        confirmacionCerradaServer,
        mesas,
        cargandoMesas,
        cargandoAccion,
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
