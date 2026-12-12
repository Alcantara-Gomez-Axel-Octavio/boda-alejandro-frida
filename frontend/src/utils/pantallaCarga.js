/**
 * Pantalla de carga inicial.
 *
 * El HTML y el CSS viven en `index.html` (#pantalla-carga) para que se vea desde el primer
 * instante, incluso antes de que llegue este JavaScript. Aquí solo se mueve la barra de
 * avance y se retira la pantalla cuando las fotos ya están listas.
 */

const ID_PANTALLA = 'pantalla-carga';
// Si todo ya estaba en caché, que no sea un parpadeo
const MINIMO_VISIBLE_MS = 700;
// Con internet muy lento se muestra la página de todos modos: cada foto tiene su miniatura
// difuminada de respaldo y la foto real aparece en cuanto termina de descargar.
const ESPERA_MAXIMA_MS = 15000;
// Debe coincidir con la transición de .pc-saliendo en index.html
const DURACION_SALIDA_MS = 600;

let retirada = false;

const obtenerPantalla = () => document.getElementById(ID_PANTALLA);

// Mientras la pantalla de carga esté encima, que el dedo o la rueda del ratón no desplacen
// la página de abajo (si no, al desaparecer la invitación ya estaría a la mitad).
const evitarDesplazamiento = (evento) => evento.preventDefault();
const pantallaInicial = obtenerPantalla();
if (pantallaInicial) {
  pantallaInicial.addEventListener('touchmove', evitarDesplazamiento, { passive: false });
  pantallaInicial.addEventListener('wheel', evitarDesplazamiento, { passive: false });
}

/** Mueve la barra de avance. `fraccion` va de 0 a 1. */
export function actualizarProgresoCarga(fraccion) {
  const pantalla = obtenerPantalla();
  if (!pantalla || retirada) return;
  const valor = Math.max(0, Math.min(1, Number(fraccion) || 0));
  pantalla.style.setProperty('--pc-progreso', String(valor));
  const porcentaje = pantalla.querySelector('[data-pc-porcentaje]');
  if (porcentaje) porcentaje.textContent = `${Math.round(valor * 100)}%`;
}

/** Desvanece y quita la pantalla de carga. Se puede llamar varias veces sin problema. */
export function ocultarPantallaCarga() {
  if (retirada) return;
  retirada = true;
  const pantalla = obtenerPantalla();
  if (!pantalla) return;
  const espera = Math.max(0, MINIMO_VISIBLE_MS - performance.now());
  window.setTimeout(() => {
    pantalla.classList.add('pc-saliendo');
    window.setTimeout(() => pantalla.remove(), DURACION_SALIDA_MS + 50);
  }, espera);
}

// Seguro: pase lo que pase, la pantalla de carga no se queda más de ESPERA_MAXIMA_MS
// (contados desde que se abrió la página, no desde que llegó este archivo).
window.setTimeout(ocultarPantallaCarga, Math.max(0, ESPERA_MAXIMA_MS - performance.now()));
