import React from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { FamiliaProvider } from './context/FamiliaContext';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Reserva from './pages/Reserva';

function AppLayout() {
  const location = useLocation();
  // En la portada mobile-first (Etapa 1) ocultamos el Navbar para una experiencia 100% inmersiva a pantalla completa
  const mostrarNavbar = location.pathname !== '/';

  return (
    <>
      {mostrarNavbar && <Navbar />}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/reserva" element={<Reserva />} />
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
