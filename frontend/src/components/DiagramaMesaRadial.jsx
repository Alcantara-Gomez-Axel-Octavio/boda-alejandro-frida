import React, { useState, useEffect } from 'react';
import {
  Armchair,
  CheckCircle2,
  Lock,
  Sparkles,
  UserCheck,
  Users,
  Info,
  RotateCcw,
  RefreshCw,
} from 'lucide-react';

/**
 * Selector Interactivo de Mesas (Cuadrícula de 8 mesas) +
 * Diagrama Radial/Circular de la mesa seleccionada con sus 10 sillas alrededor.
 */
const DiagramaMesaRadial = ({
  familia,
  mesas = [],
  cargandoMesas,
  cargandoAccion,
  bloqueadoPorFecha,
  invitadoPreseleccionadoId,
  onSeleccionarInvitado,
  onAsignarAsiento,
  onRecargarMesas,
}) => {
  // Integrantes confirmados ("Asistiré") que pueden elegir silla
  const invitadosConfirmados = (familia?.invitados || []).filter(
    (inv) => inv.asistira === 'confirmado'
  );

  const [invitadoActivoId, setInvitadoActivoId] = useState(null);
  const [mesaSeleccionadaId, setMesaSeleccionadaId] = useState(null);
  const [sillaEnFoco, setSillaEnFoco] = useState(null);
  const [feedback, setFeedback] = useState(null);

  // Sincronizar con preselección desde la lista de confirmación superior
  useEffect(() => {
    if (invitadoPreseleccionadoId) {
      setInvitadoActivoId(invitadoPreseleccionadoId);
      const inv = invitadosConfirmados.find((i) => i.id === invitadoPreseleccionadoId);
      if (inv?.mesa_id) {
        setMesaSeleccionadaId(inv.mesa_id);
      }
    }
  }, [invitadoPreseleccionadoId]);

  // Seleccionar automáticamente el primer familiar confirmado (priorizando quien aún no tiene silla)
  useEffect(() => {
    if (invitadosConfirmados.length === 0) {
      setInvitadoActivoId(null);
      return;
    }

    const existeActivo = invitadosConfirmados.some((i) => i.id === invitadoActivoId);
    if (!existeActivo) {
      const sinSilla = invitadosConfirmados.find((i) => !i.mesa_id || !i.numero_silla);
      const elegido = sinSilla || invitadosConfirmados[0];
      setInvitadoActivoId(elegido.id);
    }
  }, [familia]);

  // Seleccionar automáticamente la primera mesa (o donde ya esté sentada la familia)
  useEffect(() => {
    if (mesas.length > 0 && !mesaSeleccionadaId) {
      const conMiFamilia = mesas.find((m) =>
        m.sillas.some((s) => s.invitado?.familia_id === familia?.id)
      );
      setMesaSeleccionadaId(conMiFamilia ? conMiFamilia.id : mesas[0].id);
    }
  }, [mesas, familia?.id, mesaSeleccionadaId]);

  const invitadoActivo =
    invitadosConfirmados.find((i) => i.id === invitadoActivoId) || null;

  const mesaActual =
    mesas.find((m) => m.id === mesaSeleccionadaId) || mesas[0] || null;

  const mostrarMensaje = (tipo, texto) => {
    setFeedback({ tipo, texto });
    setTimeout(() => {
      setFeedback((prev) => (prev?.texto === texto ? null : prev));
    }, 5000);
  };

  const manejarClickSilla = async (silla) => {
    setSillaEnFoco(silla);

    if (bloqueadoPorFecha) {
      mostrarMensaje(
        'alerta',
        'El periodo de confirmación y selección de lugares ha concluido.'
      );
      return;
    }

    const esDeMiFamilia =
      silla.ocupada && silla.invitado?.familia_id === familia?.id;
    const ocupadaPorOtro =
      silla.ocupada && silla.invitado?.familia_id !== familia?.id;

    if (ocupadaPorOtro) {
      mostrarMensaje(
        'info',
        `Silla ${silla.numero_silla} reservada por ${silla.invitado.nombre_completo} (${silla.invitado.nombre_familia}).`
      );
      return;
    }

    if (esDeMiFamilia) {
      // Si hace clic en la silla de un familiar propio, cambiamos el selector a ese familiar
      setInvitadoActivoId(silla.invitado.id);
      if (onSeleccionarInvitado) onSeleccionarInvitado(silla.invitado.id);
      mostrarMensaje(
        'info',
        `Silla ${silla.numero_silla} ocupada por tu familiar ${silla.invitado.nombre_completo}. Haz clic en otra silla libre si deseas cambiar su lugar.`
      );
      return;
    }

    // La silla está libre: validamos que haya un familiar confirmado seleccionado
    if (!invitadoActivo) {
      mostrarMensaje(
        'alerta',
        'Primero confirma la asistencia ("Asistiré") de al menos un familiar en la lista superior y selecciónalo.'
      );
      return;
    }

    const resultado = await onAsignarAsiento(
      invitadoActivo.id,
      mesaActual.id,
      silla.numero_silla
    );

    if (resultado.ok) {
      mostrarMensaje('exito', resultado.mensaje);
      // Si hay otro familiar confirmado sin silla, avanzamos automáticamente a él para agilizar
      const siguienteSinSilla = invitadosConfirmados.find(
        (inv) =>
          inv.id !== invitadoActivo.id && (!inv.mesa_id || !inv.numero_silla)
      );
      if (siguienteSinSilla) {
        setInvitadoActivoId(siguienteSinSilla.id);
        if (onSeleccionarInvitado) onSeleccionarInvitado(siguienteSinSilla.id);
      }
    } else {
      mostrarMensaje('alerta', resultado.mensaje);
    }
  };

  const manejarLiberarAsiento = async (invitado) => {
    if (bloqueadoPorFecha || !invitado?.mesa_id) return;
    const resultado = await onAsignarAsiento(invitado.id, null, null);
    if (resultado.ok) {
      mostrarMensaje('info', resultado.mensaje);
    } else {
      mostrarMensaje('alerta', resultado.mensaje);
    }
  };

  const obtenerPrimerNombre = (nombreCompleto = '') => {
    const partes = nombreCompleto.trim().split(/\s+/);
    if (partes[0]?.toLowerCase() === 'don' || partes[0]?.toLowerCase() === 'doña') {
      return `${partes[0]} ${partes[1] || ''}`.trim();
    }
    return partes[0] || 'Invitado';
  };

  return (
    <div id="selector-mesas" className="mt-10 pt-8 border-t border-[#D8D0C5]">
      {/* ENCABEZADO EDITORIAL DE LA SECCIÓN DE MESAS */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.26em] text-[#9E7B42] font-semibold mb-1.5">
            <Armchair className="w-3.5 h-3.5" />
            Paso 2 · Asignación de Lugares
          </span>
          <h3 className="text-2xl sm:text-3xl font-serif text-[#1C1512]">
            Selector de Mesas y Sillas
          </h3>
          <p className="text-xs sm:text-sm text-[#2A1E17]/75 mt-1 max-w-2xl leading-relaxed">
            Toca primero al familiar confirmado que deseas sentar, elige una
            mesa y toca la silla deseada (1 al 10) en el diagrama circular.
          </p>
        </div>

        <button
          type="button"
          onClick={onRecargarMesas}
          disabled={cargandoMesas}
          className="self-start sm:self-auto inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-[11px] uppercase tracking-[0.16em] border border-[#D8D0C5] bg-[#F6F3EC] text-[#2A1E17] hover:border-[#B89152] active:scale-95 transition cursor-pointer"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 text-[#9E7B42] ${cargandoMesas ? 'animate-spin' : ''}`}
          />
          Actualizar
        </button>
      </div>

      {/* PASO A: SELECTOR DE INTEGRANTE CONFIRMADO A SENTAR */}
      <div className="bg-[#F6F3EC] border border-[#D8D0C5] rounded-2xl p-4 sm:p-5 mb-6 sombra-editorial">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 mb-3.5">
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#9E7B42] font-semibold">
            1. Elige al familiar confirmado:
          </p>
          <span className="text-xs text-[#2A1E17]/65">
            {invitadosConfirmados.filter((i) => i.mesa_id && i.numero_silla).length}{' '}
            de {invitadosConfirmados.length} con silla asignada
          </span>
        </div>

        {invitadosConfirmados.length === 0 ? (
          <div className="p-3.5 rounded-xl bg-[#EFECE6] border border-[#D8D0C5] text-xs sm:text-sm text-[#2A1E17]/80 flex items-center gap-3">
            <Info className="w-5 h-5 text-[#9E7B42] shrink-0" />
            <span>
              Confirma la asistencia (<strong className="text-[#5C6453]">“Asistiré”</strong>) de al menos un integrante en la lista superior para elegir su mesa y silla.
            </span>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {invitadosConfirmados.map((inv) => {
              const seleccionado = inv.id === invitadoActivo?.id;
              const tieneSilla = Boolean(inv.mesa_id && inv.numero_silla);

              return (
                <div
                  key={inv.id}
                  onClick={() => {
                    setInvitadoActivoId(inv.id);
                    if (onSeleccionarInvitado) onSeleccionarInvitado(inv.id);
                    if (inv.mesa_id) setMesaSeleccionadaId(inv.mesa_id);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      setInvitadoActivoId(inv.id);
                    }
                  }}
                  className={`group relative text-left p-3.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 active:scale-[0.98] ${
                    seleccionado
                      ? 'bg-[#2A1E17] text-[#F6F3EC] border-[#2A1E17] shadow-md'
                      : 'bg-[#EFECE6]/80 text-[#2A1E17] border-[#D8D0C5] hover:border-[#B89152]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          tieneSilla ? 'bg-[#B89152]' : 'bg-[#5C6453]'
                        }`}
                      />
                      <p className="font-medium text-sm truncate">
                        {inv.nombre_completo}
                      </p>
                    </div>
                    <p
                      className={`text-xs mt-1 pl-4 ${
                        seleccionado ? 'text-[#B89152]' : 'text-[#2A1E17]/65'
                      }`}
                    >
                      {tieneSilla
                        ? `Mesa ${inv.numero_mesa || inv.mesa_id} · Silla ${inv.numero_silla}`
                        : 'Sin silla · Toca una silla libre'}
                    </p>
                  </div>

                  {tieneSilla && !bloqueadoPorFecha && (
                    <button
                      type="button"
                      title="Liberar silla actual"
                      onClick={(e) => {
                        e.stopPropagation();
                        manejarLiberarAsiento(inv);
                      }}
                      disabled={cargandoAccion}
                      className={`p-2 rounded-lg border text-[11px] transition-colors shrink-0 cursor-pointer ${
                        seleccionado
                          ? 'border-[#F6F3EC]/25 text-[#F6F3EC]/85 hover:bg-[#8E4A3B] hover:border-[#8E4A3B] hover:text-white'
                          : 'border-[#D8D0C5] text-[#2A1E17]/65 hover:bg-[#8E4A3B] hover:text-white'
                      }`}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* PASO B: MENÚ / CUADRÍCULA DE LAS 8 MESAS */}
      <div className="mb-7">
        <div className="flex items-center justify-between mb-3">
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#9E7B42] font-semibold">
            2. Selecciona una mesa ({mesas.length} mesas):
          </p>
          <span className="text-[11px] text-[#2A1E17]/65">
            {mesas.reduce((acc, m) => acc + m.lugares_libres, 0)} libres
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3.5">
          {mesas.map((mesa) => {
            const activa = mesa.id === mesaActual?.id;
            const familiaresEnMesa = mesa.sillas.filter(
              (s) => s.invitado?.familia_id === familia?.id
            ).length;
            const llena = mesa.lugares_libres === 0;

            return (
              <button
                key={mesa.id}
                type="button"
                onClick={() => {
                  setMesaSeleccionadaId(mesa.id);
                  setSillaEnFoco(null);
                }}
                className={`text-left p-3 sm:p-4 rounded-2xl border transition-all cursor-pointer relative overflow-hidden active:scale-[0.98] ${
                  activa
                    ? 'bg-[#2A1E17] text-[#F6F3EC] border-[#B89152] ring-1 ring-[#B89152] sombra-editorial-fuerte'
                    : 'bg-[#F6F3EC] text-[#2A1E17] border-[#D8D0C5] hover:border-[#B89152]'
                }`}
              >
                <div className="flex items-start justify-between gap-1.5 mb-2">
                  <div className="min-w-0">
                    <span
                      className={`text-[9px] uppercase tracking-[0.2em] block ${
                        activa ? 'text-[#B89152]' : 'text-[#9E7B42]'
                      }`}
                    >
                      Mesa 0{mesa.numero_mesa}
                    </span>
                    <h4 className="font-serif text-base sm:text-lg font-semibold leading-tight mt-0.5 truncate">
                      {mesa.nombre_mesa?.replace(/^Mesa \d+\s*[·-]\s*/i, '') ||
                        `Mesa ${mesa.numero_mesa}`}
                    </h4>
                  </div>

                  <span
                    className={`text-[10px] font-medium px-1.5 py-0.5 rounded-md border shrink-0 ${
                      llena
                        ? 'bg-[#8E4A3B]/15 text-[#8E4A3B] border-[#8E4A3B]/30'
                        : activa
                          ? 'bg-[#5C6453]/30 text-[#F6F3EC] border-[#5C6453]'
                          : 'bg-[#5C6453]/12 text-[#5C6453] border-[#5C6453]/30'
                    }`}
                  >
                    {mesa.lugares_libres}/{mesa.capacidad}
                  </span>
                </div>

                {/* Mini indicador visual de las 10 sillas */}
                <div className="flex items-center gap-0.5 mt-2.5">
                  {mesa.sillas.map((s) => {
                    const esMia = s.invitado?.familia_id === familia?.id;
                    return (
                      <span
                        key={s.numero_silla}
                        className={`h-1.5 flex-1 rounded-xs transition-colors ${
                          esMia
                            ? 'bg-[#B89152]'
                            : s.ocupada
                              ? activa
                                ? 'bg-[#F6F3EC]/35'
                                : 'bg-[#2A1E17]/35'
                              : activa
                                ? 'bg-[#F6F3EC]/12 border border-[#F6F3EC]/25'
                                : 'bg-[#EFECE6] border border-[#D8D0C5]'
                        }`}
                        title={`Silla ${s.numero_silla}: ${
                          s.ocupada ? s.invitado.nombre_completo : 'Libre'
                        }`}
                      />
                    );
                  })}
                </div>

                {familiaresEnMesa > 0 && (
                  <div
                    className={`mt-2 flex items-center gap-1 text-[10px] font-medium ${
                      activa ? 'text-[#B89152]' : 'text-[#9E7B42]'
                    }`}
                  >
                    <Sparkles className="w-3 h-3 shrink-0" />
                    <span className="truncate">
                      {familiaresEnMesa}{' '}
                      {familiaresEnMesa === 1 ? 'tuyo aquí' : 'tuyos aquí'}
                    </span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* MENSAJE DE RETROALIMENTACIÓN INMEDIATA */}
      {feedback && (
        <div
          className={`mb-5 p-3.5 rounded-xl border text-xs sm:text-sm flex items-center justify-between gap-3 transition-all ${
            feedback.tipo === 'exito'
              ? 'bg-[#5C6453]/12 border-[#5C6453] text-[#1C1512]'
              : feedback.tipo === 'alerta'
                ? 'bg-[#8E4A3B]/12 border-[#8E4A3B] text-[#8E4A3B]'
                : 'bg-[#B89152]/15 border-[#B89152] text-[#2A1E17]'
          }`}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedback.texto}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-[10px] uppercase tracking-widest opacity-70 hover:opacity-100 cursor-pointer shrink-0"
          >
            Cerrar
          </button>
        </div>
      )}

      {/* PASO C: DIAGRAMA RADIAL / CIRCULAR DE LA MESA CON SUS 10 SILLAS */}
      {mesaActual && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-center bg-[#F6F3EC] border border-[#D8D0C5] rounded-2xl p-4 sm:p-8 sombra-editorial">
          {/* COLUMNA IZQUIERDA (7 cols): DIAGRAMA RADIAL DE LA MESA */}
          <div className="lg:col-span-7 flex flex-col items-center">
            <div className="text-center mb-3">
              <span className="text-[10px] uppercase tracking-[0.26em] text-[#9E7B42] font-semibold">
                Vista Radial · {mesaActual.nombre_mesa}
              </span>
              {invitadoActivo && !bloqueadoPorFecha && (
                <p className="text-xs text-[#2A1E17]/75 mt-1">
                  Sentando a:{' '}
                  <strong className="text-[#1C1512] underline decoration-[#B89152]">
                    {invitadoActivo.nombre_completo}
                  </strong>
                </p>
              )}
            </div>

            {/* CONTENEDOR CIRCULAR RESPONSIVO OPTIMIZADO PARA MÓVIL (316px -> 440px) */}
            <div className="relative w-[312px] h-[312px] sm:w-[420px] sm:h-[420px] my-1 select-none">
              {/* Anillo decorativo exterior tipo hacienda */}
              <div className="absolute inset-6 sm:inset-8 rounded-full border border-dashed border-[#D8D0C5] pointer-events-none" />

              {/* MESA CENTRAL REDONDA */}
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 sm:w-44 sm:h-44 rounded-full bg-[#EFECE6] border-2 border-[#B89152] shadow-inner flex flex-col items-center justify-center text-center p-3 z-10">
                <span className="text-[9px] uppercase tracking-[0.22em] text-[#9E7B42] font-semibold">
                  Mesa 0{mesaActual.numero_mesa}
                </span>
                <p className="font-serif text-lg sm:text-2xl text-[#1C1512] font-semibold leading-tight mt-0.5">
                  {mesaActual.nombre_mesa?.replace(/^Mesa \d+\s*[·-]\s*/i, '') ||
                    `Mesa ${mesaActual.numero_mesa}`}
                </p>
                <div className="w-8 h-[1px] bg-[#B89152]/60 my-1.5" />
                <span className="text-[11px] text-[#5C6453] font-medium">
                  {mesaActual.lugares_libres}/{mesaActual.capacidad} libres
                </span>
              </div>

              {/* LAS 10 SILLAS ALREDEDOR DE LA MESA (36° CADA UNA) */}
              {mesaActual.sillas.map((silla, idx) => {
                const anguloGrados = idx * (360 / mesaActual.capacidad) - 90;
                const anguloRad = (anguloGrados * Math.PI) / 180;
                const radioPorcentaje = 39.5;
                const left = 50 + radioPorcentaje * Math.cos(anguloRad);
                const top = 50 + radioPorcentaje * Math.sin(anguloRad);

                const esMiFamilia =
                  silla.ocupada && silla.invitado?.familia_id === familia?.id;
                const esDelInvitadoActivo =
                  silla.ocupada && silla.invitado?.id === invitadoActivo?.id;
                const ocupadaPorOtro =
                  silla.ocupada && silla.invitado?.familia_id !== familia?.id;

                let clasesSilla = '';
                if (esMiFamilia) {
                  clasesSilla = esDelInvitadoActivo
                    ? 'bg-[#B89152] text-[#1C1512] border-2 border-[#1C1512] ring-4 ring-[#B89152]/40 shadow-lg scale-105'
                    : 'bg-[#B89152] text-[#1C1512] border-2 border-[#9E7B42] shadow-md active:scale-95';
                } else if (ocupadaPorOtro) {
                  clasesSilla =
                    'bg-[#E2DBD0] text-[#2A1E17]/65 border border-[#C6BCAE] cursor-not-allowed opacity-90';
                } else {
                  clasesSilla = bloqueadoPorFecha
                    ? 'bg-[#F6F3EC] text-[#2A1E17]/50 border border-[#D8D0C5] cursor-not-allowed'
                    : 'bg-[#F6F3EC] text-[#1C1512] border-2 border-[#B89152]/75 hover:bg-[#5C6453] hover:text-[#F6F3EC] hover:border-[#5C6453] active:scale-95 shadow-sm';
                }

                return (
                  <div
                    key={silla.numero_silla}
                    style={{
                      left: `${left}%`,
                      top: `${top}%`,
                    }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 z-20 group"
                  >
                    <button
                      type="button"
                      disabled={cargandoAccion}
                      onMouseEnter={() => setSillaEnFoco(silla)}
                      onFocus={() => setSillaEnFoco(silla)}
                      onClick={() => manejarClickSilla(silla)}
                      className={`w-[58px] h-[58px] sm:w-[72px] sm:h-[72px] rounded-full flex flex-col items-center justify-center p-1 transition-all duration-200 cursor-pointer ${clasesSilla}`}
                    >
                      <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider leading-none">
                        #{silla.numero_silla}
                      </span>

                      {esMiFamilia ? (
                        <>
                          <UserCheck className="w-3 h-3 sm:w-3.5 sm:h-3.5 my-0.5 shrink-0" />
                          <span className="text-[9px] sm:text-[10px] font-semibold leading-tight truncate max-w-[48px] sm:max-w-[58px]">
                            {obtenerPrimerNombre(silla.invitado.nombre_completo)}
                          </span>
                        </>
                      ) : ocupadaPorOtro ? (
                        <>
                          <Lock className="w-3 h-3 my-0.5 opacity-75 shrink-0" />
                          <span className="text-[8px] sm:text-[9px] leading-tight truncate max-w-[48px] sm:max-w-[58px]">
                            {obtenerPrimerNombre(silla.invitado.nombre_completo)}
                          </span>
                        </>
                      ) : (
                        <>
                          <Armchair className="w-3 h-3 sm:w-3.5 sm:h-3.5 my-0.5 opacity-80 shrink-0" />
                          <span className="text-[9px] sm:text-[10px] font-medium leading-tight">
                            Libre
                          </span>
                        </>
                      )}
                    </button>

                    {/* Tooltip flotante en escritorio */}
                    <div className="hidden sm:block pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2.5 bg-[#1C1512] text-[#F6F3EC] text-center text-xs rounded-xl shadow-xl z-30">
                      <p className="text-[10px] uppercase tracking-[0.2em] text-[#B89152] font-semibold">
                        {mesaActual.nombre_mesa} · Silla {silla.numero_silla}
                      </p>
                      {silla.ocupada ? (
                        <>
                          <p className="font-medium mt-0.5">
                            {silla.invitado.nombre_completo}
                          </p>
                          <p className="text-[10px] text-[#F6F3EC]/70 mt-0.5">
                            {esMiFamilia
                              ? 'Integrante de tu familia'
                              : silla.invitado.nombre_familia}
                          </p>
                        </>
                      ) : (
                        <p className="text-[11px] text-[#F6F3EC]/90 mt-0.5">
                          Disponible · Toca para asignar
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* LEYENDA DE COLORES DEL MAPA RADIAL */}
            <div className="flex flex-wrap items-center justify-center gap-3.5 sm:gap-5 mt-3 pt-3 border-t border-[#D8D0C5] text-[11px] text-[#2A1E17]">
              <div className="flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded-full bg-[#F6F3EC] border-2 border-[#B89152]" />
                <span>Libre</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded-full bg-[#B89152] border border-[#9E7B42]" />
                <span>Tu Familia</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded-full bg-[#E2DBD0] border border-[#C6BCAE]" />
                <span>Ocupada</span>
              </div>
            </div>
          </div>

          {/* COLUMNA DERECHA (5 cols): DETALLE DE LAS 10 SILLAS DE LA MESA SELECCIONADA */}
          <div className="lg:col-span-5 bg-[#EFECE6] border border-[#D8D0C5] rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between border-b border-[#D8D0C5] pb-3 mb-3.5">
              <div>
                <span className="text-[10px] uppercase tracking-[0.22em] text-[#9E7B42] font-semibold">
                  Listado de Lugares
                </span>
                <h4 className="font-serif text-xl sm:text-2xl text-[#1C1512] font-semibold">
                  {mesaActual.nombre_mesa}
                </h4>
              </div>
              <Users className="w-5 h-5 text-[#9E7B42]" />
            </div>

            {sillaEnFoco && (
              <div className="mb-3.5 p-3 rounded-xl bg-[#F6F3EC] border border-[#B89152]/60 text-xs">
                <p className="uppercase tracking-[0.18em] text-[10px] text-[#9E7B42] font-semibold">
                  Silla {sillaEnFoco.numero_silla}
                </p>
                {sillaEnFoco.ocupada ? (
                  <p className="text-[#1C1512] mt-1">
                    Ocupada por{' '}
                    <strong>{sillaEnFoco.invitado.nombre_completo}</strong> (
                    {sillaEnFoco.invitado.nombre_familia})
                  </p>
                ) : (
                  <p className="text-[#5C6453] font-medium mt-1">
                    Disponible para{' '}
                    {invitadoActivo
                      ? invitadoActivo.nombre_completo
                      : 'tu familiar confirmado'}
                    .
                  </p>
                )}
              </div>
            )}

            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
              {mesaActual.sillas.map((silla) => {
                const esMiFamilia =
                  silla.ocupada && silla.invitado?.familia_id === familia?.id;
                const ocupadaPorOtro =
                  silla.ocupada && silla.invitado?.familia_id !== familia?.id;

                return (
                  <div
                    key={silla.numero_silla}
                    onClick={() => manejarClickSilla(silla)}
                    className={`px-3 py-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 transition-colors ${
                      esMiFamilia
                        ? 'bg-[#B89152]/20 border-[#B89152] text-[#1C1512] cursor-pointer'
                        : ocupadaPorOtro
                          ? 'bg-[#F6F3EC]/60 border-[#D8D0C5] text-[#2A1E17]/70 cursor-not-allowed'
                          : 'bg-[#F6F3EC] border-[#D8D0C5] hover:border-[#5C6453] text-[#1C1512] cursor-pointer active:scale-[0.99]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                          esMiFamilia
                            ? 'bg-[#B89152] text-[#1C1512]'
                            : ocupadaPorOtro
                              ? 'bg-[#D8D0C5] text-[#2A1E17]'
                              : 'bg-[#EFECE6] text-[#9E7B42] border border-[#B89152]/50'
                        }`}
                      >
                        {silla.numero_silla}
                      </span>

                      <div className="truncate">
                        {silla.ocupada ? (
                          <>
                            <p className="font-medium truncate">
                              {silla.invitado.nombre_completo}
                            </p>
                            <p className="text-[10px] opacity-75 truncate">
                              {esMiFamilia
                                ? 'Tu familia'
                                : silla.invitado.nombre_familia}
                            </p>
                          </>
                        ) : (
                          <p className="text-[#5C6453] font-medium">
                            Lugar Disponible
                          </p>
                        )}
                      </div>
                    </div>

                    {!silla.ocupada && !bloqueadoPorFecha && invitadoActivo && (
                      <span className="text-[10px] uppercase tracking-wider px-2.5 py-1 rounded-lg bg-[#5C6453] text-[#F6F3EC] font-medium shrink-0">
                        Elegir
                      </span>
                    )}
                    {esMiFamilia && (
                      <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-lg bg-[#B89152] text-[#1C1512] font-semibold shrink-0">
                        Tu Familia
                      </span>
                    )}
                    {ocupadaPorOtro && (
                      <span className="text-[10px] uppercase tracking-wider text-[#2A1E17]/50 shrink-0">
                        Ocupada
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DiagramaMesaRadial;
