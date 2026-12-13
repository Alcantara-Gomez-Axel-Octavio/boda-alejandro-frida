import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  LogOut,
  Clock,
  ShieldAlert,
  Check,
  X,
  Armchair,
  ArrowDownCircle,
  Users,
  Sparkles,
} from 'lucide-react';
import { useFamilia } from '../context/FamiliaContext';
import { useCountdown } from '../hooks/useCountdown';
import { formatearFechaLimite } from '../utils/fechas';
import DiagramaMesaRadial from './DiagramaMesaRadial';
import MesaDeRegalos from './MesaDeRegalos';

/**
 * Panel Familiar Editorial (100% Mobile-First)
 * Se muestra tras iniciar sesión desde la Sección 5 (Quinta.jpg) o al recargar
 * con sesión activa en localStorage.
 */
const PanelFamiliarMovil = ({ onVolverFotos, onCerrarSesion }) => {
  const {
    familia,
    fechaLimite,
    confirmacionCerradaServer,
    seleccionAsientosHabilitada,
    mesas,
    cargandoMesas,
    cargandoAccion,
    cargarMesas,
    actualizarAsistencia,
    asignarAsiento,
  } = useFamilia();

  const [mensajeEstado, setMensajeEstado] = useState(null);
  const [invitadoEnMapaId, setInvitadoEnMapaId] = useState(null);
  const [invitadoCargandoId, setInvitadoCargandoId] = useState(null);

  // Asegura que las mesas estén cargadas al entrar al panel (solo en la fase de asientos)
  useEffect(() => {
    if (seleccionAsientosHabilitada && familia?.id && mesas.length === 0) {
      cargarMesas();
    }
  }, [seleccionAsientosHabilitada, familia?.id, mesas.length, cargarMesas]);

  const contadorLimite = useCountdown(fechaLimite);
  const bloqueadoPorFecha =
    contadorLimite.vencido || Boolean(confirmacionCerradaServer);

  // Fecha límite legible (sale del backend: FECHA_LIMITE_CONFIRMACION)
  const fechaLimiteTexto = formatearFechaLimite(fechaLimite);

  if (!familia) return null;

  const manejarCambioAsistencia = async (invitado, nuevoEstado) => {
    if (bloqueadoPorFecha) return;
    setInvitadoCargandoId(invitado.id);
    setMensajeEstado(null);

    const res = await actualizarAsistencia(invitado.id, nuevoEstado);
    setInvitadoCargandoId(null);

    if (res.ok) {
      setMensajeEstado({
        tipo: nuevoEstado === 'confirmado' ? 'exito' : 'info',
        texto: res.mensaje,
      });
      if (nuevoEstado === 'confirmado' && seleccionAsientosHabilitada) {
        setInvitadoEnMapaId(invitado.id);
      }
    } else {
      setMensajeEstado({
        tipo: 'alerta',
        texto: res.mensaje,
      });
    }
  };

  const irASelectorDeSilla = (invitadoId) => {
    setInvitadoEnMapaId(invitadoId);
    const el = document.getElementById('selector-mesas');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const totalIntegrantes = familia.invitados?.length || 0;
  const totalConfirmados =
    familia.invitados?.filter((i) => i.asistira === 'confirmado').length || 0;
  const totalConSilla =
    familia.invitados?.filter(
      (i) => i.asistira === 'confirmado' && i.mesa_id && i.numero_silla
    ).length || 0;

  return (
    <motion.div
      key="panel-familiar"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="min-h-[100dvh] w-full bg-[#F6F3EC] text-[#2A1E17] pb-16"
    >
      {/* BARRA SUPERIOR DISCRETA STICKY */}
      <header
        style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}
        className="sticky top-0 z-40 bg-[#F6F3EC]/92 backdrop-blur-md border-b border-[#D8D0C5] px-4 pb-3"
      >
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onVolverFotos}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#EFECE6] border border-[#D8D0C5] text-[11px] font-medium text-[#2A1E17] hover:border-[#B89152] active:scale-95 transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#9E7B42]" />
            <span>Volver a las fotos</span>
          </button>

          <button
            type="button"
            onClick={onCerrarSesion}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#EFECE6] border border-[#D8D0C5] text-[11px] font-medium text-[#8E4A3B] hover:bg-[#8E4A3B] hover:text-[#F6F3EC] hover:border-[#8E4A3B] active:scale-95 transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 pt-6 sm:pt-10">
        {/* ENCABEZADO FAMILIAR EDITORIAL */}
        <div className="text-center pb-6 border-b border-[#D8D0C5]">
          <p className="font-script text-3xl text-[#9E7B42] leading-none mb-2">
            Alejandro y Frida
          </p>
          <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.26em] text-[#9E7B42] font-semibold">
            <Sparkles className="w-3 h-3" />
            Invitación Familiar · {familia.codigo_acceso}
          </span>
          <h1 className="font-serif text-3xl sm:text-5xl text-[#1C1512] mt-1.5 leading-tight">
            {familia.nombre_familia}
          </h1>
          {familia.notas && (
            <p className="mt-2 font-serif italic text-base text-[#2A1E17]/75 max-w-xl mx-auto">
              “{familia.notas}”
            </p>
          )}

          {/* Resumen rápido en píldoras */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[11px]">
            <span className="px-3 py-1 rounded-full bg-[#EFECE6] border border-[#D8D0C5] text-[#2A1E17]">
              {totalIntegrantes} pases
            </span>
            <span className="px-3 py-1 rounded-full bg-[#5C6453]/12 border border-[#5C6453]/30 text-[#5C6453] font-medium">
              {totalConfirmados} confirmados
            </span>
            {seleccionAsientosHabilitada && (
              <span className="px-3 py-1 rounded-full bg-[#B89152]/15 border border-[#B89152]/40 text-[#1C1512] font-medium">
                {totalConSilla}/{totalConfirmados} con silla
              </span>
            )}
          </div>
        </div>

        {/* CUENTA REGRESIVA HACIA LA FECHA LÍMITE DE CONFIRMACIÓN (viene del backend) */}
        <div className="my-6 rounded-2xl bg-[#EFECE6] border border-[#D8D0C5] p-4 sm:p-5 sombra-editorial">
          <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.22em] text-[#9E7B42] font-semibold mb-1.5">
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span>
              {seleccionAsientosHabilitada
                ? 'Fecha límite para confirmar y elegir lugares'
                : 'Fecha límite para confirmar'}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#2A1E17]/80 leading-relaxed mb-4">
            {seleccionAsientosHabilitada
              ? 'Puedes modificar la asistencia de tu familia y sus sillas hasta el '
              : 'Puedes confirmar o cambiar la asistencia de tu familia hasta el '}
            <strong className="text-[#1C1512]">{fechaLimiteTexto}</strong>.
          </p>

          {bloqueadoPorFecha ? (
            <div className="p-3.5 rounded-xl bg-[#8E4A3B]/12 border border-[#8E4A3B] text-[#8E4A3B] flex items-center gap-3 text-xs">
              <ShieldAlert className="w-5 h-5 shrink-0" />
              <div>
                <p className="font-semibold uppercase tracking-wider">
                  Periodo de confirmación cerrado
                </p>
                <p>Las modificaciones están en modo de solo lectura.</p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-2">
              {[
                { valor: contadorLimite.dias, etiqueta: 'Días' },
                { valor: contadorLimite.horas, etiqueta: 'Horas' },
                { valor: contadorLimite.minutos, etiqueta: 'Min' },
                { valor: contadorLimite.segundos, etiqueta: 'Seg' },
              ].map((bloque) => (
                <div
                  key={bloque.etiqueta}
                  className="rounded-xl bg-[#F6F3EC] border border-[#D8D0C5] py-2.5 px-1 text-center"
                >
                  <span className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1512] block leading-none tabular-nums">
                    {String(bloque.valor).padStart(2, '0')}
                  </span>
                  <span className="text-[9px] uppercase tracking-[0.18em] text-[#9E7B42] mt-1 block">
                    {bloque.etiqueta}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* NOTIFICACIÓN DE RESPUESTA INMEDIATA */}
        {mensajeEstado && (
          <div
            className={`mb-5 p-3.5 rounded-xl border text-xs sm:text-sm flex items-center justify-between gap-3 ${
              mensajeEstado.tipo === 'exito'
                ? 'bg-[#5C6453]/12 border-[#5C6453] text-[#1C1512]'
                : mensajeEstado.tipo === 'alerta'
                  ? 'bg-[#8E4A3B]/12 border-[#8E4A3B] text-[#8E4A3B]'
                  : 'bg-[#B89152]/15 border-[#B89152] text-[#2A1E17]'
            }`}
          >
            <span>{mensajeEstado.texto}</span>
            <button
              type="button"
              onClick={() => setMensajeEstado(null)}
              className="text-[10px] uppercase tracking-widest opacity-70 hover:opacity-100 cursor-pointer shrink-0"
            >
              Cerrar
            </button>
          </div>
        )}

        {/* PASO 1: LISTA DE INTEGRANTES DE LA FAMILIA */}
        <section aria-label="Lista de integrantes de la familia">
          <div className="mb-4">
            <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.26em] text-[#9E7B42] font-semibold">
              <Users className="w-3.5 h-3.5" />
              {seleccionAsientosHabilitada
                ? 'Paso 1 · Confirmación Individual'
                : 'Confirmación Individual'}
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl text-[#1C1512] mt-0.5">
              Integrantes de tu familia
            </h2>
          </div>

          <div className="space-y-3">
            {(familia.invitados || []).map((invitado, index) => {
              const confirmado = invitado.asistira === 'confirmado';
              const declinado = invitado.asistira === 'declinado';
              const pendiente = invitado.asistira === 'pendiente';
              const tieneSilla = Boolean(
                invitado.mesa_id && invitado.numero_silla
              );
              const procesando = invitadoCargandoId === invitado.id;

              return (
                <div
                  key={invitado.id}
                  className="rounded-2xl bg-[#EFECE6]/70 border border-[#D8D0C5] p-4 sombra-editorial"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className="w-6 h-6 rounded-full bg-[#F6F3EC] border border-[#D8D0C5] text-[11px] font-serif font-semibold text-[#9E7B42] flex items-center justify-center shrink-0 mt-0.5">
                        0{index + 1}
                      </span>
                      <div className="min-w-0">
                        <h3 className="font-serif text-xl sm:text-2xl text-[#1C1512] font-medium leading-snug">
                          {invitado.nombre_completo}
                        </h3>
                        <div className="mt-1 text-xs text-[#2A1E17]/75">
                          {!seleccionAsientosHabilitada ? (
                            <span
                              className={
                                confirmado
                                  ? 'text-[#5C6453]'
                                  : declinado
                                    ? 'text-[#8E4A3B]/85'
                                    : ''
                              }
                            >
                              {confirmado
                                ? '¡Te esperamos!'
                                : declinado
                                  ? 'Lamentamos que no puedas acompañarnos'
                                  : 'Elige si asistirás'}
                            </span>
                          ) : confirmado ? (
                            tieneSilla ? (
                              <span className="inline-flex items-center gap-1.5 text-[#1C1512] font-medium">
                                <Armchair className="w-3.5 h-3.5 text-[#B89152] shrink-0" />
                                <span>
                                  {invitado.nombre_mesa ||
                                    `Mesa ${invitado.numero_mesa || invitado.mesa_id}`}{' '}
                                  · Silla {invitado.numero_silla}
                                </span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-[#9E7B42]">
                                <Armchair className="w-3.5 h-3.5 shrink-0" />
                                <span>Sin silla asignada aún</span>
                              </span>
                            )
                          ) : declinado ? (
                            <span className="text-[#8E4A3B]/85">
                              Asiento liberado automáticamente
                            </span>
                          ) : (
                            <span>Toca “Asistiré” para habilitar su silla</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Píldora de estado */}
                    <span
                      className={`shrink-0 text-[9px] uppercase tracking-[0.16em] px-2.5 py-1 rounded-full font-semibold border ${
                        confirmado
                          ? 'bg-[#5C6453]/15 text-[#5C6453] border-[#5C6453]/35'
                          : declinado
                            ? 'bg-[#8E4A3B]/15 text-[#8E4A3B] border-[#8E4A3B]/35'
                            : 'bg-[#B89152]/20 text-[#9E7B42] border-[#B89152]/40'
                      }`}
                    >
                      {confirmado
                        ? 'Confirmado'
                        : declinado
                          ? 'No asistirá'
                          : 'Pendiente'}
                    </span>
                  </div>

                  {/* Botones táctiles individuales Asistiré / No asistiré */}
                  <div className="grid grid-cols-2 gap-2.5 mt-3.5">
                    <button
                      type="button"
                      disabled={bloqueadoPorFecha || procesando}
                      onClick={() =>
                        manejarCambioAsistencia(invitado, 'confirmado')
                      }
                      className={`min-h-[44px] rounded-xl inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs uppercase tracking-[0.16em] font-semibold border transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                        confirmado
                          ? 'bg-[#5C6453] text-[#F6F3EC] border-[#5C6453] shadow-sm'
                          : 'bg-[#F6F3EC] text-[#2A1E17] border-[#D8D0C5] hover:border-[#5C6453]'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Asistiré</span>
                    </button>

                    <button
                      type="button"
                      disabled={bloqueadoPorFecha || procesando}
                      onClick={() =>
                        manejarCambioAsistencia(invitado, 'declinado')
                      }
                      className={`min-h-[44px] rounded-xl inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs uppercase tracking-[0.16em] font-semibold border transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                        declinado
                          ? 'bg-[#8E4A3B] text-[#F6F3EC] border-[#8E4A3B] shadow-sm'
                          : 'bg-[#F6F3EC] text-[#2A1E17] border-[#D8D0C5] hover:border-[#8E4A3B]'
                      }`}
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>No asistiré</span>
                    </button>
                  </div>

                  {seleccionAsientosHabilitada && confirmado && !bloqueadoPorFecha && (
                    <button
                      type="button"
                      onClick={() => irASelectorDeSilla(invitado.id)}
                      className="mt-2.5 w-full min-h-[40px] rounded-xl inline-flex items-center justify-center gap-1.5 px-3 py-2 text-[11px] uppercase tracking-[0.16em] font-medium bg-[#F6F3EC] hover:bg-[#B89152]/20 text-[#1C1512] border border-[#B89152]/60 active:scale-[0.99] transition cursor-pointer"
                    >
                      <ArrowDownCircle className="w-3.5 h-3.5 text-[#9E7B42]" />
                      <span>
                        {tieneSilla
                          ? 'Cambiar su silla en el mapa'
                          : 'Elegir su silla en el mapa'}
                      </span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* PASO 2: SELECTOR INTERACTIVO DE MESAS Y 10 SILLAS (solo en la fase de asientos) */}
        {seleccionAsientosHabilitada ? (
          <DiagramaMesaRadial
            familia={familia}
            mesas={mesas}
            cargandoMesas={cargandoMesas}
            cargandoAccion={cargandoAccion}
            bloqueadoPorFecha={bloqueadoPorFecha}
            invitadoPreseleccionadoId={invitadoEnMapaId}
            onSeleccionarInvitado={setInvitadoEnMapaId}
            onAsignarAsiento={asignarAsiento}
            onRecargarMesas={cargarMesas}
          />
        ) : (
          <p className="mt-8 text-center text-xs text-[#2A1E17]/70 font-serif italic">
            Más adelante te compartiremos los lugares en las mesas.
          </p>
        )}

        {/* MESA DE REGALOS / OBSEQUIO */}
        <MesaDeRegalos />
      </div>
    </motion.div>
  );
};

export default PanelFamiliarMovil;
