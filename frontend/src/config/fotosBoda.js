import { useState, useEffect } from 'react';

/**
 * Configuración central de las 4 fotografías de la boda.
 *
 * Rutas locales preparadas en `frontend/public/fotos/`:
 *   - /fotos/foto1.jpg
 *   - /fotos/foto2.jpg
 *   - /fotos/foto3.jpg
 *   - /fotos/foto4.jpg
 *
 * Mientras los archivos locales sigan siendo los placeholders iniciales (1x1 px),
 * `useFotoBoda` mostrará automáticamente las URLs temporales de alta calidad.
 * En cuanto reemplaces `foto1.jpg`..`foto4.jpg` en `public/fotos/` por tus fotos reales,
 * se cargarán automáticamente sin modificar el código.
 */
export const FOTOS_BODA = {
  foto1: {
    local: '/fotos/foto1.jpg',
    temporal:
      'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1400&q=90',
    alt: 'Alejandro y Frida · Fotografía principal de boda en el campo',
  },
  foto2: {
    local: '/fotos/foto2.jpg',
    temporal:
      'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=1400&q=90',
    alt: 'Alejandro y Frida · Segunda fotografía editorial de boda',
  },
  foto3: {
    local: '/fotos/foto3.jpg',
    temporal:
      'https://images.unsplash.com/photo-1583939003579-730e3918a45a?auto=format&fit=crop&w=1400&q=90',
    alt: 'Alejandro y Frida · Tercera fotografía de boda en el campo',
  },
  foto4: {
    local: '/fotos/foto4.jpg',
    temporal:
      'https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?auto=format&fit=crop&w=1400&q=90',
    alt: 'Alejandro y Frida · Cuarta fotografía de boda en el campo',
  },
};

/**
 * Hook que intenta cargar la fotografía local de `public/fotos/fotoX.jpg`.
 * Si el archivo ya fue reemplazado por una fotografía real (> 10px), la usa de inmediato;
 * de lo contrario conserva la URL temporal de alta calidad sin parpadeos.
 */
export function useFotoBoda(claveFoto) {
  const config = FOTOS_BODA[claveFoto];
  const [src, setSrc] = useState(config ? config.temporal : '');

  useEffect(() => {
    if (!config) return;
    let cancelado = false;

    const imgPrueba = new Image();
    imgPrueba.onload = () => {
      if (
        !cancelado &&
        imgPrueba.naturalWidth > 10 &&
        imgPrueba.naturalHeight > 10
      ) {
        setSrc(config.local);
      }
    };
    imgPrueba.src = config.local;

    return () => {
      cancelado = true;
    };
  }, [config]);

  return {
    src,
    alt: config?.alt || 'Fotografía de boda',
  };
}
