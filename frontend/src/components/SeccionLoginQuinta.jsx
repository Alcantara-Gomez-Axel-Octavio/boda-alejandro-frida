import React, { useState, useEffect, useRef } from 'react';
import { KeyRound, Loader2, AlertCircle, ArrowRight, LogOut } from 'lucide-react';
import { useFamilia } from '../context/FamiliaContext';

// Importación exacta respetando mayúsculas y minúsculas
import quintaImg from '../assets/Quinta.jpg';
// Miniatura de 24 px: se ve difuminada al instante mientras llega la foto real (sin negro)
import quintaMini from '../assets/mini/Quinta-mini.jpg';

/**
 * Sección 5 (Quinta.jpg) — Acceso Familiar con Código
 * Ubicada como sección normal a pantalla completa debajo del contenedor sticky
 * para evitar cualquier conflicto con el teclado virtual en iOS Safari y Android Chrome.
 */
const SeccionLoginQuinta = ({ onLoginExitoso }) => {
  const {
    familia,
    cargandoAccion,
    seleccionAsientosHabilitada,
    avisoSesion,
    limpiarAvisoSesion,
    iniciarSesion,
    cerrarSesion,
  } = useFamilia();
  const [codigo, setCodigo] = useState('');
  const [error, setError] = useState('');
  const seccionRef = useRef(null);

  // Si la sesión se cerró sola (código cambiado, sesión vencida), llevamos a la
  // familia directo al acceso, donde se le explica qué pasó
  useEffect(() => {
    if (avisoSesion && !familia) {
      seccionRef.current?.scrollIntoView({ behavior: 'instant', block: 'end' });
    }
  }, [avisoSesion, familia]);

  const mensajeError = error || avisoSesion;

  const manejarSubmit = async (e) => {
    e.preventDefault();
    setError('');
    limpiarAvisoSesion();

    const limpio = codigo.trim();
    if (!limpio) {
      setError('Ingresa el código de tu invitación familiar.');
      return;
    }

    const res = await iniciarSesion(limpio);
    if (res.ok) {
      setCodigo('');
      if (onLoginExitoso) onLoginExitoso();
    } else {
      setError(res.mensaje || 'Código no encontrado. Verifica e intenta de nuevo.');
    }
  };

  return (
    <section
      ref={seccionRef}
      id="acceso-familiar"
      aria-label="Acceso familiar con código de invitación"
      className="relative min-h-[100dvh] w-full overflow-hidden flex flex-col justify-between bg-stone-950 bg-cover bg-center"
      style={{ backgroundImage: `url(${quintaMini})` }}
    >
      {/* Fondo Quinta.jpg limpio, claro y sin filtros oscuros */}
      <img
        src={quintaImg}
        onError={(evento) => {
          // Sin ícono de imagen rota: se queda la miniatura difuminada del fondo
          evento.currentTarget.style.visibility = 'hidden';
        }}
        alt="Alejandro y Frida · Fotografía ecuestre de acceso familiar"
        loading="eager"
        decoding="async"
        className="absolute inset-0 w-full h-full object-cover object-center select-none pointer-events-none"
      />

      {/* Espacio superior y central 100% despejado para lucir a la pareja y el caballo */}
      <div className="flex-1" />

      {/* Panel de Login anclado en la parte inferior sobre el pasto oscuro */}
      <div
        style={{ paddingBottom: 'max(2rem, env(safe-area-inset-bottom))' }}
        className="px-4 pt-4 mt-auto relative z-10 w-full max-w-md mx-auto"
      >
        <div className="rounded-3xl bg-stone-900/60 backdrop-blur-md border border-white/25 p-5 sm:p-6 text-white shadow-2xl ring-1 ring-inset ring-white/10">
          {familia ? (
            /* Si el usuario ya inició sesión y volvió a ver las fotos */
            <div className="text-center">
              <p className="text-[10px] uppercase tracking-[0.26em] text-amber-200/90 font-medium">
                Invitación Desbloqueada
              </p>
              <h2 className="font-script text-[2.2rem] sm:text-4xl text-white leading-tight mt-1">
                {familia.nombre_familia}
              </h2>
              <p className="text-xs text-white/80 font-light mt-1 mb-5">
                {seleccionAsientosHabilitada
                  ? 'Tu sesión familiar sigue activa para confirmar asistencia y elegir sillas.'
                  : 'Tu sesión familiar sigue activa para confirmar asistencia.'}
              </p>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={onLoginExitoso}
                  className="w-full min-h-[48px] rounded-xl bg-white text-stone-950 hover:bg-stone-100 active:scale-[0.98] text-xs uppercase tracking-[0.22em] font-semibold flex items-center justify-center gap-2 transition cursor-pointer shadow-lg"
                >
                  <span>Abrir mi invitación</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={cerrarSesion}
                  className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-[11px] uppercase tracking-[0.18em] text-white/85 flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Ingresar con otro código</span>
                </button>
              </div>
            </div>
          ) : (
            /* Formulario de Login Familiar conectado a POST /api/auth/login */
            <div>
              <div className="text-center mb-4">
                <h2 className="font-script text-[2.3rem] sm:text-4xl font-normal text-white leading-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.28)]">
                  Confirma tu asistencia
                </h2>
                <p className="text-xs sm:text-[13px] text-white/85 font-light mt-1">
                  Ingresa el código de tu invitación familiar
                </p>
              </div>

              <form onSubmit={manejarSubmit} className="space-y-3" noValidate>
                <div className="relative">
                  <label htmlFor="codigo-familiar-movil" className="sr-only">
                    Código de invitación familiar
                  </label>
                  <KeyRound className="w-4 h-4 text-white/60 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="codigo-familiar-movil"
                    type="text"
                    value={codigo}
                    onChange={(e) => {
                      setCodigo(e.target.value);
                      if (error) setError('');
                      if (avisoSesion) limpiarAvisoSesion();
                    }}
                    placeholder="Código de tu invitación"
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck={false}
                    className="w-full min-h-[48px] pl-10 pr-4 py-3 rounded-xl bg-white/15 border border-white/30 text-white placeholder:text-white/55 text-base text-center tracking-[0.12em] font-medium focus:outline-none focus:border-white/75 focus:bg-white/20 transition"
                  />
                </div>

                {mensajeError && (
                  <div
                    role="alert"
                    className="px-3 py-2 rounded-xl bg-red-950/60 border border-red-300/35 text-red-100 text-xs flex items-center gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 text-red-200" />
                    <span>{mensajeError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={cargandoAccion}
                  className="w-full min-h-[48px] rounded-xl bg-white text-stone-950 hover:bg-stone-100 active:scale-[0.98] disabled:opacity-60 text-xs uppercase tracking-[0.24em] font-semibold flex items-center justify-center gap-2 transition cursor-pointer shadow-lg"
                >
                  {cargandoAccion ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Verificando...</span>
                    </>
                  ) : (
                    <>
                      <span>Ver mi invitación</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default SeccionLoginQuinta;
