import { useState, useEffect } from 'react';

/**
 * Hook de cuenta regresiva en tiempo real hacia una fecha objetivo ISO.
 * @param {string} targetDateISO - Ej: '2027-01-30T16:00:00-06:00'
 */
export function useCountdown(targetDateISO) {
  const calcularTiempoRestante = () => {
    const objetivo = new Date(targetDateISO).getTime();
    const ahora = Date.now();
    const diferencia = objetivo - ahora;

    if (Number.isNaN(objetivo) || diferencia <= 0) {
      return {
        dias: 0,
        horas: 0,
        minutos: 0,
        segundos: 0,
        vencido: true,
        milisegundosRestantes: 0,
      };
    }

    return {
      dias: Math.floor(diferencia / (1000 * 60 * 60 * 24)),
      horas: Math.floor((diferencia / (1000 * 60 * 60)) % 24),
      minutos: Math.floor((diferencia / 1000 / 60) % 60),
      segundos: Math.floor((diferencia / 1000) % 60),
      vencido: false,
      milisegundosRestantes: diferencia,
    };
  };

  const [tiempo, setTiempo] = useState(calcularTiempoRestante);

  useEffect(() => {
    setTiempo(calcularTiempoRestante());
    const intervalo = setInterval(() => {
      setTiempo(calcularTiempoRestante());
    }, 1000);

    return () => clearInterval(intervalo);
  }, [targetDateISO]);

  return tiempo;
}
