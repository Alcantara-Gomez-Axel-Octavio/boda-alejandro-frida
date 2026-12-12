import React, { useRef, useState, useLayoutEffect, useEffect } from 'react';
import {
  motion,
  AnimatePresence,
  useScroll,
  useTransform,
  useSpring,
  useMotionValueEvent,
} from 'framer-motion';
import {
  ChevronDown,
  ChevronUp,
  MapPin,
  ArrowUpRight,
  Wine,
  Clock,
  X,
  Sparkles,
} from 'lucide-react';
import { useCountdown } from '../hooks/useCountdown';

// Importaciones reales desde src/assets/ (respetando exactamente mayúsculas y minúsculas)
import principalImg from '../assets/Principal.jpg';
import segundaImg from '../assets/Segunda.jpg';
import terceraImg from '../assets/Tercera.jpg';
import cuartaImg from '../assets/Cuarta.jpg';
import temploImg from '../assets/Templo.jpg';
// Miniaturas de 24 px (< 1 KB, van incrustadas en el JS): se ven al instante, difuminadas
// al estirarse, mientras termina de llegar la foto real. Así nunca se ve el fondo negro.
// Si se cambia una foto, regenerar su miniatura (ver CLAUDE.md §7).
import principalMini from '../assets/mini/Principal-mini.jpg';
import segundaMini from '../assets/mini/Segunda-mini.jpg';
import terceraMini from '../assets/mini/Tercera-mini.jpg';
import cuartaMini from '../assets/mini/Cuarta-mini.jpg';

const fondoMiniatura = (miniatura) => ({
  backgroundImage: `url(${miniatura})`,
  backgroundSize: 'cover',
  backgroundPosition: 'center',
});
// Si una foto no llega (conexión que se corta), que no salga el ícono de imagen rota encima
// de su miniatura difuminada
const ocultarSiFalla = (evento) => {
  evento.currentTarget.style.visibility = 'hidden';
};

// ============================================================================
// CONFIGURACIÓN EDITABLE DE FECHA, UBICACIONES Y PALETA DE VESTIMENTA
// ============================================================================
const FECHA_BODA_ISO = '2027-01-30T16:00:00-06:00';

// Ceremonia confirmada: Templo Expiatorio del Santísimo Sacramento (Guadalajara)
const CEREMONIA_CONFIG = {
  etiqueta: 'Ceremonia',
  lugar: 'Templo Expiatorio',
  horario: 'Misa 4:00 p.m.',
  llegada: 'Llegada 3:50 p.m.', // Hora a la que deben llegar los invitados (línea extra)
  mapaUrl:
    'https://www.google.com/maps/search/?api=1&query=Templo+Expiatorio+del+Santisimo+Sacramento+Guadalajara',
  imagen: temploImg,
};

// Recepción confirmada: Terraza/Salón para eventos Quinta Los Capulines
// (Hidalgo 503, 45200 Tesistán, Jal.)
const RECEPCION_CONFIG = {
  etiqueta: 'Recepción',
  lugar: 'Quinta Los Capulines',
  horario: '7:50 p.m.',
  mapaUrl: 'https://maps.app.goo.gl/h77i2KoHkpf5T6V46',
  imagen: null, // Importa y asigna aquí una foto del salón si se quiere miniatura
};

// Padrinos de velación (se muestran debajo del título de la Sección 3)
const PADRINOS_VELACION = [
  'Emma Carolina Allende Covarrubias',
  'Luis Morett Ascencio',
];

const PALETA_VESTIMENTA = [
  { nombre: 'Negro', hex: '#1C1917' },
  { nombre: 'Espresso', hex: '#3F2E26' },
  { nombre: 'Verde Olivo', hex: '#4A5546' },
  { nombre: 'Vino', hex: '#5C242B' },
  { nombre: 'Dorado Viejo', hex: '#B89152' },
];

/**
 * Recorrido Visual Continuo 100% Mobile-First (Secciones 1 a 4 en Sticky `440dvh`)
 *
 * - Sección 1 (Principal.jpg): Portada limpia con "Alejandro y Frida" (#FFFFFF) en bottom-8 left-6.
 * - Sección 2 (Segunda.jpg): "Alejandro y Frida" viaja al centro (scale 1.35) y se asienta en
 *   top-8 right-6 interpolando su color a #1C1917; aparece contador Liquid Glass en bottom-8 left-6.
 * - Sección 3 (Tercera.jpg): Centro 100% libre para manos y anillo; "Ubicaciones y Padrinos" arriba
 *   izquierda con los padrinos de velación debajo, y 2 tarjetas compactas en cristal ahumado abajo.
 * - Sección 4 (Cuarta.jpg): Centro 100% libre para novia y caballo; "Código de Vestimenta" (#1C1917)
 *   arriba derecha, tarjeta compacta inferior y Modal Bottom Sheet deslizable hacia abajo.
 */
