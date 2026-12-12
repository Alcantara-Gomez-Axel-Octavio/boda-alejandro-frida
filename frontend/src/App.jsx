import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { FamiliaProvider } from './context/FamiliaContext';
import Navbar from './components/Navbar';
import Home from './pages/Home';

// /reserva es la vista heredada con el sobre 3D (three.js, ~1 MB): se carga aparte
// solo si alguien entra a esa ruta, para que la invitación principal abra rápido.
const Reserva = lazy(() => import('./pages/Reserva'));

function AppLayout() {
  const location = useLocation();
  // En la portada mobile-first (Etapa 1) ocultamos el Navbar para una experiencia 100% inmersiva a pantalla completa
  const mostrarNavbar = location.pathname !== '/';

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
