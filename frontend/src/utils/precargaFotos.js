/**
 * Precarga de las fotografías del recorrido (Secciones 1 a 5).
 *
 * Mientras se descargan se ve la pantalla de carga de index.html. Las mismas URL las usan
 * las <img> de HeroTransicionMovil y SeccionLoginQuinta, así que el navegador descarga
 * cada foto una sola vez.
 */
import principalImg from '../assets/Principal.jpg';
import segundaImg from '../assets/Segunda.jpg';
import terceraImg from '../assets/Tercera.jpg';
import cuartaImg from '../assets/Cuarta.jpg';
import quintaImg from '../assets/Quinta.jpg';
import temploImg from '../assets/Templo.jpg';

/** En orden de aparición: la primera (portada) se pide con prioridad alta. */
export const FOTOS_RECORRIDO = [
  principalImg,
  segundaImg,
  terceraImg,
  cuartaImg,
  temploImg,
  quintaImg,
];

/**
 * Descarga y decodifica las imágenes, de modo que al mostrarse se pintan de inmediato, sin
 * cuadro negro. Una foto que falla cuenta como lista para no dejar a nadie atorado en la
 * pantalla de carga: en ese caso se ve su miniatura de respaldo.
 * `alAvanzar(fraccion)` recibe de 0 a 1 conforme termina cada foto.
 */
export function precargarImagenes(urls, alAvanzar) {
  const total = urls.length;
  let listas = 0;
  if (!total) return Promise.resolve();
  alAvanzar?.(0);

  return Promise.all(
    urls.map(
      (url, indice) =>
        new Promise((resolver) => {
          const imagen = new Image();
          const terminar = () => {
            listas += 1;
            alAvanzar?.(listas / total);
            resolver();
          };
          imagen.onload = () => {
            // decode() deja la foto lista para pintarse; si falla (Safari a veces lo hace),
            // la foto ya está descargada y basta con eso.
            const decodificada =
              typeof imagen.decode === 'function' ? imagen.decode().catch(() => {}) : null;
            Promise.resolve(decodificada).then(terminar);
          };
          imagen.onerror = terminar;
          if (indice === 0) imagen.fetchPriority = 'high';
          imagen.decoding = 'async';
          imagen.src = url;
        })
    )
  );
}
