import React, { useState } from 'react';
import {
  KeyRound,
  LogOut,
  Check,
  X,
  Clock,
  Armchair,
  ShieldAlert,
  Sparkles,
  Users,
  ArrowDownCircle,
  AlertCircle,
} from 'lucide-react';
import { useFamilia } from '../context/FamiliaContext';
import { useCountdown } from '../hooks/useCountdown';
import { formatearFechaLimite } from '../utils/fechas';
import DiagramaMesaRadial from './DiagramaMesaRadial';
import MesaDeRegalos from './MesaDeRegalos';

const SeccionRSVP = () => {
  const {
    familia,
    fechaLimite,
    confirmacionCerradaServer,
    seleccionAsientosHabilitada,
    mesas,
    cargandoMesas,
    cargandoAccion,
    iniciarSesion,
    avisoSesion,
    limpiarAvisoSesion,
    cargarMesas,
    actualizarAsistencia,
    asignarAsiento,
    cerrarSesion,
  } = useFamilia();
  // Fase 1 (solo confirmar asistencia): se ocultan todas las menciones de sillas
  const conAsientos = seleccionAsientosHabilitada;

  const [codigoInput, setCodigoInput] = useState('');
  const [errorLogin, setErrorLogin] = useState('');
  const [mensajeEstado, setMensajeEstado] = useState(null);
  const [invitadoEnMapaId, setInvitadoEnMapaId] = useState(null);
  const [invitadoCargandoId, setInvitadoCargandoId] = useState(null);

  // Cuenta regresiva límite de confirmación (sale del backend)
  const contadorLimite = useCountdown(fechaLimite);
  const bloqueadoPorFecha =
    contadorLimite.vencido || Boolean(confirmacionCerradaServer);
  const fechaLimiteTexto = formatearFechaLimite(fechaLimite);
  const mensajeErrorLogin = errorLogin || avisoSesion;

  const manejarSubmitLogin = async (e) => {
    e.preventDefault();
    setErrorLogin('');
    limpiarAvisoSesion();

    if (!codigoInput.trim()) {
      setErrorLogin('Ingresa el código de invitación de tu familia.');
      return;
    }

    const res = await iniciarSesion(codigoInput.trim());
    if (!res.ok) {
      setErrorLogin(res.mensaje);
    } else {
      setCodigoInput('');
      setMensajeEstado(null);
    }
  };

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
      if (nuevoEstado === 'confirmado' && conAsientos) {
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

  // Estadísticas rápidas de la familia
  const totalIntegrantes = familia?.invitados?.length || 0;
  const totalConfirmados =
    familia?.invitados?.filter((i) => i.asistira === 'confirmado').length || 0;
  const totalDeclinados =
    familia?.invitados?.filter((i) => i.asistira === 'declinado').length || 0;
  const totalConSilla =
    familia?.invitados?.filter(
      (i) => i.asistira === 'confirmado' && i.mesa_id && i.numero_silla
    ).length || 0;

  return (
    <section
      id="rsvp"
      className="py-20 md:py-28 px-4 sm:px-6 lg:px-8 bg-[#EFECE6] border-t border-[#D8D0C5]"
    >
      <div className="max-w-6xl mx-auto">
        {/* ENCABEZADO GENERAL DE LA SECCIÓN RSVP */}
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-[11px] uppercase tracking-[0.35em] text-[#9E7B42] font-semibold block mb-3">
            {conAsientos ? 'R.S.V.P. · Recepción & Lugares' : 'R.S.V.P. · Confirmación'}
          </span>
          <h2 className="text-4xl sm:text-5xl font-serif text-[#1C1512] tracking-tight">
            {conAsientos ? 'Confirmación Familiar y Mesas' : 'Confirmación Familiar'}
          </h2>
          <div className="w-16 h-[1px] bg-[#B89152] mx-auto my-5" />
          <p className="text-sm sm:text-base text-[#2A1E17]/80 leading-relaxed">
            {conAsientos
              ? 'Hemos reservado lugares especiales para tu familia. Ingresa tu código personal de invitación para confirmar la asistencia de cada integrante y elegir sus sillas en nuestra recepción.'
              : 'Ingresa tu código personal de invitación para confirmar la asistencia de cada integrante de tu familia.'}
          </p>
        </div>

        {/* ================================================================
            VISTA 1: LOGIN FAMILIAR (SI NO HAY SESIÓN ACTIVA)
           ================================================================ */}
        {!familia ? (
          <div className="max-w-xl mx-auto bg-[#F6F3EC] border border-[#D8D0C5] p-8 sm:p-12 sombra-editorial-fuerte relative">
            {/* Marco interno decorativo fino */}
            <div className="absolute inset-3 border border-[#D8D0C5]/70 pointer-events-none" />

            <div className="relative z-10 text-center">
              <div className="w-12 h-12 rounded-full bg-[#EFECE6] border border-[#B89152]/60 flex items-center justify-center mx-auto mb-5">
                <KeyRound className="w-5 h-5 text-[#9E7B42]" />
              </div>

              <span className="text-[11px] uppercase tracking-[0.3em] text-[#9E7B42] font-semibold">
                Acceso Privado por Invitación
              </span>
              <h3 className="text-3xl font-serif text-[#1C1512] mt-1 mb-2">
                Ingresa tu Código Familiar
              </h3>
              <p className="text-xs sm:text-sm text-[#2A1E17]/70 mb-8">
                {conAsientos
                  ? 'Escribe la clave impresa en el pase de tu familia para desbloquear tu panel de confirmación y mapa de mesas.'
                  : 'Escribe la clave de tu invitación para desbloquear tu panel de confirmación.'}
              </p>

              <form onSubmit={manejarSubmitLogin} className="space-y-5">
                <div>
                  <label
                    htmlFor="input-codigo-familia"
                    className="sr-only"
                  >
                    Código de invitación familiar
                  </label>
                  <input
                    id="input-codigo-familia"
                    type="text"
                    value={codigoInput}
                    onChange={(e) => {
                      setCodigoInput(e.target.value.toUpperCase());
                      if (avisoSesion) limpiarAvisoSesion();
                    }}
                    placeholder="TU CÓDIGO"
                    autoComplete="off"
                    className="w-full px-4 py-4 bg-[#EFECE6] border border-[#D8D0C5] focus:border-[#B89152] focus:bg-[#F6F3EC] focus:outline-none text-center text-lg sm:text-xl tracking-[0.28em] uppercase font-medium text-[#1C1512] placeholder:text-[#2A1E17]/35 transition-colors"
                  />
                </div>

                {mensajeErrorLogin && (
                  <div
                    role="alert"
                    className="p-3 bg-[#8E4A3B]/10 border border-[#8E4A3B]/40 text-[#8E4A3B] text-xs flex items-center justify-center gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{mensajeErrorLogin}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={cargandoAccion}
                  className="w-full py-4 px-6 bg-[#2A1E17] hover:bg-[#1C1512] text-[#F6F3EC] text-xs uppercase tracking-[0.28em] font-semibold transition-all cursor-pointer disabled:opacity-50 border border-[#2A1E17]"
                >
                  {cargandoAccion
                    ? 'Verificando Invitación...'
                    : 'Desbloquear Invitación Familiar'}
                </button>
              </form>

            </div>
          </div>
        ) : (
          /* ================================================================
             VISTA 2: PANEL PERSONALIZADO DE CONFIRMACIÓN Y MESAS
             ================================================================ */
          <div className="bg-[#F6F3EC] border border-[#D8D0C5] p-6 sm:p-10 md:p-12 sombra-editorial-fuerte">
            {/* BARRA SUPERIOR: TÍTULO DE LA FAMILIA Y BOTÓN CERRAR SESIÓN */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-8 border-b border-[#D8D0C5]">
              <div>
                <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.28em] text-[#9E7B42] font-semibold mb-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  Invitación Familiar Activa · Código: {familia.codigo_acceso}
                </div>
                <h3 className="text-3xl sm:text-4xl md:text-5xl font-serif text-[#1C1512]">
                  {familia.nombre_familia}
                </h3>
                {familia.notas && (
                  <p className="text-sm text-[#2A1E17]/75 italic font-serif mt-1">
                    “{familia.notas}”
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 self-start md:self-auto">
                <button
                  type="button"
                  onClick={cerrarSesion}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs uppercase tracking-[0.2em] border border-[#D8D0C5] bg-[#EFECE6] hover:bg-[#8E4A3B] hover:text-[#F6F3EC] hover:border-[#8E4A3B] text-[#2A1E17] transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Cambiar Familia / Salir
                </button>
              </div>
            </div>

            {/* CUENTA REGRESIVA LÍMITE DE CONFIRMACIÓN (FECHA DEL BACKEND) */}
            <div className="my-8 bg-[#EFECE6] border border-[#D8D0C5] p-5 sm:p-6">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="max-w-xl">
                  <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-[#9E7B42] font-semibold mb-1">
                    <Clock className="w-4 h-4" />
                    {conAsientos
                      ? 'Fecha Límite de Confirmación y Selección de Sillas'
                      : 'Fecha Límite de Confirmación'}
                  </div>
                  <p className="text-sm text-[#2A1E17]/85 leading-relaxed">
                    Tienes hasta el{' '}
                    <strong className="text-[#1C1512]">
                      {fechaLimiteTexto}
                    </strong>{' '}
                    para confirmar o modificar la asistencia de tu familia
                    {conAsientos ? ' y elegir sus lugares' : ''}. Al finalizar
                    este contador, el registro quedará en modo de solo lectura.
                  </p>
                </div>

                {bloqueadoPorFecha ? (
                  <div className="px-5 py-3 bg-[#8E4A3B]/15 border border-[#8E4A3B] text-[#8E4A3B] flex items-center gap-3">
                    <ShieldAlert className="w-5 h-5 shrink-0" />
                    <div className="text-xs">
                      <p className="font-bold uppercase tracking-wider">
                        Periodo de Confirmación Cerrado
                      </p>
                      <p>Modo solo lectura activo.</p>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-4 gap-2 sm:gap-3 shrink-0">
                    {[
                      { valor: contadorLimite.dias, etiqueta: 'Días' },
                      { valor: contadorLimite.horas, etiqueta: 'Horas' },
                      { valor: contadorLimite.minutos, etiqueta: 'Min' },
                      { valor: contadorLimite.segundos, etiqueta: 'Seg' },
                    ].map((bloque) => (
                      <div
                        key={bloque.etiqueta}
                        className="bg-[#F6F3EC] border border-[#D8D0C5] px-3 py-2 text-center min-w-[64px]"
                      >
                        <span className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1512] block leading-none">
                          {String(bloque.valor).padStart(2, '0')}
                        </span>
                        <span className="text-[10px] uppercase tracking-[0.18em] text-[#9E7B42] mt-1 block">
                          {bloque.etiqueta}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* RESUMEN DE INTEGRANTES */}
            <div
              className={`grid grid-cols-2 gap-3 mb-8 ${
                conAsientos ? 'sm:grid-cols-4' : 'sm:grid-cols-3'
              }`}
            >
              <div className="p-3.5 bg-[#EFECE6]/60 border border-[#D8D0C5]">
                <span className="text-[10px] uppercase tracking-[0.2em] text-[#2A1E17]/65 block">
                  Pases Totales
                </span>
                <span className="font-serif text-2xl font-semibold text-[#1C1512]">
                  {totalIntegrantes} integrantes
                </span>
              </div>
              <div className="p-3.5 bg-[#5C6453]/10 border border-[#5C6453]/30">
                <span className="text-[10px] uppercase tracking-[0.2em] text-[#5C6453] block">
                  Confirmados
                </span>
                <span className="font-serif text-2xl font-semibold text-[#5C6453]">
                  {totalConfirmados} asistirán
                </span>
              </div>
              {conAsientos && (
                <div className="p-3.5 bg-[#B89152]/12 border border-[#B89152]/40">
                  <span className="text-[10px] uppercase tracking-[0.2em] text-[#9E7B42] block">
                    Lugares Asignados
                  </span>
                  <span className="font-serif text-2xl font-semibold text-[#1C1512]">
                    {totalConSilla} de {totalConfirmados} con silla
                  </span>
                </div>
              )}
              <div className="p-3.5 bg-[#8E4A3B]/10 border border-[#8E4A3B]/30">
                <span className="text-[10px] uppercase tracking-[0.2em] text-[#8E4A3B] block">
                  Declinados
                </span>
                <span className="font-serif text-2xl font-semibold text-[#8E4A3B]">
                  {totalDeclinados} no asistirán
                </span>
              </div>
            </div>

            {/* ALERTA / NOTIFICACIÓN DE CAMBIO DE ASISTENCIA */}
            {mensajeEstado && (
              <div
                className={`mb-6 p-4 border text-sm flex items-center justify-between gap-3 ${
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
                  className="text-xs uppercase tracking-widest opacity-70 hover:opacity-100 cursor-pointer"
                >
                  Cerrar
                </button>
              </div>
            )}

            {/* PASO 1: LISTA DE FAMILIARES DADOS DE ALTA CON BOTONES "ASISTIRÉ" / "NO ASISTIRÉ" */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <span className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.28em] text-[#9E7B42] font-semibold">
                    <Users className="w-3.5 h-3.5" />
                    Paso 1 · Confirmación Individual por Integrante
                  </span>
                  <h4 className="text-2xl sm:text-3xl font-serif text-[#1C1512] mt-0.5">
                    Integrantes de la {familia.nombre_familia}
                  </h4>
                </div>
              </div>

              <div className="divide-y divide-[#D8D0C5] border border-[#D8D0C5] bg-[#F6F3EC]">
                {(familia.invitados || []).map((invitado, index) => {
                  const confirmado = invitado.asistira === 'confirmado';
                  const declinado = invitado.asistira === 'declinado';
                  const pendiente = invitado.asistira === 'pendiente';
                  const tieneSilla = Boolean(
                    invitado.mesa_id && invitado.numero_silla
                  );
                  const procesandoEste = invitadoCargandoId === invitado.id;

                  return (
                    <div
                      key={invitado.id}
                      className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#EFECE6]/50 transition-colors"
                    >
                      {/* Información del familiar */}
                      <div className="flex items-start gap-3.5">
                        <span className="w-7 h-7 rounded-full bg-[#EFECE6] border border-[#D8D0C5] text-xs font-serif font-semibold text-[#9E7B42] flex items-center justify-center shrink-0 mt-0.5">
                          0{index + 1}
                        </span>

                        <div>
                          <div className="flex flex-wrap items-center gap-2.5">
                            <h5 className="font-serif text-xl sm:text-2xl text-[#1C1512] font-medium">
                              {invitado.nombre_completo}
                            </h5>

                            {/* Etiqueta de estado actual */}
                            {confirmado && (
                              <span className="text-[10px] uppercase tracking-[0.18em] px-2.5 py-0.5 bg-[#5C6453]/15 text-[#5C6453] border border-[#5C6453]/35 font-semibold">
                                Confirmado
                              </span>
                            )}
                            {declinado && (
                              <span className="text-[10px] uppercase tracking-[0.18em] px-2.5 py-0.5 bg-[#8E4A3B]/15 text-[#8E4A3B] border border-[#8E4A3B]/35 font-semibold">
                                No asistirá
                              </span>
                            )}
                            {pendiente && (
                              <span className="text-[10px] uppercase tracking-[0.18em] px-2.5 py-0.5 bg-[#B89152]/20 text-[#9E7B42] border border-[#B89152]/40 font-semibold">
                                Pendiente de confirmar
                              </span>
                            )}
                          </div>

                          {/* Estado de mesa y silla (fase 1: solo asistencia) */}
                          <div className="mt-1.5 text-xs text-[#2A1E17]/75 flex flex-wrap items-center gap-3">
                            {!conAsientos ? (
                              <span
                                className={
                                  confirmado
                                    ? 'text-[#5C6453]'
                                    : declinado
                                      ? 'text-[#8E4A3B]/80'
                                      : ''
                                }
                              >
                                {confirmado
                                  ? '¡Te esperamos!'
                                  : declinado
                                    ? 'Lamentamos que no puedas acompañarnos.'
                                    : 'Elige si asistirás.'}
                              </span>
                            ) : confirmado ? (
                              tieneSilla ? (
                                <span className="inline-flex items-center gap-1.5 text-[#1C1512] font-medium">
                                  <Armchair className="w-3.5 h-3.5 text-[#B89152]" />
                                  Lugar asignado:{' '}
                                  <strong className="text-[#9E7B42]">
                                    {invitado.nombre_mesa ||
                                      `Mesa ${invitado.numero_mesa || invitado.mesa_id}`}{' '}
                                    · Silla {invitado.numero_silla}
                                  </strong>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 text-[#9E7B42]">
                                  <Armchair className="w-3.5 h-3.5" />
                                  Sin silla asignada aún · Selecciona su lugar
                                  debajo
                                </span>
                              )
                            ) : declinado ? (
                              <span className="text-[#8E4A3B]/80">
                                Su lugar en las mesas ha sido liberado.
                              </span>
                            ) : (
                              <span>
                                Confirma en “Asistiré” para habilitar la
                                selección de mesa y silla.
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Controles de confirmación individual */}
                      <div className="flex flex-wrap items-center gap-2.5 sm:self-end lg:self-center">
                        <button
                          type="button"
                          disabled={bloqueadoPorFecha || procesandoEste}
                          onClick={() =>
                            manejarCambioAsistencia(invitado, 'confirmado')
                          }
                          className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-xs uppercase tracking-[0.18em] font-semibold border transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                            confirmado
                              ? 'bg-[#5C6453] text-[#F6F3EC] border-[#5C6453] shadow-sm'
                              : 'bg-[#F6F3EC] text-[#2A1E17] border-[#D8D0C5] hover:border-[#5C6453] hover:text-[#5C6453]'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                          Asistiré
                        </button>

                        <button
                          type="button"
                          disabled={bloqueadoPorFecha || procesandoEste}
                          onClick={() =>
                            manejarCambioAsistencia(invitado, 'declinado')
                          }
                          className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-xs uppercase tracking-[0.18em] font-semibold border transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                            declinado
                              ? 'bg-[#8E4A3B] text-[#F6F3EC] border-[#8E4A3B] shadow-sm'
                              : 'bg-[#F6F3EC] text-[#2A1E17] border-[#D8D0C5] hover:border-[#8E4A3B] hover:text-[#8E4A3B]'
                          }`}
                        >
                          <X className="w-3.5 h-3.5" />
                          No asistiré
                        </button>

                        {conAsientos && confirmado && !bloqueadoPorFecha && (
                          <button
                            type="button"
                            onClick={() => irASelectorDeSilla(invitado.id)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs uppercase tracking-[0.15em] font-medium bg-[#EFECE6] hover:bg-[#B89152] text-[#1C1512] border border-[#B89152]/60 transition-colors cursor-pointer"
                          >
                            <ArrowDownCircle className="w-3.5 h-3.5 text-[#9E7B42]" />
                            {tieneSilla ? 'Cambiar Silla' : 'Elegir Silla'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* PASO 2: SELECTOR INTERACTIVO DE MESAS Y SILLAS (solo en la fase de asientos) */}
            {seleccionAsientosHabilitada && (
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
            )}

            {/* MESA DE REGALOS / OBSEQUIO */}
            <MesaDeRegalos />
          </div>
        )}
      </div>
    </section>
  );
};

export default SeccionRSVP;
