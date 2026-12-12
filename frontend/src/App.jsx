import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, useMatch } from 'react-router-dom';
import { FamiliaProvider } from './context/FamiliaContext';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import { ocultarPantallaCarga } from './utils/pantallaCarga';

// /reserva es la vista heredada con el sobre 3D (three.js, ~1 MB): se carga aparte
// solo si alguien entra a esa ruta, para que la invitación principal abra rápido.
const Reserva = lazy(() => import('./pages/Reserva'));

function AppLayout() {
  const location = useLocation();
  // En la portada mobile-first (Etapa 1) ocultamos el Navbar para una experiencia 100% inmersiva a pantalla completa
  const mostrarNavbar = location.pathname !== '/';

  // La pantalla de carga espera las fotos de la portada (Home la retira). /reserva no las usa:
  // ahí se retira de inmediato. Ojo: no usar "cualquier ruta distinta de /", porque un enlace
  // mal copiado (ruta comodín) también es distinto de / en el primer render, antes de que
  // <Navigate> lleve a la portada, y la pantalla se iría antes de que carguen las fotos.
  const enReserva = useMatch('/reserva');
  useEffect(() => {
    if (enReserva) ocultarPantallaCarga();
  }, [enReserva]);

  return (
    <>
      {mostrarNavbar && <Navbar />}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route
          path="/reserva"
          element={
            <Suspense fallback={<div className="min-h-[100dvh] bg-[#F6F3EC]" />}>
              <Reserva />
            </Suspense>
          }
        />
        {/* Cualquier otra ruta (enlace mal copiado) lleva a la invitación */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

function App() {
  return (
    <FamiliaProvider>
      <Router>
        <AppLayout />
      </Router>
    </FamiliaProvider>
  );
}

export default App;
