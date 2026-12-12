import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { KeyRound, LogOut, Sparkles } from 'lucide-react';
import { useFamilia } from '../context/FamiliaContext';

const Navbar = () => {
  const location = useLocation();
  const { familia, cerrarSesion, seleccionAsientosHabilitada } = useFamilia();

  const isActive = (path) => location.pathname === path;

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-[#F6F3EC]/92 backdrop-blur-md border-b border-[#D8D0C5] transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
        {/* Monograma Editorial */}
        <Link
          to="/"
          className="group flex items-center gap-3 text-[#1C1512] focus:outline-none"
        >
          <div className="w-10 h-10 border border-[#B89152] bg-[#EFECE6] flex items-center justify-center font-serif text-lg tracking-widest text-[#1C1512] group-hover:bg-[#2A1E17] group-hover:text-[#F6F3EC] transition-colors">
            A<span className="text-[#B89152] mx-0.5">&</span>F
          </div>
          <div className="hidden sm:block">
            <span className="font-serif text-xl tracking-[0.18em] uppercase block leading-none">
              Alejandro & Frida
            </span>
            <span className="text-[10px] uppercase tracking-[0.28em] text-[#9E7B42] block mt-0.5">
              30 · Enero · 2027
            </span>
          </div>
        </Link>

        {/* Enlaces de Navegación */}
        <nav className="flex items-center gap-4 sm:gap-8 text-xs uppercase tracking-[0.22em] font-medium">
          <Link
            to="/"
            className={`py-1 border-b-2 transition-colors ${
              isActive('/')
                ? 'border-[#B89152] text-[#1C1512]'
                : 'border-transparent text-[#2A1E17]/70 hover:text-[#1C1512]'
            }`}
          >
            Inicio
          </Link>

          {isActive('/') && (
            <>
              <a
                href="#ubicaciones"
                className="hidden md:inline-block py-1 border-b-2 border-transparent text-[#2A1E17]/70 hover:text-[#1C1512] transition-colors"
              >
                Ubicaciones
              </a>
              <a
                href="#rsvp"
                className="hidden md:inline-block py-1 border-b-2 border-transparent text-[#2A1E17]/70 hover:text-[#1C1512] transition-colors"
              >
                {seleccionAsientosHabilitada ? 'Mesas' : 'RSVP'}
              </a>
            </>
          )}

          <Link
            to="/reserva"
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 border transition-all ${
              isActive('/reserva')
                ? 'bg-[#2A1E17] text-[#F6F3EC] border-[#2A1E17]'
                : 'bg-[#EFECE6] text-[#1C1512] border-[#B89152]/60 hover:bg-[#2A1E17] hover:text-[#F6F3EC] hover:border-[#2A1E17]'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5 text-[#B89152]" />
            <span>{seleccionAsientosHabilitada ? 'RSVP / Mesas' : 'RSVP'}</span>
          </Link>
        </nav>

        {/* Indicador de Sesión Familiar Activa */}
        {familia && (
          <div className="hidden lg:flex items-center gap-3 pl-4 border-l border-[#D8D0C5]">
            <div className="text-right">
              <span className="text-[10px] uppercase tracking-[0.2em] text-[#9E7B42] flex items-center justify-end gap-1">
                <Sparkles className="w-3 h-3" />
                Sesión Activa
              </span>
              <p className="text-xs font-serif font-semibold text-[#1C1512] truncate max-w-[170px]">
                {familia.nombre_familia}
              </p>
            </div>
            <button
              type="button"
              onClick={cerrarSesion}
              title="Cerrar sesión familiar"
              className="p-2 border border-[#D8D0C5] bg-[#EFECE6] hover:bg-[#8E4A3B] hover:text-[#F6F3EC] hover:border-[#8E4A3B] text-[#2A1E17] transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;
