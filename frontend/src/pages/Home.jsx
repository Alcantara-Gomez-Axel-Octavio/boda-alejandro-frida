import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useFamilia } from '../context/FamiliaContext';
import HeroTransicionMovil from '../components/HeroTransicionMovil';
import SeccionLoginQuinta from '../components/SeccionLoginQuinta';
import PanelFamiliarMovil from '../components/PanelFamiliarMovil';

/**
 * Página principal — Experiencia Completa 100% Mobile-First (Etapas 1 y 2)
 *
 * Recorrido fotográfico (Secciones 1 a 5):
 *   1. Principal.jpg  -> Portada limpia ("Alejandro y Frida" abajo izquierda)
 *   2. Segunda.jpg    -> Coreografía de nombres (#FFFFFF -> #1C1917 arriba derecha) + Contador Liquid Glass
 *   3. Tercera.jpg    -> Ubicaciones (centro libre para manos + 2 tarjetas cristal ahumado abajo)
 *   4. Cuarta.jpg     -> Código de Vestimenta + Bottom Sheet deslizable hacia abajo
 *   5. Quinta.jpg     -> Sección normal 100dvh debajo del sticky con Login Familiar conectado al backend
 *
 * Tras iniciar sesión con un código válido (POST /api/auth/login), transiciona suavemente al
 * Panel Familiar móvil (RSVP individual + selector radial de mesas y 10 sillas).
 */
const Home = () => {
  const { familia, cerrarSesion } = useFamilia();
  const [mostrarPanelFamiliar, setMostrarPanelFamiliar] = useState(() =>
    Boolean(familia)
  );

  // Si la sesión se borra externamente, volvemos automáticamente al recorrido fotográfico
  useEffect(() => {
    if (!familia && mostrarPanelFamiliar) {
      setMostrarPanelFamiliar(false);
    }
  }, [familia, mostrarPanelFamiliar]);

  const abrirPanelFamiliar = () => {
    setMostrarPanelFamiliar(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const volverALasFotos = () => {
    setMostrarPanelFamiliar(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const manejarCerrarSesion = () => {
    cerrarSesion();
    setMostrarPanelFamiliar(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  return (
    <main className="w-full min-h-[100dvh] bg-stone-950">
      <AnimatePresence mode="wait">
        {mostrarPanelFamiliar && familia ? (
          <PanelFamiliarMovil
            key="vista-panel-familiar"
            onVolverFotos={volverALasFotos}
            onCerrarSesion={manejarCerrarSesion}
          />
        ) : (
          <motion.div
            key="vista-recorrido-fotos"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="w-full"
          >
            {/* Secciones 1 a 4 en escenario continuo sticky (440dvh) */}
            <HeroTransicionMovil />

            {/* Sección 5 (Quinta.jpg) como sección normal debajo del sticky (sin conflictos de teclado móvil) */}
            <SeccionLoginQuinta onLoginExitoso={abrirPanelFamiliar} />
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
};

export default Home;
