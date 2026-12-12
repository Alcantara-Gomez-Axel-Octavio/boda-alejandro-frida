import React, { useState, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, MailOpen, Sparkles } from 'lucide-react';
import { Canvas } from '@react-three/fiber';
import { Environment, ContactShadows } from '@react-three/drei';
import { Sobre3D } from '../components/Sobre3D';
import SeccionRSVP from '../components/SeccionRSVP';
import { useFamilia } from '../context/FamiliaContext';

const Reserva = () => {
  const { familia } = useFamilia();
  const [mostrarSobre3D, setMostrarSobre3D] = useState(false);
  const [sobreAbierto, setSobreAbierto] = useState(false);

  const manejarClickSobre = () => {
    if (sobreAbierto) return;
    setSobreAbierto(true);
    setTimeout(() => {
      setMostrarSobre3D(false);
      setSobreAbierto(false);
    }, 4500);
  };

  return (
    <main className="min-h-screen bg-[#F6F3EC] text-[#2A1E17] pt-20">
      {/* Barra de migas de pan / retorno editorial */}
      <div className="bg-[#F6F3EC] border-b border-[#D8D0C5] px-4 sm:px-6 lg:px-8 py-4">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-[#2A1E17]/75 hover:text-[#1C1512] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#9E7B42]" />
            <span>Volver a la portada e itinerario</span>
          </Link>

          {!familia && (
            <button
              type="button"
              onClick={() => setMostrarSobre3D((prev) => !prev)}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 text-[11px] uppercase tracking-[0.2em] border border-[#D8D0C5] bg-[#EFECE6] hover:border-[#B89152] text-[#2A1E17] transition-colors cursor-pointer"
            >
              <MailOpen className="w-3.5 h-3.5 text-[#9E7B42]" />
              <span>
                {mostrarSobre3D
                  ? 'Ir directo al Login Familiar'
                  : 'Ver apertura de Sobre 3D'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Modal opcional de Sobre 3D interactivo */}
      {mostrarSobre3D && !familia && (
        <div className="relative h-[520px] bg-[#1C1512] border-b border-[#D8D0C5] flex flex-col items-center justify-center overflow-hidden">
          <div
            onClick={manejarClickSobre}
            className="w-full h-full cursor-pointer"
          >
            <Canvas camera={{ position: [0, 2, 12], fov: 40 }} shadows>
              <Suspense fallback={null}>
                <ambientLight intensity={0.4} />
                <spotLight
                  position={[5, 10, 5]}
                  angle={0.25}
                  penumbra={1}
                  intensity={1.6}
                  castShadow
                />
                <Environment preset="sunset" />
                <Sobre3D
                  abierto={sobreAbierto}
                  position={[0, -2.5, 0]}
                  scale={1.1}
                />
                <ContactShadows
                  position={[0, -2.6, 0]}
                  opacity={0.6}
                  scale={15}
                  blur={2.5}
                  far={4}
                  color="#000"
                />
              </Suspense>
            </Canvas>
          </div>
          <div className="absolute bottom-6 text-center pointer-events-none">
            <span className="inline-flex items-center gap-2 px-4 py-2 bg-[#F6F3EC]/90 text-[#1C1512] text-xs uppercase tracking-[0.25em] font-serif">
              <Sparkles className="w-3.5 h-3.5 text-[#B89152]" />
              {sobreAbierto
                ? 'Abriendo invitación familiar...'
                : 'Toca el sobre para abrir tu invitación'}
            </span>
          </div>
        </div>
      )}

      {/* Panel Completo de Login Familiar, Confirmación RSVP y Selector Radial de Mesas */}
      <SeccionRSVP />

      <footer className="py-10 px-4 bg-[#1C1512] text-[#F6F3EC] text-center border-t border-[#2A1E17]">
        <p className="font-serif text-2xl tracking-[0.2em] text-[#B89152]">
          Alejandro &amp; Frida · 30 · 01 · 2027
        </p>
      </footer>
    </main>
  );
};

export default Reserva;