const HeroTransicionMovil = () => {
  const contenedorRef = useRef(null);
  const viewportRef = useRef(null);
  const nombresRef = useRef(null);

  const cuentaBoda = useCountdown(FECHA_BODA_ISO);
  const [seccion3Interactiva, setSeccion3Interactiva] = useState(false);
  const [seccion4Interactiva, setSeccion4Interactiva] = useState(false);
  const [modalVestimentaAbierto, setModalVestimentaAbierto] = useState(false);

  // Dimensiones reales del viewport y del texto de nombres para desplazamientos GPU exactos
  const [medidas, setMedidas] = useState({
    W: typeof window !== 'undefined' ? window.innerWidth : 390,
    H: typeof window !== 'undefined' ? window.innerHeight : 844,
    w: 240,
    h: 56,
  });

  useLayoutEffect(() => {
    const actualizarMedidas = () => {
      const vp = viewportRef.current;
      const nm = nombresRef.current;
      if (!vp || !nm) return;

      const W = vp.clientWidth;
      const H = vp.clientHeight;
      const w = nm.offsetWidth;
      const h = nm.offsetHeight;

      setMedidas((prev) => {
        if (prev.W === W && prev.H === H && prev.w === w && prev.h === h) {
          return prev;
        }
        return { W, H, w, h };
      });
    };

    actualizarMedidas();

    const ro = new ResizeObserver(actualizarMedidas);
    if (viewportRef.current) ro.observe(viewportRef.current);
    if (nombresRef.current) ro.observe(nombresRef.current);

    window.addEventListener('resize', actualizarMedidas);
    window.addEventListener('orientationchange', actualizarMedidas);

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', actualizarMedidas);
      window.removeEventListener('orientationchange', actualizarMedidas);
    };
  }, []);

  // Re-medir cuando cargue la tipografía caligráfica de Google Fonts
  useEffect(() => {
    if (typeof document === 'undefined' || !document.fonts?.ready) return;
    let activo = true;
    document.fonts.ready.then(() => {
      if (!activo || !viewportRef.current || !nombresRef.current) return;
      setMedidas({
        W: viewportRef.current.clientWidth,
        H: viewportRef.current.clientHeight,
        w: nombresRef.current.offsetWidth,
        h: nombresRef.current.offsetHeight,
      });
    });
    return () => {
      activo = false;
    };
  }, []);

  // Bloquea el scroll de fondo mientras el Bottom Sheet de vestimenta está abierto y permite cerrar con Escape
  useEffect(() => {
    if (!modalVestimentaAbierto) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') setModalVestimentaAbierto(false);
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [modalVestimentaAbierto]);

  // Scroll continuo sobre el contenedor de 440dvh
  const { scrollYProgress } = useScroll({
    target: contenedorRef,
    offset: ['start start', 'end end'],
  });

  // Suavizado ligero y responsivo sin lag en touch móvil
  const progreso = useSpring(scrollYProgress, {
    stiffness: 280,
    damping: 38,
    mass: 0.18,
  });

  // Control dinámico de pointer-events para Sección 3 y Sección 4
  const sincronizarInteractividad = (valor) => {
    const s3 = valor >= 0.56 && valor <= 0.76;
    const s4 = valor >= 0.84;
    setSeccion3Interactiva((prev) => (prev === s3 ? prev : s3));
    setSeccion4Interactiva((prev) => (prev === s4 ? prev : s4));
  };

  useMotionValueEvent(progreso, 'change', sincronizarInteractividad);

  useEffect(() => {
    sincronizarInteractividad(progreso.get());
  }, [progreso]);

  // ==========================================================================
  // 1. CROSSFADE LIMPIO DE LAS 4 FOTOGRAFÍAS (Sin filtros oscuros ni huecos)
  //    - 0.00 -> 0.04: Principal.jpg
  //    - 0.06 -> 0.30: Crossfade Principal -> Segunda
  //    - 0.30 -> 0.44: Segunda.jpg asentada
  //    - 0.44 -> 0.58: Crossfade Segunda -> Tercera
  //    - 0.58 -> 0.72: Tercera.jpg asentada (Ubicaciones)
  //    - 0.73 -> 0.88: Crossfade Tercera -> Cuarta
  //    - 0.88 -> 1.00: Cuarta.jpg asentada (Código de Vestimenta)
  // ==========================================================================
  const opacityPrincipal = useTransform(progreso, [0, 0.3, 0.36], [1, 1, 0]);
  const scalePrincipal = useTransform(progreso, [0, 0.32], [1, 1.03]);

  const opacitySegunda = useTransform(
    progreso,
    [0.06, 0.3, 0.56, 0.62],
    [0, 1, 1, 0]
  );
  const scaleSegunda = useTransform(progreso, [0.06, 0.34, 0.6], [1.04, 1, 1.03]);

  const opacityTercera = useTransform(
    progreso,
    [0.44, 0.58, 0.84, 0.9],
    [0, 1, 1, 0]
  );
  const scaleTercera = useTransform(progreso, [0.44, 0.62, 0.86], [1.04, 1, 1.03]);

  const opacityCuarta = useTransform(progreso, [0.73, 0.88], [0, 1]);
  const scaleCuarta = useTransform(progreso, [0.73, 1], [1.04, 1]);

  // Indicador diminuto de "Desliza" solo al inicio de Principal.jpg
  const opacityDesliza = useTransform(progreso, [0, 0.05], [1, 0]);

  // ==========================================================================
  // 2. COREOGRAFÍA DE "Alejandro y Frida" (Sección 1 -> Sección 2)
  // ==========================================================================
  const { W, H, w, h } = medidas;

  const margenHorizontal = 24;
  const margenInferior = 32;
  const margenSuperior = 32;

  const escalaInicio = 1;
  const escalaCentro = Math.min(1.35, Math.max(1.12, (W - 24) / Math.max(w, 1)));
  const escalaFinal = 0.92;

  const xInicio = Math.min(0, -(W - w * escalaInicio) / 2 + margenHorizontal);
  const yInicio = Math.max(0, (H - h * escalaInicio) / 2 - margenInferior);

  const xFinal = Math.max(0, (W - w * escalaFinal) / 2 - margenHorizontal);
  const yFinal = Math.min(0, -(H - h * escalaFinal) / 2 + margenSuperior);

  const xNombres = useTransform(progreso, [0, 0.18, 0.32], [xInicio, 0, xFinal]);
  const yNombres = useTransform(progreso, [0, 0.18, 0.32], [yInicio, 0, yFinal]);
  const scaleNombres = useTransform(
    progreso,
    [0, 0.09, 0.18, 0.25, 0.32],
    [escalaInicio, 1.18, escalaCentro, 1.14, escalaFinal]
  );

  // Interpolación suave de color: #FFFFFF (Foto 1) -> #1C1917 (cielo claro Foto 2)
  const colorNombres = useTransform(
    progreso,
    [0, 0.16, 0.3],
    ['#FFFFFF', '#F7F5F2', '#1C1917']
  );

  const textShadowNombres = useTransform(
    progreso,
    [0, 0.17, 0.3],
    [
      '0px 2px 14px rgba(0, 0, 0, 0.32)',
      '0px 2px 10px rgba(0, 0, 0, 0.14)',
      '0px 1px 10px rgba(255, 255, 255, 0.45)',
    ]
  );

  const opacityNombres = useTransform(progreso, [0, 0.44, 0.53], [1, 1, 0]);

  // ==========================================================================
  // 3. CONTADOR LIQUID GLASS EN SECCIÓN 2 (bottom-8 left-6 de Segunda.jpg)
  // ==========================================================================
  const xContador = useTransform(progreso, [0.24, 0.34], [45, 0]);
  const opacityContador = useTransform(
    progreso,
    [0.24, 0.33, 0.44, 0.53],
    [0, 1, 1, 0]
  );
  const yContador = useTransform(progreso, [0.44, 0.53], [0, 14]);

  // ==========================================================================
  // 4. SECCIÓN 3 (Tercera.jpg) — UBICACIONES (Centro 100% libre)
  // ==========================================================================
  const opacitySeccion3 = useTransform(
    progreso,
    [0.53, 0.61, 0.72, 0.8],
    [0, 1, 1, 0]
  );
  const yTituloUbicaciones = useTransform(progreso, [0.53, 0.61], [-12, 0]);
  const yTarjetasUbicaciones = useTransform(
    progreso,
    [0.53, 0.62, 0.72, 0.8],
    [26, 0, 0, 20]
  );

  // ==========================================================================
  // 5. SECCIÓN 4 (Cuarta.jpg) — CÓDIGO DE VESTIMENTA (Centro 100% libre)
  // ==========================================================================
  const opacitySeccion4 = useTransform(progreso, [0.82, 0.92], [0, 1]);
  const yTituloVestimenta = useTransform(progreso, [0.82, 0.92], [-12, 0]);
  const yTarjetaVestimenta = useTransform(progreso, [0.82, 0.92], [26, 0]);

  const bloquesTiempo = [
    { valor: cuentaBoda.dias, etiqueta: 'Días' },
    { valor: cuentaBoda.horas, etiqueta: 'Horas' },
    { valor: cuentaBoda.minutos, etiqueta: 'Min' },
    { valor: cuentaBoda.segundos, etiqueta: 'Seg' },
  ];

  // Contenido reutilizable para Tarjeta 2 (Recepción)
  const contenidoRecepcion = (
    <>
      <div className="relative h-20 w-full rounded-xl overflow-hidden bg-gradient-to-br from-amber-950/60 via-stone-800/75 to-stone-950/90 border border-white/15 flex items-center justify-center">
        {RECEPCION_CONFIG.imagen ? (
          <img
            src={RECEPCION_CONFIG.imagen}
            alt={RECEPCION_CONFIG.lugar}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex items-center gap-2 text-white/75">
            <Wine className="w-4 h-4" />
            <MapPin className="w-4 h-4 opacity-70" />
          </div>
        )}

        <span className="absolute top-1.5 right-1.5 inline-flex items-center gap-0.5 rounded-full bg-stone-950/65 backdrop-blur-md border border-white/25 px-2 py-0.5 text-[9px] font-medium tracking-wide text-white/90">
          {RECEPCION_CONFIG.mapaUrl ? (
            <>
              <MapPin className="w-2.5 h-2.5" />
              <span>Ver mapa</span>
              <ArrowUpRight className="w-2.5 h-2.5" />
            </>
          ) : (
            <span>Próximamente</span>
          )}
        </span>
      </div>

      <div className="mt-2 px-0.5 text-left">
        <p className="text-[9px] uppercase tracking-[0.22em] text-white/70 font-medium leading-none">
          {RECEPCION_CONFIG.etiqueta}
        </p>
        <h3 className="mt-1 text-[13px] font-semibold text-white leading-tight line-clamp-2">
          {RECEPCION_CONFIG.lugar}
        </h3>
        <p className="mt-1 flex min-w-0 max-w-full items-center gap-1 text-[10px] text-white/80 font-light">
          <Clock className="w-2.5 h-2.5 opacity-75 shrink-0" />
          <span className="truncate">{RECEPCION_CONFIG.horario}</span>
        </p>
      </div>
    </>
  );

  return (
    <>
      <section
        ref={contenedorRef}
        aria-label="Recorrido fotográfico de la boda de Alejandro y Frida"
        className="relative h-[440dvh] w-full"
      >
        {/* Escenario sticky a pantalla completa (100dvh) */}
        <div
          ref={viewportRef}
          className="sticky top-0 h-[100dvh] w-full overflow-hidden bg-stone-950"
        >
          {/* ================================================================
              CAPA FOTO 1: Principal.jpg
             ================================================================ */}
          <motion.div
            style={{ opacity: opacityPrincipal, scale: scalePrincipal, ...fondoMiniatura(principalMini) }}
            className="pointer-events-none absolute inset-0 z-0 gpu-layer"
          >
            <img
              src={principalImg}
              onError={ocultarSiFalla}
              alt="Alejandro y Frida · Portada Principal"
              loading="eager"
              decoding="async"
              className="w-full h-full object-cover object-center select-none"
            />
          </motion.div>

          {/* ================================================================
              CAPA FOTO 2: Segunda.jpg
             ================================================================ */}
          <motion.div
            style={{ opacity: opacitySegunda, scale: scaleSegunda, ...fondoMiniatura(segundaMini) }}
            className="pointer-events-none absolute inset-0 z-10 gpu-layer"
          >
            <img
              src={segundaImg}
              onError={ocultarSiFalla}
              alt="Alejandro y Frida · Segunda Fotografía"
              loading="eager"
              decoding="async"
              className="w-full h-full object-cover object-center select-none"
            />
          </motion.div>

          {/* ================================================================
              CAPA FOTO 3: Tercera.jpg (Manos y anillo al centro)
             ================================================================ */}
          <motion.div
            style={{ opacity: opacityTercera, scale: scaleTercera, ...fondoMiniatura(terceraMini) }}
            className="pointer-events-none absolute inset-0 z-20 gpu-layer"
          >
            <img
              src={terceraImg}
              onError={ocultarSiFalla}
              alt="Alejandro y Frida · Detalle de manos y anillo"
              loading="eager"
              decoding="async"
              className="w-full h-full object-cover object-center select-none"
            />
          </motion.div>

          {/* ================================================================
              CAPA FOTO 4: Cuarta.jpg (Novia y caballo al centro)
             ================================================================ */}
          <motion.div
            style={{ opacity: opacityCuarta, scale: scaleCuarta, ...fondoMiniatura(cuartaMini) }}
            className="pointer-events-none absolute inset-0 z-[25] gpu-layer"
          >
            <img
              src={cuartaImg}
              onError={ocultarSiFalla}
              alt="Código de Vestimenta · Novia y caballo"
              loading="eager"
              decoding="async"
              className="w-full h-full object-cover object-center select-none"
            />
          </motion.div>

          {/* ================================================================
              INDICADOR DIMINUTO DE DESLIZA (Solo al 0% en Principal.jpg)
             ================================================================ */}
          <motion.div
            style={{
              opacity: opacityDesliza,
              paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))',
            }}
            className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex justify-end pr-6 gpu-layer"
          >
            <div className="flex items-center gap-1 text-white/65">
              <span className="text-[9px] uppercase tracking-[0.26em] font-light drop-shadow-[0_1px_4px_rgba(0,0,0,0.3)]">
                Desliza
              </span>
              <ChevronDown className="w-3 h-3 animate-bounce drop-shadow-[0_1px_4px_rgba(0,0,0,0.3)]" />
            </div>
          </motion.div>

          {/* ================================================================
              NOMBRES CALIGRÁFICOS: "Alejandro y Frida" (Sección 1 -> Sección 2)
             ================================================================ */}
          <motion.div
            style={{ opacity: opacityNombres }}
            className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center gpu-layer"
          >
            <motion.div
              ref={nombresRef}
              style={{
                x: xNombres,
                y: yNombres,
                scale: scaleNombres,
              }}
              className="gpu-layer origin-center"
            >
              <motion.h1
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.9, ease: 'easeOut' }}
                style={{
                  color: colorNombres,
                  textShadow: textShadowNombres,
                }}
                className="font-script text-[2.35rem] sm:text-5xl md:text-6xl font-normal leading-[1.15] whitespace-nowrap px-2 py-1 select-none"
              >
                Alejandro y Frida
              </motion.h1>
            </motion.div>
          </motion.div>

          {/* ================================================================
              SECCIÓN 2: CONTADOR LIQUID GLASS (bottom-8 left-6 de Segunda.jpg)
             ================================================================ */}
          <motion.div
            style={{
              opacity: opacityContador,
              x: xContador,
              y: yContador,
              bottom: 'max(2rem, env(safe-area-inset-bottom))',
            }}
            className="pointer-events-none absolute left-6 right-6 z-30 flex justify-start gpu-layer"
          >
            <div className="relative w-full max-w-[304px] sm:max-w-[340px] rounded-2xl bg-white/15 backdrop-blur-md border border-white/35 shadow-[0_8px_32px_rgba(255,255,255,0.15)] ring-1 ring-inset ring-white/20 px-3.5 py-2.5 sm:px-4 sm:py-3 overflow-hidden">
              <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/70 to-transparent" />

              <p className="text-[9px] sm:text-[10px] uppercase tracking-[0.26em] text-white/85 font-light mb-1.5 pl-0.5">
                30 · Enero · 2027
              </p>

              <div className="grid grid-cols-4 items-center divide-x divide-white/25">
                {bloquesTiempo.map((bloque) => (
                  <div
                    key={bloque.etiqueta}
                    className="flex flex-col items-center justify-center px-1"
                  >
                    <span className="font-sans tabular-nums text-[1.35rem] sm:text-2xl font-light text-white leading-none tracking-tight drop-shadow-[0_1px_8px_rgba(0,0,0,0.2)]">
                      {String(bloque.valor).padStart(2, '0')}
                    </span>
                    <span className="mt-1 text-[8px] sm:text-[9px] uppercase tracking-[0.18em] text-white/80 font-light">
                      {bloque.etiqueta}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>

          {/* ================================================================
              SECCIÓN 3 (Tercera.jpg): UBICACIONES (Centro 100% libre)
             ================================================================ */}
          <motion.div
            style={{ opacity: opacitySeccion3 }}
            aria-hidden={!seccion3Interactiva}
            className="pointer-events-none absolute inset-0 z-40 flex flex-col justify-between gpu-layer"
          >
            <motion.div
              style={{
                y: yTituloUbicaciones,
                paddingTop: 'max(2rem, env(safe-area-inset-top))',
              }}
              className="pointer-events-none px-6 gpu-layer"
            >
              <h2 className="font-script text-[2.45rem] sm:text-5xl font-normal text-white leading-none drop-shadow-[0_2px_12px_rgba(0,0,0,0.35)]">
                Ubicaciones{' '}
                <span className="block mt-1 text-[2rem] sm:text-4xl">
                  y Padrinos
                </span>
              </h2>

              {/* Padrinos de velación: pastilla compacta de cristal ahumado en el borde
                  superior izquierdo (ahí la foto tiene luces desenfocadas claras), sin
                  tocar el centro (manos y anillo). Se oculta en pantallas muy bajas
                  (teléfono en horizontal) para que las tarjetas sigan cabiendo. */}
              <div className="mt-3 inline-block max-w-full rounded-xl bg-stone-900/45 backdrop-blur-sm border border-white/20 px-3 py-2 shadow-lg [@media(max-height:480px)]:hidden">
                <p className="text-[10px] uppercase tracking-[0.24em] text-white font-medium leading-none">
                  Padrinos de Velación
                </p>
                <div className="w-8 h-px bg-white/55 my-1.5" />
                <ul className="space-y-0.5">
                  {PADRINOS_VELACION.map((nombre) => (
                    <li
                      key={nombre}
                      className="font-serif font-semibold text-[16px] sm:text-lg leading-snug text-white"
                    >
                      {nombre}
                    </li>
                  ))}
                </ul>
              </div>
            </motion.div>

            {/* Centro despejado para manos y anillo */}

            <motion.div
              style={{
                y: yTarjetasUbicaciones,
                paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))',
              }}
              className={`px-4 w-full max-w-lg mx-auto gpu-layer ${
                seccion3Interactiva
                  ? 'pointer-events-auto'
                  : 'pointer-events-none'
              }`}
            >
              <div className="grid grid-cols-2 gap-3">
                {/* Tarjeta 1: Templo Expiatorio */}
                <a
                  href={CEREMONIA_CONFIG.mapaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Abrir ubicación de Templo Expiatorio en Google Maps"
                  className="group block rounded-2xl bg-stone-900/55 backdrop-blur-md border border-white/25 text-white p-2.5 shadow-xl transition duration-200 active:scale-95 hover:bg-stone-900/70 focus:outline-none focus:ring-2 focus:ring-white/60"
                >
                  <div className="relative h-20 w-full rounded-xl overflow-hidden border border-white/15">
                    <img
                      src={CEREMONIA_CONFIG.imagen}
                      alt={CEREMONIA_CONFIG.lugar}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <span className="absolute top-1.5 right-1.5 inline-flex items-center gap-0.5 rounded-full bg-stone-950/65 backdrop-blur-md border border-white/30 px-2 py-0.5 text-[9px] font-medium tracking-wide text-white shadow-sm">
                      <MapPin className="w-2.5 h-2.5 shrink-0" />
                      <span>Ver mapa</span>
                      <ArrowUpRight className="w-2.5 h-2.5 shrink-0" />
                    </span>
                  </div>

                  <div className="mt-2 px-0.5 text-left">
                    <p className="text-[9px] uppercase tracking-[0.22em] text-white/75 font-medium leading-none">
                      {CEREMONIA_CONFIG.etiqueta}
                    </p>
                    <h3 className="mt-1 text-[13px] font-semibold text-white leading-tight line-clamp-2">
                      {CEREMONIA_CONFIG.lugar}
                    </h3>
                    <p className="mt-1 flex min-w-0 max-w-full items-center gap-1 text-[10px] text-white/85 font-light">
                      <Clock className="w-2.5 h-2.5 opacity-80 shrink-0" />
                      <span className="truncate">{CEREMONIA_CONFIG.horario}</span>
                    </p>
                    {CEREMONIA_CONFIG.llegada && (
                      <p className="mt-0.5 pl-3.5 truncate text-[10px] text-white font-medium">
                        {CEREMONIA_CONFIG.llegada}
                      </p>
                    )}
                  </div>
                </a>

                {/* Tarjeta 2: Recepción */}
                {RECEPCION_CONFIG.mapaUrl ? (
                  <a
                    href={RECEPCION_CONFIG.mapaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Abrir ubicación de ${RECEPCION_CONFIG.lugar} en Google Maps`}
                    className="group block rounded-2xl bg-stone-900/55 backdrop-blur-md border border-white/25 text-white p-2.5 shadow-xl transition duration-200 active:scale-95 hover:bg-stone-900/70 focus:outline-none focus:ring-2 focus:ring-white/60"
                  >
                    {contenidoRecepcion}
                  </a>
                ) : (
                  <div className="block rounded-2xl bg-stone-900/55 backdrop-blur-md border border-white/25 text-white p-2.5 shadow-xl">
                    {contenidoRecepcion}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>

          {/* ================================================================
              SECCIÓN 4 (Cuarta.jpg): CÓDIGO DE VESTIMENTA (Centro 100% libre)
             ================================================================ */}
          <motion.div
            style={{ opacity: opacitySeccion4 }}
            aria-hidden={!seccion4Interactiva}
            className="pointer-events-none absolute inset-0 z-40 flex flex-col justify-between gpu-layer"
          >
            {/* Título superior derecho en carbón oscuro (#1C1917) sobre cielo claro */}
            <motion.div
              style={{
                y: yTituloVestimenta,
                paddingTop: 'max(2rem, env(safe-area-inset-top))',
              }}
              className="pointer-events-none px-6 flex justify-end gpu-layer"
            >
              <h2
                style={{
                  color: '#1C1917',
                  textShadow: '0px 1px 10px rgba(255, 255, 255, 0.45)',
                }}
                className="font-script text-[2.2rem] sm:text-5xl font-normal leading-tight text-right select-none"
              >
                Código de Vestimenta
              </h2>
            </motion.div>

            {/* Espacio central 100% libre para la novia y el caballo */}

            {/* Tarjeta compacta inferior en cristal ahumado oscuro */}
            <motion.div
              style={{
                y: yTarjetaVestimenta,
                paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))',
              }}
              className={`px-4 w-full max-w-lg mx-auto gpu-layer ${
                seccion4Interactiva
                  ? 'pointer-events-auto'
                  : 'pointer-events-none'
              }`}
            >
              <button
                type="button"
                onClick={() => setModalVestimentaAbierto(true)}
                aria-label="Abrir detalles del código de vestimenta"
                className="w-full text-left rounded-2xl bg-stone-900/55 backdrop-blur-md border border-white/25 p-3.5 text-white shadow-xl transition duration-200 active:scale-[0.98] hover:bg-stone-900/70 cursor-pointer focus:outline-none focus:ring-2 focus:ring-white/60"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs uppercase tracking-[0.22em] font-semibold text-white">
                      FORMAL · ETIQUETA
                    </p>
                    <p className="text-[11px] text-white/80 font-light mt-0.5">
                      Color blanco reservado para la novia
                    </p>
                  </div>

                  <span className="inline-flex items-center gap-1 rounded-full bg-white/15 border border-white/30 px-2.5 py-1 text-[10px] font-medium text-white shrink-0">
                    <span>Ver detalles</span>
                    <ChevronUp className="w-3 h-3" />
                  </span>
                </div>

                {/* Fila horizontal de 5 círculos pequeños de paleta sugerida */}
                <div className="mt-3 pt-2.5 border-t border-white/15 flex items-center justify-between gap-2">
                  <span className="text-[10px] uppercase tracking-[0.18em] text-white/75 font-light">
                    Paleta sugerida
                  </span>
                  <div className="flex items-center gap-2">
                    {PALETA_VESTIMENTA.map((tono) => (
                      <span
                        key={tono.nombre}
                        title={tono.nombre}
                        style={{ backgroundColor: tono.hex }}
                        className="w-5 h-5 rounded-full border border-white/85 shadow-sm"
                      />
                    ))}
                  </div>
                </div>
              </button>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* ====================================================================
          MODAL BOTTOM SHEET DESLIZABLE: DETALLES DEL CÓDIGO DE VESTIMENTA
          - Cierre táctil al tocar el backdrop oscuro
          - Cierre al arrastrar hacia abajo (> 80px) con drag handle superior
         ==================================================================== */}
      <AnimatePresence>
        {modalVestimentaAbierto && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Detalles del Código de Vestimenta"
            className="fixed inset-0 z-50 flex items-end justify-center"
          >
            {/* Backdrop oscuro semitransparente (cierra al tocar fuera) */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              onClick={() => setModalVestimentaAbierto(false)}
              className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            />

            {/* Panel Bottom Sheet deslizable hacia abajo */}
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 32, stiffness: 320 }}
              drag="y"
              dragConstraints={{ top: 0 }}
              dragElastic={{ top: 0.04, bottom: 0.6 }}
              onDragEnd={(_, info) => {
                if (info.offset.y > 80 || info.velocity.y > 500) {
                  setModalVestimentaAbierto(false);
                }
              }}
              style={{
                paddingBottom: 'max(2rem, env(safe-area-inset-bottom))',
              }}
              className="relative z-10 w-full max-w-lg rounded-t-3xl bg-[#F6F3EC] text-[#1C1512] border-t border-[#D8D0C5] px-6 pt-3 shadow-2xl touch-none"
            >
              {/* Barrita gris superior (Drag Handle) */}
              <div className="w-11 h-1.5 rounded-full bg-stone-400/75 mx-auto mb-4 cursor-grab active:cursor-grabbing" />

              {/* Encabezado del Modal */}
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#D8D0C5]">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.24em] text-[#9E7B42] font-semibold">
                    <Sparkles className="w-3 h-3" />
                    Formal · Etiqueta
                  </span>
                  <h3 className="font-script text-4xl text-[#1C1512] leading-tight mt-0.5">
                    Código de Vestimenta
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => setModalVestimentaAbierto(false)}
                  aria-label="Cerrar ventana"
                  className="p-2 rounded-full bg-[#EFECE6] border border-[#D8D0C5] text-[#2A1E17] hover:border-[#B89152] active:scale-95 transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Contenido editorial conciso */}
              <div className="mt-5 space-y-4 text-sm text-[#2A1E17]">
                <div className="rounded-2xl bg-[#EFECE6] border border-[#D8D0C5] p-3.5">
                  <p className="text-[10px] uppercase tracking-[0.22em] text-[#9E7B42] font-semibold mb-1">
                    Damas
                  </p>
                  <p className="text-[#1C1512] font-medium leading-snug">
                    Vestido largo de noche.
                  </p>
                  <p className="text-xs text-[#2A1E17]/75 italic mt-1 leading-relaxed">
                    Nota: Al ser finales de enero, sugerimos llevar abrigo
                    elegante o chalina para la noche.
                  </p>
                </div>

                <div className="rounded-2xl bg-[#EFECE6] border border-[#D8D0C5] p-3.5">
                  <p className="text-[10px] uppercase tracking-[0.22em] text-[#9E7B42] font-semibold mb-1">
                    Caballeros
                  </p>
                  <p className="text-[#1C1512] font-medium leading-snug">
                    Traje oscuro completo con corbata o moño.
                  </p>
                </div>

                <div className="rounded-2xl bg-[#8E4A3B]/10 border border-[#8E4A3B]/30 p-3.5">
                  <p className="text-[10px] uppercase tracking-[0.22em] text-[#8E4A3B] font-semibold mb-1">
                    Colores reservados
                  </p>
                  <p className="text-xs sm:text-sm text-[#2A1E17] leading-relaxed">
                    Blanco, marfil y tonos muy claros reservados exclusivamente
                    para la novia.
                  </p>
                </div>

                {/* Paleta sugerida con nombre de cada tono */}
                <div className="pt-1">
                  <p className="text-[10px] uppercase tracking-[0.22em] text-[#9E7B42] font-semibold mb-3">
                    Paleta sugerida
                  </p>
                  <div className="grid grid-cols-5 gap-2 text-center">
                    {PALETA_VESTIMENTA.map((tono) => (
                      <div
                        key={tono.nombre}
                        className="flex flex-col items-center gap-1.5"
                      >
                        <span
                          style={{ backgroundColor: tono.hex }}
                          className="w-9 h-9 rounded-full border-2 border-white shadow-md ring-1 ring-[#D8D0C5]"
                        />
                        <span className="text-[10px] leading-tight text-[#2A1E17] font-medium">
                          {tono.nombre}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};

export default HeroTransicionMovil;
